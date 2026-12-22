"""Deploy a built site as a private, password-protected preview on Cloudflare Workers + KV.

    python3 tools/preview-worker/deploy.py <build dir> <password file> [worker name]

Needs a Cloudflare API token with Workers Scripts: Edit, Workers KV Storage: Edit and Account Settings: Read.
Here it is added to requests by the session's network proxy; elsewhere put it in CLOUDFLARE_API_TOKEN.

Pages, scripts, styles, fonts and interface art (everything outside media/) travel inside the Worker itself, as one
data module and its index, so a redesign costs no storage writes. Only media/ (recordings, covers, photographs) goes
into a KV namespace under its path, and only files whose contents changed since the last deploy are written (the free
plan allows 1,000 KV writes a day). Files no longer in the build are deleted where the day's allowance permits.
The password is sent only as a Worker secret and is never written to the repository.
"""
import hashlib, json, os, subprocess, sys, tempfile

API = 'https://api.cloudflare.com/client/v4'
build, password_file = os.path.abspath(sys.argv[1]), sys.argv[2]
name = sys.argv[3] if len(sys.argv) > 3 else 'viruette-preview'
here = os.path.dirname(os.path.abspath(__file__))
token = os.environ.get('CLOUDFLARE_API_TOKEN', 'proxy-injected')
work = tempfile.mkdtemp(prefix='deploy-', dir=os.path.dirname(os.path.abspath(password_file)))
os.chmod(work, 0o700)


def call(method, path, body=None, form=None, raw=False):
    cmd = ['curl', '-sS', '--fail-with-body', '-m', '600', '-X', method, API + path, '-H', f'Authorization: Bearer {token}']
    if body is not None:
        f = os.path.join(work, 'body')
        with open(f, 'wb') as h:
            h.write(body if isinstance(body, bytes) else json.dumps(body).encode())
        cmd += ['-H', 'Content-Type: application/json', '--data-binary', '@' + f]
    for k, v in (form or []):
        cmd += ['-F', f'{k}={v}']
    r = subprocess.run(cmd, capture_output=True)
    if raw:
        return r.returncode, r.stdout
    try:
        d = json.loads(r.stdout or b'{}')
    except ValueError:
        sys.exit(f'{method} {path.split("?")[0]}: unreadable answer ({r.returncode})')
    if not d.get('success', False):
        sys.exit(f'{method} {path.split("?")[0]}: {d.get("errors")}')
    return d.get('result')


account = call('GET', '/accounts')[0]['id']
A = f'/accounts/{account}'

# ---- the namespace ----
title = f'{name}-files'
spaces = call('GET', f'{A}/storage/kv/namespaces?per_page=100')
ns = next((s['id'] for s in spaces if s['title'] == title), None) or call('POST', f'{A}/storage/kv/namespaces', {'title': title})['id']
K = f'{A}/storage/kv/namespaces/{ns}'

# ---- what changed ----
code, was = call('GET', f'{K}/values/__manifest', raw=True)
before = json.loads(was) if code == 0 else {}
now, inner = {}, {}
for d, _, fs in os.walk(build):
    for f in fs:
        p = os.path.join(d, f); k = os.path.relpath(p, build).replace(os.sep, '/')
        (now if k.startswith('media/') else inner)[k] = p
        # the site's scripts and styles go inside the Worker and into storage too: while a new version rolls out, Cloudflare
        # runs old and new side by side for a minute, and a page from one asks for files only the other has. Each finds
        # them in storage, and none is deleted, so a page from any earlier version still gets its own (the names never repeat).
        if k.startswith('_app/immutable/'):
            now[k] = p
now = {k: hashlib.sha256(open(p, 'rb').read()).hexdigest() for k, p in now.items()}
changed = sorted(k for k in now if before.get(k) != now[k])
gone = sorted(k for k in before if k not in now and not k.startswith('_app/immutable/'))
print(f'{len(inner)} files inside the Worker; {len(now)} stored files (media, and scripts kept for rollouts): {len(changed)} to write, {len(gone)} to delete, {len(now) - len(changed)} unchanged')

import base64
batch, size, unwritten = [], 0, []
def flush():
    global batch, size
    if batch:
        try:
            call('PUT', f'{K}/bulk', [{'key': k, 'value': base64.b64encode(open(os.path.join(build, k), 'rb').read()).decode(), 'base64': True} for k in batch])
            print(f'  wrote {len(batch)}')
        except SystemExit as e:  # out of today's allowance: the pages still go up; these files are written next time
            unwritten.extend(batch); print(f'  could not write {len(batch)} media files today ({e})')
    batch, size = [], 0
for k in changed:
    n = os.path.getsize(os.path.join(build, k))
    if n > 25 * 1024 * 1024:
        sys.exit(f'{k} is over the 25 MiB a KV value may hold')
    if size + n > 60 * 1024 * 1024 or len(batch) >= 5000:
        flush()
    batch.append(k); size += n
flush()
for i in range(0, len(gone), 5000):
    try:
        call('POST', f'{K}/bulk/delete', gone[i:i + 5000])
    except SystemExit as e:  # out of today's allowance: stale keys are harmless, the manifest no longer lists them
        print(f'  left {len(gone) - i} old keys for another day ({e})'); break
for k in unwritten: now.pop(k, None)  # not stored, so not listed: the next deploy tries them again
try:
    call('PUT', f'{K}/values/__manifest', json.dumps(now).encode())
except SystemExit as e:  # the list is only a record of what is stored; it is written again next time
    print(f'  media list not updated today ({e})')

# ---- the Worker, with its password as a secret and the site inside it ----
blob, index, at = os.path.join(work, 'site.bin'), {}, 0
with open(blob, 'wb') as out:
    for k in sorted(inner):
        data = open(inner[k], 'rb').read(); out.write(data); index[k] = [at, len(data)]; at += len(data)
json.dump(index, open(os.path.join(work, 'site.txt'), 'w'))
print(f'  {at / 1024 / 1024:.1f} MB of pages and art in the Worker')
meta = os.path.join(work, 'metadata.json')
with open(os.open(meta, os.O_WRONLY | os.O_CREAT, 0o600), 'w') as h:
    json.dump({'main_module': 'worker.js', 'compatibility_date': '2026-12-01',
               'bindings': [{'type': 'kv_namespace', 'name': 'FILES', 'namespace_id': ns},
                            # no password file: the preview is open to anyone with the address (the owner asked for this
                            # on 21 December 2026); put a password file back to close it again
                            {'type': 'plain_text', 'name': 'OPEN', 'text': '1'} if not os.path.exists(password_file) else
                            {'type': 'secret_text', 'name': 'PREVIEW_PASSWORD', 'text': open(password_file).read().strip()}]
                            # the public address (launched 21 December 2026, with the owner's approval): every other host
                            # redirects there, and only there may search engines index
                            + ([{'type': 'plain_text', 'name': 'PUBLIC_HOST', 'text': os.environ['PUBLIC_HOST']}] if os.environ.get('PUBLIC_HOST') else [])}, h)
print('  open: no password' if not os.path.exists(password_file) else '  behind the password')
try:
    call('PUT', f'{A}/workers/scripts/{name}', form=[('metadata', f'@{meta};type=application/json'),
                                                    ('worker.js', f'@{os.path.join(here, "worker.js")};type=application/javascript+module'),
                                                    ('site.bin', f'@{blob};type=application/octet-stream'),
                                                    ('site.txt', f'@{os.path.join(work, "site.txt")};type=text/plain')])
finally:
    os.remove(meta)

# once a day, at an odd minute, the Worker reads the band's public listings for new dates and records (worker.js, lookOut)
call('PUT', f'{A}/workers/scripts/{name}/schedules', [{'cron': '23 14 * * *'}])
print('  daily check for new shows and releases: 14:23 UTC')
sub = call('GET', f'{A}/workers/subdomain').get('subdomain')
if not sub:
    sys.exit('This account has no workers.dev subdomain yet: choose one in the dashboard (Workers & Pages), then run again.')
call('POST', f'{A}/workers/scripts/{name}/subdomain', {'enabled': True, 'previews_enabled': False})
print(f'https://{name}.{sub}.workers.dev')
for f in os.listdir(work):
    os.remove(os.path.join(work, f))
os.rmdir(work)
