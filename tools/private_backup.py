"""Encrypted backup of the private archive, safe to keep in a public repository.

    python3 tools/private_backup.py backup     # writes private-backup/ from archive/data/
    python3 tools/private_backup.py restore    # rebuilds archive/data/ from private-backup/ (refuses to overwrite)

The key is a passphrase read from VIRUETTE_BACKUP_KEY or from archive/data/backup-key.txt. Keep a copy of it
somewhere other than this workspace: without it the backup cannot be opened by anyone, including the owner.

What is kept: the record store, intake sheets and documents, picture and audio intake (private/), receipts, the demo
archive's metadata and curation file, and the preview password. What is left out, because it can be made again:
the demo recordings (their source is the Dropbox archive), listening copies (including those of the issued
recordings, released-*.mp3, made again by intake/released_audio.ts), previews and builds.

Encryption: AES-256-CBC with a key derived by PBKDF2-SHA256 (600,000 rounds, random salt), through openssl.
The plaintext's SHA-256 is recorded so a restore can tell a wrong key or a damaged part from a good copy.
"""
import hashlib, io, json, os, subprocess, sys, tarfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'archive', 'data')
OUT = os.path.join(ROOT, 'private-backup')
KEEP = ['archive.db', 'intake', 'private', 'receipts', 'demo-archive/meta', 'demo-archive/curation.json', 'demo-archive/tools', 'deploy/password.txt']
PART = 45 * 1024 * 1024
# listening copies of the issued recordings: made again from the masters with archive/data/intake/released_audio.ts
SKIP = lambda name: os.path.basename(name).startswith('released-') and '/renditions/' in '/' + name
NAME = 'archive.tar.xz.enc'


def key() -> bytes:
    k = os.environ.get('VIRUETTE_BACKUP_KEY')
    if not k and os.path.exists(os.path.join(DATA, 'backup-key.txt')):
        k = open(os.path.join(DATA, 'backup-key.txt')).read()
    k = (k or '').strip()
    if len(k) < 24:
        sys.exit('No backup key: set VIRUETTE_BACKUP_KEY or put it in archive/data/backup-key.txt')
    return k.encode()


def openssl(args, data: bytes) -> bytes:
    r, w = os.pipe()
    os.write(w, key()); os.close(w)
    p = subprocess.run(['openssl', 'enc', '-aes-256-cbc', '-pbkdf2', '-iter', '600000', '-md', 'sha256', *args, '-pass', f'fd:{r}'],
                       input=data, capture_output=True, pass_fds=(r,))
    os.close(r)
    if p.returncode:
        sys.exit('openssl refused: ' + p.stderr.decode(errors='replace').strip().splitlines()[-1] if p.stderr else 'openssl failed')
    return p.stdout


def backup():
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode='w:xz', preset=6) as tar:
        for rel in KEEP:
            p = os.path.join(DATA, rel)
            if os.path.exists(p):
                tar.add(p, arcname=rel, filter=lambda t: None if SKIP(t.name) else (setattr(t, 'uid', 0), setattr(t, 'gid', 0), setattr(t, 'uname', ''), setattr(t, 'gname', ''), t)[-1])
    plain = buf.getvalue()
    sealed = openssl(['-salt'], plain)
    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT):
        if f.startswith(NAME):
            os.remove(os.path.join(OUT, f))
    parts = []
    for i in range(0, len(sealed), PART):
        name = f'{NAME}.{i // PART:02d}'
        open(os.path.join(OUT, name), 'wb').write(sealed[i:i + PART])
        parts.append({'file': name, 'sha256': hashlib.sha256(sealed[i:i + PART]).hexdigest()})
    json.dump({'contents_sha256': hashlib.sha256(plain).hexdigest(), 'parts': parts, 'kept': KEEP}, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=1)
    print(f'{len(plain) / 1048576:.1f} MB compressed, {len(parts)} encrypted part(s) in private-backup/')


def restore():
    m = json.load(open(os.path.join(OUT, 'manifest.json')))
    sealed = b''
    for p in m['parts']:
        b = open(os.path.join(OUT, p['file']), 'rb').read()
        if hashlib.sha256(b).hexdigest() != p['sha256']:
            sys.exit(f'{p["file"]} is damaged')
        sealed += b
    plain = openssl(['-d'], sealed)
    if hashlib.sha256(plain).hexdigest() != m['contents_sha256']:
        sys.exit('The key is wrong, or the backup is damaged: nothing was restored')
    with tarfile.open(fileobj=io.BytesIO(plain), mode='r:xz') as tar:
        clash = [t.name for t in tar.getmembers() if os.path.exists(os.path.join(DATA, t.name)) and not t.isdir()]
        if clash and '--force' not in sys.argv:
            sys.exit(f'{len(clash)} file(s) already exist in archive/data, for example {clash[0]}: add --force to overwrite')
        tar.extractall(DATA, filter='data')
    print('restored into archive/data/')


{'backup': backup, 'restore': restore}.get(sys.argv[1] if len(sys.argv) > 1 else '', lambda: sys.exit(__doc__))()
