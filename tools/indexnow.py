"""Tell search engines (Bing, and through it ChatGPT search; also Yandex, Seznam, Naver) which pages changed, by IndexNow.
Run after a deploy: python3 -I tools/indexnow.py <built site> <origin>
The key is public by design: it is served at /<key>.txt (site/static) to prove the site owns the submissions.
Pages are compared with the last submission (kept beside the build, outside the repository), so only new or changed
pages are sent; the first run sends them all."""
import glob, hashlib, json, os, re, subprocess, sys
build, origin = sys.argv[1], sys.argv[2].rstrip('/')
here = os.path.dirname(os.path.abspath(__file__))
key = next(os.path.basename(p)[:-4] for p in glob.glob(os.path.join(here, '..', 'site', 'static', '*.txt')) if re.fullmatch(r'[0-9a-f]{32}\.txt', os.path.basename(p)))
seen_file = os.path.join(os.path.dirname(os.path.abspath(build)), 'indexnow-seen.json')
seen = json.load(open(seen_file)) if os.path.exists(seen_file) else {}
urls, now = [], {}
for u in re.findall(r'<loc>([^<]+)</loc>', open(os.path.join(build, 'sitemap.xml')).read()) + [origin + '/llms.txt']:
    rel = u[len(origin):].lstrip('/')
    f = next((p for p in ([os.path.join(build, rel)] if rel.endswith('.txt') else [os.path.join(build, 'index.html')] if rel == '' else [os.path.join(build, rel + '.html'), os.path.join(build, rel, 'index.html')]) if os.path.exists(p)), None)
    if not f:
        continue
    # the page minus build hashes in script and style names, so a rebuild alone does not count as a change
    body = re.sub(rb'/_app/immutable/[^"\']+|__sveltekit_[a-z0-9]+|version: "[0-9]+"', b'', open(f, 'rb').read())
    now[u] = hashlib.sha256(body).hexdigest()
    if seen.get(u) != now[u]:
        urls.append(u)
if not urls:
    print('IndexNow: nothing changed')
    sys.exit(0)
host = origin.split('://', 1)[1]
body = json.dumps({'host': host, 'key': key, 'keyLocation': f'{origin}/{key}.txt', 'urlList': urls[:10000]})
r = subprocess.run(['curl', '-sS', '-m', '60', '-o', '/dev/null', '-w', '%{http_code}', '-X', 'POST', 'https://api.indexnow.org/indexnow',
                    '-H', 'Content-Type: application/json; charset=utf-8', '--data-binary', body], capture_output=True, text=True)
print(f'IndexNow: {len(urls)} page(s) sent, answer {r.stdout or r.stderr.strip()}')
if r.stdout in ('200', '202'):
    json.dump(now, open(seen_file, 'w'))
