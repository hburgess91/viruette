#!/bin/sh
# Build the public site for viruette.com and deploy it to the Worker. Run from the project root.
set -e
# what the song pictures move to: new recordings are read once, then every song's looks and palette are written
python3 tools/analyse_songs.py site/static/media/audio site/static/media/demos || echo 'analysis skipped (librosa missing?)'
python3 -I tools/viz_index.py
# the trackers switched on for the public site and the consent strip's approved words: tools/live_env.sh
. tools/live_env.sh
# Google's own setting that would count page views twice stops the publish here
sh tools/ga_stream_check.sh
(cd site && SITE_ORIGIN=https://viruette.com npm run build)
D=archive/data/deploy
rm -rf "$D/site" && cp -r site/build "$D/site"
python3 -I tools/write_sitemap.py "$D/site" https://viruette.com
PUBLIC_HOST=viruette.com python3 -I tools/preview-worker/deploy.py "$D/site" "$D/password.txt"
# tell Bing and the other IndexNow engines which pages changed (after the site is live, so they can fetch them)
sleep 25; python3 -I tools/indexnow.py "$D/site" https://viruette.com || echo "IndexNow skipped"
