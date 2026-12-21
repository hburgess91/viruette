# The Cutting Room Floor

The demo archive, as one page of the site (the Demos key). A row of sleeves in two groups picks one shelf at a time:

- **On the records**: one sleeve per record, newest first, then the standalone singles. Each record's demos in the
  official track order. A song's early recordings, including any from before the band, stay with it.
- **Never released**: one tape box per era, newest first, and last **Before the band**: songs from before the band
  began that never reached a record.

Search, Play all and Shuffle sit above the sleeves. The chosen shelf is in the address (`/cutting-room#your-lacuna`,
`#unreleased-<era>`, `#before-the-band`); a song's slug as the fragment opens the shelf that holds it. Without a script
every shelf is listed and the sleeves jump to them.

Addresses: `/cutting-room`, `/cutting-room/<song>` and `/cutting-room/<song>/<recording id>`. The old
`/cutting-room/records`, `/outtakes` and `/before-viruette` pages, and `/demos`, forward to `/cutting-room`.

## Where the data comes from

Nothing about the recordings is written into the site by hand.

| File | Kept in | What it is |
| --- | --- | --- |
| `Tracks.json` | the demo archive folder (private) | The source of truth. Never edited by the site. |
| `Web/*.m4a` | the demo archive folder (private) | The listening files. Masters are never read. |
| `curation.json` | beside `Tracks.json` (private) | Approvals and presentation choices. Optional except for approvals. |

The publisher looks for the folder at `archive/data/demo-archive/` (ignored by git), or wherever `DEMO_ARCHIVE_DIR`
points. `Tracks.json` may sit at its top or in `meta/`.

The publisher (`archive/src/publisher/cuttingRoom.ts`) reads those, joins them to the official releases already in
the archive (for artwork, spelling and track order), and writes two things into the snapshot:

- `data/cutting-room.json`: only the fields the pages print.
- `media/demos/<hash>.m4a`: a copy of each approved listening file with its tags removed (no re-encoding), named
  by a hash of its contents. The original file name, the master path and the loudness figures do not leave.

The site reads only the snapshot.

## Nothing is public until it is approved

`curation.json` decides what leaves:

```json
{ "approved": ["A001", "A002"], "withheld": ["A099"] }
```

- `approved`: a list of recording IDs, or `"all"`. Absent or empty means nothing from the archive is published.
- `withheld`: IDs that never leave, whatever `approved` says.
- A production release contains only approved recordings and refuses to run if any development fixture is present.
- `npm run publish:asif` in `archive/` builds a private preview as if everything were approved. It is for looking,
  never for release, and its output must not be committed or deployed.

Until something real is approved, the ordinary preview shows the invented fixture set in
`archive/src/fixtures/demo-archive/` (made-up names, generated test tones).

## Adding more demos later

1. Add the new `.m4a` files to the archive's `Web/` folder and their rows to `Tracks.json`, as now.
2. Copy the folder (at least `Tracks.json`, `Web/`, `curation.json`) to `archive/data/demo-archive/`.
3. Add the new IDs to `approved` when they are cleared.
4. In `archive/`: `npm run publish:preview` to look, `npm run publish:release` to release. Then build the site.

New recordings join their song by the `song` value. A new song appears on the shelf its `category`, `release` and
`session` point to. No page needs editing.

The publisher prints how many recordings it held back and how many points it wants a person to look at. The list
is in the private receipt beside the snapshot: unknown release names, songs with no matching track, dates that
disagree with the shelf, recordings marked for review, and sessions that belong to no era.

## Presentation choices in `curation.json`

All optional. `Tracks.json` is never changed; these only alter what is printed.

| Key | Use |
| --- | --- |
| `bandStart` | `"YYYY-MM"`. Recordings dated before it are marked as before the band; a song with nothing later and no record goes under Before the band. |
| `eras` | The outtake shelves, in order: `{ "key", "label", "sessions": [...] }`. |
| `sessionTags` | A small tag for a session that is not an era of its own; `provisional: true` marks it uncertain. |
| `songs` | By `song` value: `title`, `release`, `tracks` (track numbers), `era`, `provisional`, `order` (recording IDs first), `lead` (the take a shelf plays), `sameAs` (fold into another song). |
| `recordings` | By ID: `label`, `kind`, `provisional`, `primary`, `note`, `song` (file it under another song value). |
| `vocabulary` | Words found in working titles and what to print instead, lower-case keys. |

How a recording is presented when nothing is overridden:

- **Title**: the song's name is taken off the working title and what remains becomes the version label
  ("V2" prints as "Version 2"). A working title that does not contain the song's name is quoted as found.
- **Kind**: demo, sketch (under a minute), alternate version, section, archive remix, or export. A recording with
  `suggested: false` is an export: it is kept out of the main list and offered under "near-identical exports".
- **Date**: a date that comes from a file's timestamp is printed to the month. Nothing is inferred beyond the data.
- **Provisional**: a recording with `review: true`, or a song or session marked provisional, says so on the page.

## Playing

One `<audio>` element for the whole site, created with `preload="none"`. No sound file is requested until a
listener presses play, and then only that one. A shelf plays through in order; a song's page plays through its
versions. The bar along the bottom shows the song, the version and its date, with previous, next and a seek strip
drawn from a loudness outline computed at publication.

`node tools/floor_shots.cjs <out dir>` walks the room in a real browser at desktop and phone sizes and checks these
promises: nothing fetched before a tap, one file per play, one sound at a time, sound carried across pages, seek,
previous and next, no control nested in another, no sideways scrolling.

## Hosting the sound

Dropbox is the private source and stays private. The site never links to it: no Dropbox address, token or path
appears in the snapshot or the built site, and the tests check for the source file names.

Recommended: the listening copies are served by the site's own host.

- **Cloudflare R2** behind the site's domain (for example `media.<domain>`), holding `media/demos/`. The names are
  content hashes, so files can be cached for a year and never need purging; a changed recording gets a new name.
  R2 serves byte ranges, which seeking needs.
- The whole set is about 480 MB in 131 files, the largest about 10 MB. It also fits within Cloudflare Pages' static
  file limits, so the first release can ship the sound with the site and move to R2 later without changing a page.
- Syncing is a script step after publication: copy `snapshot/media/demos/` to the bucket. Nothing reads Dropbox at
  run time.

Not recommended: Dropbox shared links as the player's source. They expose the account's folder structure, are rate
limited, and are not built for range requests from many listeners.

## Private preview on Cloudflare

The owner's preview runs as a Cloudflare Worker behind a password
(`tools/preview-worker/`). Every request, sound included, passes the password gate; the page asks search engines
not to index it and `robots.txt` disallows everything. The password is stored only as the Worker's secret.

    (in archive/)  npm run publish:owner         # real material only, as if approved: never for release
    (in site/)     npm run build
    python3 tools/preview-worker/deploy.py <copy of site/build> <password file>

Pages, scripts, styles, fonts and interface art (everything outside `media/`, about 4 MB) are packed into the Worker
itself, so a redesign costs no storage writes. Only `media/` (recordings, covers) lives in Workers KV, and only files
whose contents changed are written: the free plan allows 1,000 KV writes a day, which one full-site deploy used to
exhaust. Deletes and the media list are best-effort and are retried on the next deploy. It needs a Cloudflare token with Workers Scripts: Edit, Workers KV Storage: Edit and
Account Settings: Read. Cloudflare Pages is not used for the preview because its upload step needs its own key in
the same header as the API token, which this workspace's network proxy fills in.

`tools/floor_shots.cjs` can walk the live preview: set `PREVIEW_PASSWORD` and give the preview's address.

## Private preview inside a sandboxed viewer


`tools/frame_preview.cjs` packs a build for a viewer that serves the site from an unknown folder in a sandboxed
frame. Build with `SITE_APP_DIR=kit npm run build`, then `node tools/frame_preview.cjs <out dir>`. The real site
needs none of this.
