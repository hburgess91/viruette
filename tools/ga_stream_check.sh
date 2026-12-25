#!/bin/sh
# Reads the settings Google publishes for the site's Google Analytics stream and stops if one of them would make the
# site count page views twice. It downloads Google's tag script (the same file a visitor's browser fetches) and sends
# no analytics event.   sh tools/ga_stream_check.sh [G-XXXXXXXXXX]
ID="${1:-$GA_MEASUREMENT_ID}"
[ -n "$ID" ] || { echo "Google Analytics: off (no measurement id)"; exit 0; }
TAG=$(curl -fsS -m 40 "https://www.googletagmanager.com/gtag/js?id=$ID") || { echo "Google Analytics: could not read the stream settings for $ID (network); not checked"; exit 0; }
echo "$TAG" | grep -q "\"vtp_instanceDestinationId\":\"$ID\"\|$ID" || { echo "Google Analytics: Google does not know $ID"; exit 1; }
on() { echo "$TAG" | grep -q "\"function\":\"__ccd_em_$1\"" && echo on || echo off; }
echo "Google Analytics stream $ID, enhanced measurement as Google serves it now:"
echo "  outbound clicks: $(on outbound_click)   form interactions: $(on form)   scrolls: $(on scroll)   site search: $(on site_search)   video: $(on video)   downloads: $(on download)"
if echo "$TAG" | grep -q '"vtp_historyEvents":true'; then
	echo "  page changes based on browser history events: ON"
	echo "STOP: with that setting on, Google counts every in-site page change itself as well as the site's own page view, so"
	echo "pages are counted twice. Turn it off: Admin > Data streams > the stream > Enhanced measurement (gear) > Page views >"
	echo "Show advanced settings > untick 'Page changes based on browser history events' > Save. It can take a few minutes to"
	echo "show here. (To publish regardless: GA_ALLOW_HISTORY_EVENTS=1)"
	[ "$GA_ALLOW_HISTORY_EVENTS" = 1 ] || exit 1
else
	echo "  page changes based on browser history events: off (as the site needs)"
fi
