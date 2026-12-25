# Viruette analytics reference

How visits to viruette.com are measured, how links are named, and how to compare the website with Meta Ads and Metricool. Written for the band and for any assistant (ChatGPT, Claude) asked to analyse the numbers.

## Status

| Piece | State |
|---|---|
| Landing view of song pages | Live. Shown for `utm_medium=paid_social`, `ref=ad` or `ref=landing`. 34 songs have one. |
| Metricool website tracker | Live since 25 December 2026. |
| Google Analytics 4, `G-PTZZ8PFWSG` | Live since 25 December 2026. |
| Meta pixel `1901643983573691` | Switched on in the site since 25 December 2026, but **Meta refuses it on viruette.com**: the pixel's traffic permissions in Events Manager do not include the domain, so no event is sent until that is changed. Sends `PageView` and `SpotifyClick` on song pages only. |
| Consent strip | Words approved and live, 25 December 2026. Visitors in the UK, EU, EEA and Switzerland are asked first, separately for analytics and marketing. Nobody else is asked. |
| Metricool account | Instagram, Facebook, YouTube, TikTok, the website and the Meta ad account are connected. Read only. |

The live settings are in `tools/live_env.sh`, which `tools/deploy_live.sh` reads. Local builds without it have every tracker off.

## Setting up Google Analytics

Menu names are Google's at the time of writing and do move.

1. Go to analytics.google.com, sign in with the band's Google account, then **Admin → Create → Property**.
2. Name it `Viruette`. Set the reporting time zone to **United States, New York** (the Metricool brand uses the same zone, so days line up). Currency: US dollar.
3. Choose **Web** as the platform, enter `viruette.com`, name the stream `viruette.com`, and create it.
4. Copy the **Measurement ID**. Viruette's is `G-PTZZ8PFWSG`. It is not a secret.
5. **Required.** In the stream's **Enhanced measurement** settings, open the page-views options and turn off **Page changes based on browser history events**. The site sends its own page views; leaving this on counts in-site page changes twice. `sh tools/ga_stream_check.sh` reads the setting as Google serves it, and the publish script stops while it is on.
   In the same panel, turn off **Form interactions** (the site sends `mailing_list_submit` itself; Google's `form_submit` would be a second, less reliable sign-up event). Leave **Outbound clicks** on: its `click` event, by link domain, covers taps on Spotify, Bandcamp and the rest from the ordinary pages, where the site's own click events do not run.
6. **Admin → Data display → Custom definitions → Create custom dimension**, event scope, one for each row of the table under "Custom dimensions".
7. **Admin → Data display → Key events**: add `spotify_click`, `instagram_click`, `youtube_click`, `apple_music_click`, `bandcamp_click`, `mailing_list_submit`. They can only be marked after each has been received once, or typed in by name.
8. **Admin → Data collection → Data retention**: set to 14 months.
9. Leave Google signals and ads personalisation off. The site switches them off in code as well.

### Checking it works (after it is published)

1. Open `https://viruette.com/songs/swaya?utm_source=instagram&utm_medium=paid_social&utm_campaign=viruette_swaya&utm_content=test` on a phone.
2. In Google Analytics open **Reports → Realtime**. Within a minute there should be one `page_view`.
3. Tap Spotify. `spotify_click` should appear once, with `song_slug` = `swaya` and `creative_id` = `test`.
4. Tap "Full site". There should be one more `page_view`, not two.

### How Google's tag is started, and why the order matters

This property's Google tag sets itself up the moment it meets the `js` command, and at that moment sends a page view of its own: the address exactly as it stands (with `fbclid`), none of the site's labels, and consent as it stood then. It ignores `send_page_view: false` in a `config` that comes later. Only what is already queued ahead of `js` is respected. The site therefore queues, in this order: `consent default`, then `set` with `send_page_view: false` and the cleaned address, then `js`, then `config`. Changing that order brings the second page view back.

Stand-ins for `gtag` cannot show this, so `tools/real_tag_check.cjs` runs the local build against Google's real tag (and Meta's real script) with every event request answered locally. Run it before any publish that touches `lib/analytics.ts`, and against `https://viruette.com` afterwards.

Google's tag also keeps some parameter names for itself. `campaign_id` is one: it is swallowed and never arrives as an event parameter, which is why the campaign label is sent as `ad_campaign`.

## Events

Every event also carries `page_kind` (`landing` or `site`), `song_slug` on song pages, and the advert labels when the page address has them.

| Event | Sent when | Extra details |
|---|---|---|
| `page_view` | Once per page looked at | `page_location` (campaign labels kept, everything else in the query dropped) |
| `spotify_click` | Spotify key tapped on a landing page | `link_destination` = `track` |
| `instagram_click` | Instagram key tapped on a landing page | `link_destination` = `band` |
| `youtube_click` | YouTube tile tapped on a landing page | `link_destination` = `video` or `band` |
| `apple_music_click` | Apple Music tile tapped on a landing page | `link_destination` = `track` or `band` |
| `bandcamp_click` | Bandcamp tile tapped on a landing page | `link_destination` = `track`, `release` or `band` |
| `mailing_list_submit` | The sign-up form is submitted | `form_location` = `landing`, `footer` or `home` |
| `song_play` | A released recording starts in the site's player | `item_title`, `item_id` |
| `demo_play` | A demo starts in the site's player | `item_title`, `item_id` |
| `lyrics_view` | A song page showing its words is opened (not the landing view) | |
| `video_play` | A video is opened on the Videos page | `video_title`, `video_id` |
| `merch_click` | The merch link is tapped | |

Notes:

- **Mailing list.** The form posts straight to Substack, which answers in its own tab, so the site cannot see whether a sign-up succeeded. `mailing_list_submit` is an attempt. Substack's own subscriber figures are the count of real sign-ups. No email address or other form content is ever sent to Google or Meta.
- **Demo archive visits** are `page_view` events whose page path starts `/cutting-room`.
- **Return visits** use Google Analytics' own new and returning user figures.
- The Meta pixel's `SpotifyClick` is separate and unchanged. One tap sends one event to each, each under its own consent.

## Metricool website tracker

Metricool's own script (`tracker.metricool.com/resources/be.js`) with the band's account hash. It gives Metricool's Website section its visits and pages, beside the social figures.

- One count per page looked at, by the same rule as Google Analytics, so the two page counts should agree.
- It runs under **analytics** consent, the same answer as Google Analytics. Nothing is fetched from Metricool before that.
- The script is 379 bytes, fetched once, after consent and after the page has loaded.
- Each count sends the account hash, the page address, the window size and the page the visitor came from. The address keeps the campaign labels and drops `fbclid` and everything else, as for Google Analytics.
- It sends page counts only. The click and play events above go to Google Analytics, not Metricool.
- If Metricool's snippet is ever pasted into the site by hand as well, the site's own copy stays off so nothing is counted twice.

## Custom dimensions to register

All event scope.

| Dimension name | Event parameter | Meaning |
|---|---|---|
| Song | `song_slug` | The song's address name, e.g. `swaya` |
| Creative | `creative_id` | Which video or post (`utm_content`), e.g. `swaya_chorus` |
| Ad campaign | `ad_campaign` | `utm_campaign`, e.g. `viruette_swaya` |
| Traffic source | `traffic_source` | `utm_source` |
| Traffic medium | `traffic_medium` | `utm_medium` |
| Placement | `placement` | `utm_term`, filled by Meta, e.g. `instagram_reels` |
| Page kind | `page_kind` | `landing` or `site` |
| Link destination | `link_destination` | Whether a link went to the track, the video, the release or the band's page |
| Form location | `form_location` | Where the sign-up form stood |
| Item title | `item_title` | The recording played |
| Video title | `video_title` | The video opened |

The advert labels are attached only to events on the page the visitor landed on. For what the same visitor does later in the visit, use Google Analytics' own session dimensions: **Session source / medium**, **Session campaign** and **Session manual ad content**.

## Link naming

| Where the link is | `utm_source` | `utm_medium` | `utm_content` |
|---|---|---|---|
| Paid Instagram advert | `instagram` | `paid_social` | the creative, e.g. `swaya_chorus` |
| Paid Facebook advert | `facebook` | `paid_social` | the creative |
| Instagram bio | `instagram` | `organic_social` | `bio` |
| Instagram Story | `instagram` | `organic_social` | `story` or `story_<name>` |
| Facebook post | `facebook` | `organic_social` | `post` or `post_<name>` |
| YouTube description | `youtube` | `organic_video` | `description` or `description_<name>` |
| YouTube Shorts | `youtube` | `organic_video` | `shorts` or `shorts_<name>` |
| Substack newsletter | `substack` | `email` | `newsletter` or `newsletter_<name>` |

- `utm_campaign` is always `viruette_<song>`, with hyphens as underscores: `viruette_swaya`, `viruette_g_vid`. Links to the front page use `viruette_home`.
- `utm_term` is for paid adverts only: `utm_term={{placement}}`, which Meta fills in.
- All values are lower-case letters and digits joined by underscores. Anything else is ignored by the site's own labels.
- Organic links to a song add `ref=landing` to get the one-screen landing view. Paid links get it from `utm_medium=paid_social`.
- In Meta Ads Manager, name the **campaign** the same as `utm_campaign` and each **ad** the same as `utm_content`. Then the three tools share one set of names.

### Making links

```
node tools/tracked_link.cjs swaya paid-instagram swaya_chorus
node tools/tracked_link.cjs g-vid instagram-story teaser
node tools/tracked_link.cjs deadtooth substack
node tools/tracked_link.cjs --list      # every song, every place
```

Examples:

| Use | Link |
|---|---|
| SWAYA, paid Instagram, chorus | `https://viruette.com/songs/swaya?utm_source=instagram&utm_medium=paid_social&utm_campaign=viruette_swaya&utm_content=swaya_chorus&utm_term={{placement}}` |
| SWAYA, paid Instagram, verse | `https://viruette.com/songs/swaya?utm_source=instagram&utm_medium=paid_social&utm_campaign=viruette_swaya&utm_content=swaya_verse&utm_term={{placement}}` |
| DEADTOOTH, paid Facebook | `https://viruette.com/songs/deadtooth?utm_source=facebook&utm_medium=paid_social&utm_campaign=viruette_deadtooth&utm_content=deadtooth_chorus&utm_term={{placement}}` |
| G-VID, Instagram Story | `https://viruette.com/songs/g-vid?ref=landing&utm_source=instagram&utm_medium=organic_social&utm_campaign=viruette_g_vid&utm_content=story` |
| SWAYA, YouTube description | `https://viruette.com/songs/swaya?ref=landing&utm_source=youtube&utm_medium=organic_video&utm_campaign=viruette_swaya&utm_content=description` |
| Front page, Instagram bio | `https://viruette.com/?utm_source=instagram&utm_medium=organic_social&utm_campaign=viruette_home&utm_content=bio` |

The full list for every song with a landing view is in `docs/TRACKED_LINKS.md`.

## Answering the reporting questions

| Question | Where in Google Analytics |
|---|---|
| Landing-page visitors | Users with `page_view` where Page kind = `landing` |
| Conversion rate by destination | Each click event's users divided by landing-page users, in an Exploration |
| Spotify clicks per advert | `spotify_click` count by Creative |
| Instagram clicks per advert | `instagram_click` count by Creative |
| Mailing-list attempts | `mailing_list_submit` by Creative or Session manual ad content |
| Country and device | Built-in Country and Device category dimensions |
| Engagement time and bounce rate | Built-in. Bounce rate is 1 minus engagement rate. A visit with a key event counts as engaged, which is why the click events are key events |
| Songs and creative variations | Any event by Song and Creative |
| Interest beyond one tap | `song_play`, `demo_play`, `lyrics_view`, `video_play` by Session manual ad content |

## Comparing the three tools

| Tool | What it measures directly | Shared names |
|---|---|---|
| Google Analytics | What visitors do on viruette.com | `utm_campaign`, `utm_content`, `utm_term` |
| Meta Ads | Spend, impressions, reach, link clicks, video plays, and the pixel's `SpotifyClick` | Campaign name = `utm_campaign`, ad name = `utm_content` |
| Metricool | Website visits and pages (its own tracker). Each reel, post, story and video: reach, views, watch time, retention, likes, comments, saves, shares; account followers over time; for promoted reels, paid reach, clicks and spend | Match by post and by date |

Use the same reporting period in all three, in New York time. Check the Meta ad account's time zone; if it differs, days will not line up exactly.

**Measured directly:** landing-page visits, taps on each destination, form submissions and on-site plays, per advert.

**Inferred only:** follower growth, saves and shares caused by an advert. Metricool shows followers by day and saves and shares by post, not by which advert a person saw. Comparing a campaign's dates against follower growth shows a relationship in time. It does not show that any follower came from any advert, and should not be reported as if it did.

Metricool, 25 December 2026: the brand was connected that day with Instagram, Facebook and YouTube. A read of the last 30 days of reels returned no rows yet, and no Meta ad account is linked to it.

Expect the tools to disagree. Meta counts a link click when the advert is tapped. Google Analytics counts a page view only once the page loads and, in the UK and EU, only if the visitor agrees. Website numbers will be lower.

## Privacy

- Two separate consents: analytics (Google) and marketing (Meta). Either can be given without the other.
- Visitors in the UK, EU, EEA and Switzerland are asked first and nothing is sent until they agree. Visitors elsewhere are not asked. If the country is unknown, the visitor is asked.
- No email address, name or form content goes to either tool. `fbclid` and other identifiers are removed from the address given to Google.
- Local builds and previews never contact Google or Meta.

## Switching it on

The settings for the public site are in `tools/live_env.sh`. Leave a line out and that tracker is off.

| Setting | Effect |
|---|---|
| `GA_MEASUREMENT_ID=G-PTZZ8PFWSG` | Turns Google Analytics on |
| `META_PIXEL=1` | Turns the Meta pixel on |
| `METRICOOL=1` | Turns Metricool's website tracker on |
| `CONSENT_ASK`, `CONSENT_YES`, `CONSENT_NO` | The strip's question and two answers. Without them there is no strip and UK and EU visitors are never counted |
| `CONSENT_AGAIN` | The link that reopens the question |
| `CONSENT_CHOOSE`, `CONSENT_ANALYTICS`, `CONSENT_MARKETING`, `CONSENT_SAVE` | Let a visitor pick one purpose without the other |

The checks are `tools/ad_view_test.cjs` (behaviour, consent, layout) and `tools/tracking_sweep.cjs` (every landing page and the ordinary pages). Both run against local builds with stand-ins for Google, Meta, Metricool and Substack.
