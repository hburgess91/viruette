# The trackers switched on for the public site, and the approved words of the consent strip.
# Sourced by tools/deploy_live.sh, and by local test builds, so the checks run against exactly what is published:
#   . tools/live_env.sh && (cd site && npm run build)
# Leave a line out and that tracker is off. None of these values is a secret: each is visible in the published pages.
# See docs/ANALYTICS.md.

# Metricool's website tracker (site/src/lib/metricool.ts). Approved by the owner, 25 December 2026.
export METRICOOL=1
# Google Analytics 4 (site/src/lib/analytics.ts): the measurement id of the Viruette property's web stream.
export GA_MEASUREMENT_ID=G-PTZZ8PFWSG
# The Meta pixel (site/src/lib/pixel.ts; its id is fixed in that file).
export META_PIXEL=1
# The consent strip, shown to visitors in the UK and the EU. The owner approved these words on 25 December 2026.
# Without the first three there is no strip and those visitors are never counted.
export CONSENT_ASK="Can we count visits and tell Meta when you tap Spotify?"
export CONSENT_YES="Yes"
export CONSENT_NO="No"
export CONSENT_AGAIN="Tracking choices"
export CONSENT_CHOOSE="Choose"
export CONSENT_ANALYTICS="Visit counts"
export CONSENT_MARKETING="Meta adverts"
export CONSENT_SAVE="Save"
