"""Write the mailing list to a private CSV: python3 tools/preview-worker/subscribers.py [worker name]

Reads the LIST namespace the Worker keeps sign-ups in and writes archive/data/private/subscribers.csv (email, signed up,
page). That folder is private and goes into the encrypted backup; the addresses are never committed in the clear.
Needs the same Cloudflare token as deploy.py (Workers KV Storage: Read).
"""
import csv, json, os, subprocess, sys, urllib.parse

API = 'https://api.cloudflare.com/client/v4'
name = sys.argv[1] if len(sys.argv) > 1 else 'viruette-preview'
token = os.environ.get('CLOUDFLARE_API_TOKEN', 'proxy-injected')
root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
out = os.path.join(root, 'archive', 'data', 'private', 'subscribers.csv')


def get(path, raw=False):
    r = subprocess.run(['curl', '-sS', '--fail-with-body', '-m', '60', API + path, '-H', f'Authorization: Bearer {token}'], capture_output=True)
    if raw:
        return r.stdout
    d = json.loads(r.stdout or b'{}')
    if not d.get('success'):
        sys.exit(f'{path.split("?")[0]}: {d.get("errors")}')
    return d


account = get('/accounts')['result'][0]['id']
spaces = get(f'/accounts/{account}/storage/kv/namespaces?per_page=100')['result']
ns = next((s['id'] for s in spaces if s['title'] == f'{name}-list'), None)
if not ns:
    sys.exit('No mailing list yet: nobody has signed up, or the Worker has not been deployed with one.')
K = f'/accounts/{account}/storage/kv/namespaces/{ns}'
rows, cursor = [], ''
while True:
    d = get(f'{K}/keys?prefix=sub:&limit=1000' + (f'&cursor={urllib.parse.quote(cursor)}' if cursor else ''))
    for k in d['result']:
        try:
            rows.append(json.loads(get(f'{K}/values/{urllib.parse.quote(k["name"], safe="")}', raw=True)))
        except ValueError:
            rows.append({'email': k['name'][4:]})
    cursor = d.get('result_info', {}).get('cursor') or ''
    if not cursor:
        break
rows.sort(key=lambda r: r.get('at', ''))
os.makedirs(os.path.dirname(out), exist_ok=True)
with open(out, 'w', newline='') as f:
    w = csv.writer(f)
    w.writerow(['email', 'signed_up', 'page'])
    for r in rows:
        w.writerow([r.get('email', ''), r.get('at', ''), r.get('page', '')])
os.chmod(out, 0o600)
print(f'{len(rows)} addresses written to archive/data/private/subscribers.csv')
