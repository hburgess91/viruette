"""Write sitemap.xml into a static build: every page except 404, under the given origin.
Left out: pages that only send the visitor on (a refresh to another page, or a canonical pointing elsewhere) and
pages marked noindex, because a sitemap should list only pages that are themselves the answer."""
import os, re, sys
from xml.sax.saxutils import escape
build, origin = sys.argv[1], sys.argv[2].rstrip('/')
urls = []
for d, _, fs in os.walk(build):
    for f in fs:
        if not f.endswith('.html') or f == '404.html':
            continue
        rel = os.path.relpath(os.path.join(d, f), build)[:-5]
        rel = '' if rel == 'index' else rel[:-6] if rel.endswith('/index') else rel
        head = open(os.path.join(d, f), encoding='utf-8', errors='replace').read().split('</head>')[0]
        if re.search(r'http-equiv="refresh"|name="robots" content="[^"]*noindex', head):
            continue
        canon = re.search(r'<link rel="canonical" href="([^"]+)"', head)
        if canon and canon.group(1).rstrip('/') not in ('/' + rel, origin + '/' + rel, '/' + rel + '/', ''):
            if canon.group(1).split('#')[0].rstrip('/').replace(origin, '') != '/' + rel:
                continue
        urls.append('/' + rel)
urls.sort()
with open(os.path.join(build, 'sitemap.xml'), 'w') as h:
    h.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n')
    h.writelines(f'<url><loc>{escape(origin + u)}</loc></url>\n' for u in urls)
    h.write('</urlset>\n')
print(len(urls), 'pages in the sitemap')
