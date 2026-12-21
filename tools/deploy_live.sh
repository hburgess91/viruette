#!/bin/sh
# Build the public site for viruette.com and deploy it to the Worker. Run from the project root.
set -e
(cd site && SITE_ORIGIN=https://viruette.com npm run build)
D=archive/data/deploy
rm -rf "$D/site" && cp -r site/build "$D/site"
python3 -I tools/write_sitemap.py "$D/site" https://viruette.com
PUBLIC_HOST=viruette.com python3 -I tools/preview-worker/deploy.py "$D/site" "$D/password.txt"
