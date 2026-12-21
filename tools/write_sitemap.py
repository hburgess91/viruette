"""Write sitemap.xml into a static build: every page except 404, under the given origin."""
import os, sys
from xml.sax.saxutils import escape
build, origin = sys.argv[1], sys.argv[2].rstrip('/')
urls = []
for d, _, fs in os.walk(build):
    for f in fs:
        if not f.endswith('.html') or f == '404.html':
            continue
        rel = os.path.relpath(os.path.join(d, f), build)[:-5]
        rel = '' if rel == 'index' else rel[:-6] if rel.endswith('/index') else rel
        urls.append('/' + rel)
urls.sort()
with open(os.path.join(build, 'sitemap.xml'), 'w') as h:
    h.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n')
    h.writelines(f'<url><loc>{escape(origin + u)}</loc></url>\n' for u in urls)
    h.write('</urlset>\n')
print(len(urls), 'pages in the sitemap')
