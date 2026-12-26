# Change log

Every entry is confined to `viruette-site/`. No other file in this repository, no other repository, no hosting
setting, no bucket and no DNS record has been changed.

## Watch: pixel-art worlds (22 December 2026)

- The player has a small television tab on its top edge, "WATCH", showing the sleeve and glowing while a song plays; the first few songs also show a "Watch it" tag beside it.
- Watch can show a record's own world: a painted pixel scene drawn live, held to a fixed palette and dithered, then passed through the CRT screen. The CH key (or C) turns between the world and the earlier looks.
- First world, for MERIDIAN and its sessions: an apartment block across the street. The sleeve's cyan disc crosses the sky, windows light up as it darkens, people in them get on with their evening, and in the choruses the whole block dances on the beat. Roof with pigeons for intros and outros, the street for choruses, one window up close for bridges.
- Every song gets its own version of its world, fixed to that song: time of day (dusk, night, dawn, noon, storm), weather (rain, snow, fog, wind), colouring, the pattern the windows light in, how people dance, what is thrown at the picture (paint, poured paint, confetti, ribbons), the order of shots, and sometimes a tape counter.
- No one is shown playing an instrument.
- Eight more worlds, each with a version for every song: Your Lacuna (an engraved eye over a bare plain, a staircase into cloud, a room, a fall down a shaft, moths), Waylaid in Aspic (a woodcut tavern of animal-headed patrons, wobbling like jelly on the beat), Call Me Annabel (a candlelit night told as a short film), the Viruette single (a shop window of mannequin busts in the rain), TEMPER TEMPER and DEADTOOTH (ransom-note title type that bends and shatters, an x-ray jaw, a tooth).
- Demos have three lo-fi themes besides their era's own world, each coloured by the era: a bedroom four-track late at night, a notebook of boiling pencil faces and doodles, and a VHS home movie of ordinary days. Each demo is dealt one of the four, fixed to it; singles keep their own world.
- On-screen camcorder and tape words show only a running counter: never a calendar date.
- Watch is easier to find: the player's right-hand end is now a little lit television showing a still of the playing song's world, and every record page has a WATCH key beside PLAY that starts the record and opens its world.
- Skipping a song no longer flashes a photograph: the old song's picture holds until the next song's world is wholly loaded, then the set cuts over through static.
- The Watch television in the player is bigger, with WATCH on a lit plate under the screen.
- The channel key in Watch is now a lit dial with the channel's number; a swipe up or down on the picture also changes channel, and a pointer shows the dial the first few times.
- Key sounds wake again after anything interrupts them (music starting, the phone locking), and the first tap unlocks sound on phones.
- The footer's list of pages is gone (the keys at the top already do that job); the footer keeps the social links and the mailing list. The comic lyric book is linked from Lyrics, and the timeline from Press.
- Record pages open with a strip of every record's sleeve (the one you're on lit) and an All records key, so the other releases are one tap away.
- Two year-end lists from a Boston blog are now dated 2023 and 2024.
- Timeline: newest first all the way through, inside each year as well as across years.
- Demos: each record's sleeve is shown as a home-dubbed copy (photocopied black and white, with a taped DEMOS label), the group is called Record demos, and each record's line starts "Demos", so the demos never read as the released records.
- Home: "The demo archive" is a key of its own under Listen; the inner pages' keys still say Demos.
- Watch, every world rebuilt: each record's world is now a run of 12 to 20 places of its own, cut on the bar lines (every 1 to 2 bars in a chorus, 2 to 4 in a verse), never holding one place long and never going dark mid-song, with a real opening and ending. No dancing figures anywhere; the music shows through the places themselves (lights, machines, weather, steam, water, faces). Each song walks its places in its own order, with its own colouring.
- Watch: a scene that works out a size below zero draws nothing instead of failing, and a fault in one frame never blanks the picture.
- Photo viewer on phones: quick taps on the arrows no longer zoom the page, and wide photos stay inside the screen; no key or link anywhere zooms on a double tap.
- The timeline page is gone, with its links from Press and the directory.
- Videos: no spotlighted video; the page is the grid, and a tapped video grows out of its tile into a full-screen player that shrinks back on close.
- Photo viewer: no descriptions under the pictures (kept as alt text only).
- The comic lyric book and the two cancelled shows are off the site (kept, hidden, in the archive).
- A new live set of photographs from a July 2026 show.
- Watch on phones: a song's world that fails to load no longer leaves the screen on TUNING; the old world's canvases and the picture's graphics memory are handed back when a song changes or Watch closes (phones cap both).
- The words on a song page are headed just "Words": the notes saying where the words came from are gone, from the page and its data.
- Generated art for the worlds is kept under `art/raw/worlds/` with its prompts; prepared images under `site/static/art/worlds/`.

## The band's live ledger (21 December 2026)

- Shows now follow the band's own live ledger (the owner's workbook, revised 9 September 2026): 15 shows added (13 played, 2 cancelled; a private booking left out), one festival date made exact, and bills rewritten to who actually played. Acts the ledger says dropped off a bill are kept as "did not appear"; acts it does not mention are kept and listed for the owner.
- Set lists for 25 shows, each marked complete, reconstructed afterwards, or planned, as the ledger says; covers name the original artist, medleys and segues are marked. New set-list quality value: reconstructed.
- On a show page the set list sits beside the bill on wide screens, in the compact list style, with notes on the song's own line.
- Videos show who directed them.
- Press items gain an "award" type; the Press page lists award nominations above the coverage, and they appear on the Timeline.
- Not brought in: fees, room capacities, listener counts, the ledger's private remarks, or anything from the growth workbook (streams, earnings, submissions, ad spend).

## Album lyrics re-split (21 December 2026)

- Fixed: the supplied album lyrics file was first split only on headings in capitals, so five songs whose titles are in ordinary case were merged into the end of the song before them. The file is now split on every track title; the five get their own words (with the publishing permission the other seven already had) and the other five pages lose the extra verses.
- Checked every song's words on the site for another song's title on a line of its own: none.

## Mailing list through Substack (21 December 2026)

- The sign-up form now posts to the band's Substack (viruette.substack.com), the way Substack's own embedded form does; Substack's confirmation page opens in a new tab so playback carries on.
- The preview's own address store is removed (the Worker's /__subscribe handler, its KV namespace and subscribers.py): the site keeps no addresses.

## Quieter home page (21 December 2026)

- The mailing-list form moves off the home page into a paper card, opened by an envelope beside the band's links (Esc or a tap outside closes it; without a script the form still posts and the card reopens with its answer).
- The next show becomes a small date tag on the Shows key, in place of the ticket under the keys.
- Listening links filled in: an album's Apple Music page and two singles' Spotify pages (supplied by the owner); a single's release date corrected from Apple Music and the owner.

## Milestone A

- Read the brief in full. Read Proofs of Concept from a read-only copy outside this repository; changed nothing in it.
- Confirmed the Krelworld working branch matched `main` before starting; added only the `viruette-site/` folder.
- Set the 28-colour palette, wrote the art generator and the layer builder.
- Generated plate candidates for Reception in two shapes; chose one of each; added the clerk, reel and glance frames.
- Built the Reception study and checked it at 320, 390, 1440 and 1920 px, playing, menu, reduced motion, no script.
- After review notes: retired the "Institute" name; replaced web type with three bitmap faces made for the site and
  set all first-screen lettering on the pixel grid; cut the wording back to titles, dates and labels.
- Not done, by design: no deployment, no domain, no private editor yet, no real recording, lyric or photograph.
- After the review: named the building Viruette Municipal Archive; removed the proposed exhibit and its wording; removed
  the photocopier control; redrew the stairwell as stairs going down; the Play key now names the newest release.

## Milestone B

- Added `archive/` (private editor, record model, grants, CSV intake with undo, picture intake, backup and restore) and
  the publisher that writes `snapshot/`. Added `site/`, which is built only from the snapshot.
- Built one public journey end to end on development fixtures, with a player that carries across pages.
- Added the Lyrics room, credits on releases, recordings and songs, and words on recording pages.
- After review notes: long text is typewritten (Special Elite, Apache 2.0, replacing Cabin) on aged index cards; the
  wall is embossed wallpaper; lyric sheets carry the archive stamp.
- After review notes: the header, links, Play key, front-desk controls, buttons and player bar are drawn fittings
  generated in PixelLab, not styled boxes.
- After review notes: the clerk is replaced by the jewellery bust from the band's first single cover, with a turn
  animation on the bell.
- Release artwork is shown wherever a release appears; the publisher makes a 480 px copy of each picture for cards.
- The band's own records, lyrics, credits and artwork are filed only in `archive/data/` (ignored by git), all held in
  review with permissions pending. None of it is in this repository or in the committed screenshots.
- Not done, by design: no deployment, no domain, no real audio, nothing released.

## The Cutting Room Floor

- The Demos page is replaced by a room with three entrances: The Records, The Outtakes and Before Viruette. Songs
  are grouped by composition, with versions behind an expandable row; near-identical exports sit behind a second one.
- The publisher gained a demo-archive stage: it reads `Tracks.json` and an optional `curation.json` from the private
  data folder, publishes only approved recordings, strips tags from the listening copies, names them by content hash,
  and lists doubtful filings in the private receipt. Seven tests cover it.
- The player shows song, version and date, with previous, next and a seek strip; a shelf or a song plays through.
  Search and filters by era and release; every song and version has its own address.
- New drawn pieces: tape-box rows for the outtakes, a header picture for the room, a foxed card.
- The header no longer overflows between 760 and 1600 px; its link reads "Cutting room".
- The band's demo recordings, their titles and the curation file are only in `archive/data/` (ignored by git).
  None is approved for release. The committed screenshots and tests use invented fixtures and test tones.
- Not done, by design: no deployment, no public recording. Hosting recommendation is in `docs/cutting-room.md`.

## Simpler site (December 2026)

- Header: five plain words on every page and screen size (Music, Shows, Demos, Lyrics, Press), the current section
  underlined; the Menu dialog and its themed room names are gone; the footer lists every section.
- Home: the hall is now a picture only (no hotspots, bell or status line; the reels turn while anything plays), followed
  by the latest release with its listening links, upcoming shows, the three demo collections and the other records.
- The Outtakes: one tape-box lid per era with a masking-tape label and a numbered log of songs, a PixelLab leatherette
  texture (art/manifests/tex_b.json), plain play buttons, Play all and Shuffle; the versions opener is lighter everywhere.
- The player bar shares the leatherette texture.
- Owner preview (`npm run publish:owner`) carries no development fixtures.
- Private preview deploy packs pages and art into the Worker; only media is stored in KV.
- Fixture-only screenshots: docs/review/simplify/.


## Central picture and buttons (December 2026)

- Home page: one central picture, the mannequin bust in an arched window, with rain on the glass and a slow, rare
  lightning glow (about once every 9 to 18 seconds, never a strobe; both stop under reduced motion or "pause
  animation"). The "Viruette" lettering sits to its left and four push-button plates to its right; on phones they stack.
- The "Viruette" lettering (still, small and rippling) is copied from Proofs of Concept's `art/final/ui/` with the
  owner's permission. Proofs of Concept itself was read from a copy and not changed.
- The Cutting Room Floor entrance uses the same layout: the tape machine in the centre, three button plates for
  The Records, The Outtakes and Before Viruette.
- New PixelLab art (`art/manifests/hero_a.json`), assembled by `tools/build_hero.py` into `site/static/art/hero/`.
- Review screenshots from a fixture-only build: `docs/review/central/`.

## One-screen home page and demo pickers (December 2026)

- Home page: one screen that never scrolls, with no header bar. The lettering, the bust and five keys (Music, Shows,
  Demos, Lyrics, Press) are all there is. The latest-release, shows and more-music blocks moved off the home page;
  those pages already carry them. "Pause rain" sits in the top corner. The player bar, when open, takes its own room.
- Keys: new PixelLab tape-deck keys (`art/manifests/buttons_b.json`), cream at rest and lit amber (the same key,
  recoloured on the palette) when pointed at, focused or current; they press down when clicked.
- The Records: a row of record sleeves at the top. Choosing one shows that record's demos only, with a "Play the
  demos in order" link; the address carries the choice (`#your-lacuna`). Without a script every record stays listed.
- The Outtakes: the same picker by era, with "All eras" first.
- Fixed: on phones the sleeve row widened the page and the browser zoomed out. The playback check now fails on that.

## Keys on every page, page-change animation, one Demos page (December 2026)

- Inner pages: no header bar. The home page's keys, small, in a row at the top, with the small lettering leading
  home; the current page's key is lit. Every page shares the home page's dark wall and pool of light.
- Moving between pages, the keys slide and resize into their new places and the page fades in (view transitions);
  instant for anyone who asked for less movement, and in browsers without view transitions.
- Demos: the entrance and its three doors are gone. One page: the tape machine beside the title, search, Play all,
  Shuffle, then sleeves in two groups (On the records; Never released, ending with Before the band) and one shelf at a
  time. The old shelf addresses forward to it. See `docs/cutting-room.md`.
- Demo archive metadata updated from the owner's Dropbox (134 recordings; the previous 131-recording files kept
  privately for reference). Three new recordings filed.
- No search anywhere: removed from Demos, Lyrics and Songs at the owner's request. The sleeves and lists do the finding.
- Preview deploy: a failed media upload (Cloudflare's free daily write allowance) no longer stops the pages going up;
  those files are tried again next time. The three new recordings are held back until they can be uploaded.

## The weather

- Clicking or tapping the bust on the home page changes the weather: rain, storm, snow, a clear night with a
  moon and stars. The choice is remembered in the browser. A storm brings frequent lightning; rain brings it rarely.
- Removed both "Pause rain" buttons (home page and footer).
- Removed every reduced-motion switch at the owner's request: the site animates the same for everyone. Animation
  still stops while the tab is hidden. The reduced-motion check is gone from `tools/access_checks.cjs`.
- Phone portrait: smaller lettering on the home page, and the picture scales in half steps so it fills its space.
- Checked: playback checks locally and on the preview, access checks and private-name scan on the fixture build,
  every inner page at 390 px wide with no sideways scroll. Screenshots: `docs/review/central/weather_*.png`.

## The band elsewhere

- Bandcamp, Spotify, YouTube and Instagram, as supplied by the owner (21 December 2026), are stored as outside links on
  the band's act record in the archive (`archive/data/intake/band_links.ts`), so they can be changed there.
- Four pixel marks drawn to each service's shape in its own colours, at the owner's request (`tools/build_social.py`).
  They sit under the keys on the home page and in the footer of every other page, and open in a new tab so playback
  carries on. Bandcamp comes first.
- The press kit lists the same four as plain addresses under "Elsewhere".
- Checked: every page at 390 px with no sideways scroll, home page on a 360 x 640 phone with no scroll, playback
  checks locally and on the preview, access checks and private-name scan on the fixture build.

## Press coverage and shows

- A web search at the owner's request found 41 pieces of press coverage (2022 to 2026) and 28 shows (August 2022
  to July 2026). The private lists, with every source address, are in `archive/data/intake/press/` and
  `archive/data/intake/live/`; the import scripts are `press_import.ts` and `shows_import.ts`.
- Everything went in for review: it shows on the owner preview and stays out of a production build until approved.
  Each show's sources are stored as sources with a claim on its date.
- Press kit: coverage now sits full width under the two columns, grouped by year, newest first, opening in a new tab.
- Shows: past shows list newest first (the page already did this); every show page checked at 390 px.
- The owner confirmed every show and press item (21 December 2026). They, and the venues, other acts and bill rows
  made with them, are now public (`archive/data/intake/press_shows_approve.ts`).

## Experiment: pages that turn instead of scroll (computer only)

- On screens at least 1100 x 600, inner pages no longer scroll down. Content flows into columns across a fixed spread
  under the keys, and the spread turns sideways a page at a time: the ◀ / ▶ keys and page count at the bottom, the
  mouse wheel or trackpad, the arrow and Page Up/Down keys, Home and End. Keyboard focus turns to the page it lands on;
  a link to a song turns to that song. The spread shortens when the player is open. Phones and small windows scroll
  as before. Code: `site/src/lib/deck.svelte.ts`, the layout, and the "spread" rules at the end of `app.css`.
- Demos and Music use two wider columns; two-part rows (shows, coverage) stack inside a column.
- The demo playback checks focus a control before clicking it (focus turns the spread to its page).
- Added the Pom Poko show at Warehouse XI, 23 January 2025, confirmed by the owner. The show import now matches on
  date and venue (`shows_import.ts`); five duplicates it made by matching on title were removed (`shows_dedupe.ts`).
- The owner tried the page-turning layout and it doesn't work for them: removed. Computers scroll as before.
- Demos (21 December 2026, at the owner's word): one recording withdrawn and two refiled as earlier versions of released songs. The details are in the private archive.

## Less scrolling

The owner wanted less scrolling, but not the page-turning layout. Each page keeps scrolling normally and is shorter instead:
- Shows and press coverage sit behind a row of year keys (newest year first, plus All), in two columns on a computer.
- Lyrics: the records stand side by side (three across on a computer, two on a tablet).
- Music: four sleeves across on a computer.
- Demos: on a computer the record and era picker stays put in a column on the left while the chosen shelf scrolls on the right, so another record is always one click away. The title row runs across the top.
- Shorter rows in lists, with touch targets still at least 44 pixels.
- Demos (21 December 2026, at the owner's word): two more recordings withdrawn and one song moved to another era. The details are in the private archive.

## Music, home, Press and a quieter Demos page

- Music: the newest record up front, its sleeve with the record half out, a key to listen where it is sold, its tracklist, and its demos played in place. Earlier records stand on a wooden shelf; pointing at one slides its record out.
- Home: the band's pages, as pixel icons on small tiles, and the press and booking address now sit under the name. The address lives on the front desk record in the private archive, not in the code. The front desk's development placeholders were cleared so it is real.
- Press is now only the archive of coverage, by year.
- Demos, after research into how archives and record pages present long tracklists (one line per track, mixed case, detail on demand):
  - each song is one line: a number that turns into a play key when pointed at (always a play key on touch screens), the title, the length of its main recording, and a quiet count of versions
  - the versions open one song at a time, in mixed case, with a small link mark for each
  - shelf headings: cover (linking to the record as released), title, one quiet line and a Play all key
  - the picker shows titles only, under "Records" and "Unreleased"
  - the page heading keeps the count and one Shuffle key

## Moving between things

The owner liked the main keys gliding into place between pages and wanted the same feel everywhere (view transitions; browsers without them just change).
- Between pages: the page title and the trail above it drop away as the new words rise into place; the footer and the player stay put; a record's cover glides from Music (or a Demos shelf, or a song) to the record's page and its title with it; a song's title glides from its Demos row into its own page; a venue glides from Shows into the show's page.
- Within a page (`site/src/lib/vt.ts`): choosing a record or era on Demos slides the old shelf out and the new one in; the year keys on Shows and Press do the same for their lists; opening a song's versions parts the rows below to make room, and closing them draws the rows back.
- Small things: keys and buttons press in, a song's number shrinks away as its play key grows in, list rows ease sideways when pointed at, sleeves lift.
- The playback check now waits for a song to finish opening.
- Fix: a song's own page had picked up the Demos index's two-column layout on wide screens, squeezing its versions into a narrow column. The side column now belongs to the index alone. A song from before the band says so once, in its heading, not on every version and every row.

## Playable titles, and "Home"

- Clicking a song's title on the Demos page plays it. Each song's own page is reached by the "#" mark on its row, or "About this song" in its opened versions.
- "Front desk" now reads "Home" in every keys bar.

## Released recordings, videos, timeline, mailing list, link previews

- The issued recordings play on the site. Listening copies (192k MP3, metadata removed) are made privately from the masters by an intake script, each with a stream grant recording the owner's approval. They are rebuildable, so the encrypted backup leaves them out.
- The player flips between a demo and its released recording at the same moment in the song ("Demo" / "Released" keys), from any demo or released track.
- Listening links: albums link to Bandcamp (vinyl) and to Spotify; EPs and singles link only to Spotify and Apple Music.
- Videos: music videos and live films, chosen from reels beside one screen. Nothing loads from YouTube until a visitor presses play (youtube-nocookie), and the site's player pauses.
- Timeline: demos, records, shows, press and videos by date, a year at a time. Demos on it play in place.
- Mailing list: one field on the home page and in the footer. The Worker keeps addresses in their own KV namespace, which deploys never touch; tools/preview-worker/subscribers.py writes them to a private CSV.
- Next show: a ticket stub under the home keys while a show is announced. It hides itself once the day has passed.
- Link previews: Open Graph tags on every page, with 1200x630 cards made at build time from the approved covers (never committed). Set SITE_ORIGIN when the site moves to its own domain.

## Owner answers on the live ledger (21 December 2026)
- Three support acts confirmed as having played; one song in a set marked as a cover.
- A cover single added with its official artwork and Spotify and Apple Music links; its live performances now point at the song.
- The comic lyric book added to Objects, with its cartoonist credited.
- Song pages with no words or notes now use the full width for recordings and performances.

## Photos (21 December 2026)

The owner asked for every band photo shoot found in the band's email and the photographers' shared folders to go on
the site. Ten shoots, 2022 to 2026, are in the private archive, each frame with a metadata-free display copy, a plain
description, the photographer's credit and a display grant that cites the request. Shoots whose credit, date or show
was inferred from the folder they came in are marked provisional in the grant evidence for the owner to confirm.

- New Photos section: every shoot as a contact-sheet card (cover, a strip of frames, date, photographer, frame count),
  newest first; undated shoots last.
- Each shoot is a numbered contact sheet. A frame opens a full-screen viewer: arrow keys, swipe on phones, Escape to
  close with focus returned to the frame, and a link for each frame (#n). Neighbouring frames preload.
- Live shoots point at their show; those show pages now carry a strip of the night's photographs.
- Dated shoots appear on the Timeline.
- Photos joins the header keys; on phones the seven keys wrap four and three.
- The accessibility checks cover the Photos pages and the viewer's keyboard behaviour; the header check allows seven
  keys.
- Preview hosting moved to the paid Workers plan, so a deploy is no longer held to 1,000 media writes a day.

## Open preview (21 December 2026)

- The preview no longer asks for a password, at the owner's request. With no password file the deploy binds `OPEN=1` and the Worker serves every page directly. It still sends `X-Robots-Tag: noindex, nofollow` and robots.txt disallows everything, so search engines stay out until launch.
- With the account on Workers Paid, the three demos held back for the daily storage limit were released and deployed straight away instead of by the scheduled run.

## More photos (21 December 2026)

- Six more shoots, found through the band's Google Drive: a May 2026 rooftop press shoot, the 93 Feet East show in London (July 2026), an April 2025 living-room set, phone photos from the Warehouse XI release show, and two Deep Cuts sets from 2024. 316 frames in all, each with a description, a credit and a display grant; live sets link to their show.
- A folder that also held another band's set contributes only Viruette's frames.
- Three shoots get a whole-band stage frame as their cover.
- A UK tour set (July 2026): gig, venue and poster frames from a band member's tour folder, 82 frames.

## Most played (21 December 2026)

- Shows gains a Most played page: every song in a known setlist, ranked by how many shows it was played at, against every show with a setlist in date order. A lit square links to that show; hovering names the venue and date. Covers carry the original artist.

## Launch on viruette.com (21 December 2026)

- With the owner's approval, the site moved to its own domain. The domain's DNS moved to Cloudflare (the registration stays with its registrar); the earlier hosted site's records were replaced by the site's Worker on the bare domain and www. Other existing records were carried across unchanged.
- The Worker takes a PUBLIC_HOST setting: every other address it answers on (www, the test subdomain, the workers.dev preview) redirects permanently to the bare domain, and only the bare domain is open to search engines. robots.txt now allows indexing and points to a sitemap written at deploy time.
- Page and media responses are now cacheable publicly; link previews use the real domain.

## Phones: a bigger bust, and the latest record's tracks on Music (21 December 2026)

- Home on a phone held upright: a smaller logo, tighter links and the seven keys in three columns, so the bust takes the freed room (about twice its former size on a common phone).
- Music: a compact header (cover beside the title on phones), one Play key and a Demos key, then the latest record's whole tracklist, each row a tap to play from there, the playing row lit. Buy, stream and credits links follow as small keys.
- The player on phones: the title has its own full line, and the demo/released pair becomes one small Version key.
- One photo album was taken off the site at the owner's request (kept in the archive, hidden), and a photographer's credit was completed.
- Narrow phones, and phones set to larger text: the keys, the Music header and the player scale their text to the screen width, and the player drops its Previous key, so nothing runs past the edge.
- Breadcrumbs: gone from the main pages (the lit key already says where you are), and on deeper pages they now use the key names (Music, Shows, Demos, Lyrics, Songs, Objects) instead of the old room names.
- Plain http now redirects to https (in the Worker, and with Cloudflare's Always Use HTTPS), and the live domain sends Strict-Transport-Security so browsers stop trying http at all.
- Home on real phones (dense screens, browser bars showing): smaller logo and contact line, keys three to a row, finer scaling steps for the bust, which roughly doubles in size on a common iPhone.
- Keys make a small chiptune pop (made with ElevenLabs sound effects, trimmed and levelled). Each press is pitched a random number of quarter tones from the last, never the same twice running. Play controls stay silent; the music is their answer.
- Records get an Album / Demos switch above their tracks, on the Music page and on every record page. Demos turns the list into the cream index cards of the Cutting Room Floor: each song, how many versions it has, opened in place and playable, with a Play the demos key. The separate Demos key on Music, which only ever played the lead demo of each song, is gone.
- Press: the award nominations are a strip of small rosettes (year, category, song) instead of a full table, so the coverage starts on the first screen of a phone. Year tabs sit four to a row on phones.
- The bust: the hidden sign-up card was sitting invisibly over it on phones, so a tap focused its email box and opened the keyboard. Closed popovers now leave the page entirely.
- The bust changes through five weathers (rain, storm, snow, clear night, dawn). PixelLab repainted the view through the glass for snow, the clear night and dawn, and a forked-lightning view that shows only on strikes in the storm; the bust itself is pasted back pixel for pixel. Each change dissolves in 4-pixel blocks, the bust wobbles, and a short chiptune sting plays for the new weather (ElevenLabs, trimmed and levelled).
- Music opens on a shelf of every record, newest first (cover, title, type and year, the newest tagged New), instead of going straight into the latest album. A cover opens the record; a key on its corner plays it there and then, and the record playing shows its disc spinning out from the sleeve.
- Demos: each unreleased shelf has its own sleeve, drawn by PixelLab from the album its sessions led to (MERIDIAN, Your Lacuna) as a rough demo-tape version; After MERIDIAN is that grid as empty pencil outlines, Before the band a home-recorded cassette. They sit at the same size as the records in the picker and in each shelf heading.
- Record pages open with the cover and its disc beside the title, then Play, the switch (named Album, EP or Single to match the record) and the tracks, with the listening links straight after; credits, notes and press follow. No breadcrumb. Titles scale to the column beside the cover on phones, so they never break inside a word.
- Press: the New England Music Awards nominations (Best New Act and Best Album for Your Lacuna, 2024; Best Indie Act, 2025), from the band's 2026 press kit, sit with the Boston Music Awards ones; each rosette names its awards.
- Demos: By date is now a switch on the page itself (every song once, by its earliest recording, under year headings, each playable) instead of a link to the site-wide timeline. The versions of a song no longer carry archive bookkeeping notes (how each date was found), and the redundant About this song link is gone.
- Listen: the Music key is now Listen, with a play mark, lit, on every page; on the home page it sits on its own under the logo, so the remaining six keys fill two even rows on phones. The Listen page opens with one quiet line of Bandcamp, Spotify, Apple Music and YouTube links, and every song page has Spotify and Apple Music buttons for that song (per-track links found from Apple's catalogue and Spotify's album pages). Apple Music joins the icons under the logo.
- Press and booking now reads booking@viruette.com (forwarded to the band inbox by Cloudflare Email Routing).
- Press: a review of Your Lacuna (High-Pass Filter) and the album's honourable mention in post-trash's 2024 year-end list; the section is headed Nominations and honours.
- Demos on phones: the heading, count and tape art step aside (the lit Demos key already says where you are); Shuffle and By date share one row.
- The bust: each press now changes the face as well as the weather, running through six heads in a shuffled order (the Your Lacuna face, the MERIDIAN face, and four band-member likenesses made in PixelLab from photo shoots) and the bare cut bust. The old view breaks up in blocks while the new face settles in.
- Demos on phones: the sleeves come first; a sleeve brings its songs up in their place, with an "All records" button and the back gesture to return. Songs no longer link to a page of their own: the small # is gone, the player's title leads to the song in the list, and old song addresses lead there too. When the run moves to a song on another shelf, the list follows it.
- Demos: an era renamed at the owner's request.
- Watch: a TV button in the player opens the song's picture full screen (back gesture or × closes it). Every recording was read once (tools/analyse_songs.py: tempo, beats, sections, loudness, attacks) and is given two of eight looks (tools/viz_index.py), one for verses and one for choruses, tearing across like tape when the chorus comes in: a vector phosphor tube, teletext, a demoscene plasma, a screensaver, a VHS tape, a camcorder viewfinder, a photocopied two-ink zine, 16mm film. They use the sleeve's colours and photographs of the band from around then, move with the beat and the loudness, and go through a CRT pass. Built in site/src/lib/viz; the engine loads only when someone presses Watch. Nothing flashes faster than the bar line.
- Home: Demos before Shows.

## 22 December 2026: usability audit fixes, daily news check
- Covers load a 480px copy on phones (srcset); the record page's cover is fetched first. Favicon and home-screen icon from the bust.
- No text under 12px on phones; darker cover credit for contrast; taller record titles on Listen.
- Press: a press kit at the top (booking address, three songs to play, the newest live film, logo and cover downloads; press photos appear once the band clears any).
- Home: a labelled Mailing list key with a reason to join, a Merch key (the Bandcamp merch page), and TBA on Shows when nothing is booked. Shows offers the sign-up when nothing is announced.
- Record pages: Vinyl on Bandcamp, Spotify and Apple Music sit under Play and Watch.
- Most played: screen-reader roles fixed; on phones the song name is the tap target.
- /directory removed. The sitemap leaves out redirects and empty pages. Song, recording and record pages have distinct titles.
- Search data: MusicGroup on the home page, MusicEvent on each dated show.
- Devices set to reduce motion get no page transitions, no falling rain or lightning.
- Daily news check: the Worker reads the band's Songkick calendar and Apple Music catalogue once a day (cron) and serves /live.json. Shows, Home and Listen show any date or record the archive lacks, linked to where it was listed.

## 22 December 2026: press kit removed
- The owner asked for the press kit to come off the Press page; Press is back to nominations and coverage.
- Press opens with the booking address, then the nominations and honours.
- Call Me Annabel and VIRUETTE play on the site (listening copies of the masters the owner put in Dropbox), with Watch.
- Press opens with the band bio, as the owner wrote it; the home page gives it to search engines.

## 22 December 2026: search and AI visibility
- Home: a plain line under the name, "Indie art rock from Boston, MA"; title and descriptions say what and where the band is.
- Search data: the band (founded December 2021 in Boston, members, genre, albums) on the home page; each record page describes its record and tracks.
- /llms.txt: a plain summary of the band for AI tools, written from the archive at build time.
- IndexNow: after each deploy, changed pages are sent to Bing and the other IndexNow engines (key file in site/static).
- Deploys keep every build's scripts and styles in storage, so a page loaded mid-rollout never misses its files.
- Photos: no written descriptions anywhere (the owner asked twice). Each photo is labelled by album and number, covers by record, video stills by video.
- Demos on a phone: "All demos" stays pinned at the top while scrolling a record's demos, and the Demos key always returns to the list of records.
- Search data and llms.txt: the band's Wikidata (Q142884643) and MusicBrainz entries.

## 24 December 2026: advert view of song pages (LOCAL, not published)
- Song pages: an advert view (ref=ad or utm_medium=paid_social in the address) gathers six ways on under the title: the song on Spotify, the band on Instagram, the video, Apple Music, Bandcamp and the mailing list. Every other visit is unchanged, pixel for pixel. No new wording.
- Meta pixel for song pages (lib/pixel.ts): written and tested against a stand-in, switched off (META_PIXEL=1 at build turns it on) and held behind a consent state that nothing can yet grant. Nothing was sent to Meta.
- tools/ad_view_test.cjs: the local checks. Song pages now declare their canonical address.
- Later the same day, at the owner's direction (still LOCAL, not published): in the advert view the sleeve gives way to the pixel mannequin (15 KB, in place of a 116 KB picture), and the on-site recordings list and the whole footer are left out, so the only ways off the page are the six choices, the sign-up form and the Home key.
- Every page: the sign-up form's email field is now at least 16px, so iPhones no longer zoom the page when it is tapped. This is the one change to ordinary pages.
- Tile names are sized to the tile, so no name breaks mid-word.
- A consent strip is built but holds no wording: its words are given when the site is built (CONSENT_ASK, CONSENT_YES, CONSENT_NO, CONSENT_AGAIN, alongside META_PIXEL=1). Without them there is no strip, nobody can agree, and nothing is sent. The wording awaits the owner's approval.
- The key beside the wordmark in the advert view reads "Full site" (the owner's wording), since a visitor from an advert does not know what "Home" is home to.

## 25 December 2026: advert view published; who is asked about tracking
- Published to viruette.com at the owner's word, with tracking still OFF (the build switch META_PIXEL is unset, so there is no Meta script, request, cookie or strip for anyone).
- The owner's rule for when tracking is switched on: visitors in the UK and the EU are asked first (the strip along the bottom); nobody else is asked. The Worker reads the country Cloudflare gives for each request and marks the page for visitors known to be elsewhere; with no mark the page asks, so an unknown country ends in asking. The country is kept nowhere.
- Still needed before tracking can be switched on: the owner's approval of the strip's wording (given at build time, held nowhere in the code), and the owner's word to switch it on.

## 25 December 2026: landing view reworked to one screen; Google Analytics built, switched off (local, not published)
- Landing view: nothing shows below the mailing-list sign-up, and the page is exactly one screen tall on phones (no scrolling). The page is a column in which only the mannequin stretches; on screens under 640px tall the mannequin steps aside.
- The lettering at the top is centred and larger, and is the one link to the rest of the site, with "Full site" under it. The separate Full site key is gone.
- Under the song's title the page says whose song it is ("Song by" and the band's name, the same words the full song page uses). Not shown for a song first recorded by another act.
- Spacing groups the page: identity, song, ways to listen, sign-up. Tile contents are centred.
- New: `ref=landing` shows the landing view for links that are not adverts (a bio link, a story).
- New: Google Analytics 4 (`site/src/lib/analytics.ts`). Off unless the site is built with `GA_MEASUREMENT_ID`. Sends nothing before analytics consent, which is separate from marketing consent (`site/src/lib/consent.ts`); the consent strip can let a visitor choose one without the other. Only viruette.com reaches Google; local builds use a stand-in. Events: page views, the five landing links, mailing-list form submission (an attempt: Substack's answer cannot be seen), plays of songs and demos, lyrics, videos, merch. No form content is sent. Advertising features are off.
- New: `tools/tracked_link.cjs` makes labelled links; `docs/TRACKED_LINKS.md` lists them for every song; `docs/ANALYTICS.md` is the reference.
- The pixel's campaign pattern now accepts song names of more than two words.
- Checks: `tools/ad_view_test.cjs` covers the new layout and analytics with stand-ins for Google, Meta and Substack.

## 25 December 2026: reworked landing view published; Metricool website tracker built, switched off (local)
- Published to viruette.com with all tracking off: the one-screen landing view, the lettering as the link to the full site, the "Song by" line, and `ref=landing`. Checked live at four phone sizes: no scrolling, correct Spotify tracks, no tracker, no cookie.
- New, local only: Metricool's website tracker (`site/src/lib/metricool.ts`). Off unless the site is built with `METRICOOL=1`. Metricool's own script and call, under analytics consent (the same answer as Google Analytics), one count per page, fetched after the page has loaded. The address it is given keeps campaign labels and drops click identifiers. Only viruette.com reaches Metricool; local builds use a stand-in.

## 25 December 2026: Metricool website tracker switched on
- The owner approved it. `tools/deploy_live.sh` now builds with `METRICOOL=1`. The Meta pixel and Google Analytics stay off.
- No consent wording is approved yet, so there is no strip: visitors outside the UK and EU are counted, visitors in the UK and EU are not.
- With analytics able to run on every page, the consent strip (when it exists) can appear on every page. The home page now ends where the strip begins, and the link that reopens the question is left off the home page.

## 25 December 2026: Google Analytics, the Meta pixel and the consent strip configured (local, not published)
- The owner supplied the measurement id `G-PTZZ8PFWSG` and approved the consent strip's words.
- New `tools/live_env.sh` holds the public site's tracker switches and the strip's words; `tools/deploy_live.sh` reads it, and local test builds read the same file.
- New `tools/ga_stream_check.sh` reads the Google Analytics stream's settings as Google serves them. The publish stops while "Page changes based on browser history events" is on, because that setting would count pages twice.
- New `tools/tracking_sweep.cjs` checks all three trackers on every landing page and on the ordinary pages.
- Home page: the "TBA" tag on the Shows key is gone. The key carries a tag only when a next show has a date.

## 25 December 2026: Google Analytics, the Meta pixel and the consent strip published; two faults found live and one fixed
- Published with the owner's approval after Google's stream showed the history setting off.
- Found on the live site: Google's tag sent a page view of its own on arrival, beside the site's, with the raw address. The tag configures itself when it meets `js` and ignores a later `config`. Fixed by queueing consent and a `set` (own page view off, cleaned address) ahead of `js`, and republished.
- Found by the same check: Google's tag swallows a parameter named `campaign_id`. The campaign label is now sent as `ad_campaign`.
- Found on the live site, not fixable from the site: Meta refuses the pixel on viruette.com because of the pixel's traffic permission settings. No pixel event is sent until the domain is allowed in Events Manager.
- New `tools/real_tag_check.cjs` runs a build, or the published site, against Google's and Meta's real scripts with every event request answered locally. The stand-in checks could not have caught either fault.

## 25 December 2026: Meta accepts the pixel
- The owner allowed viruette.com in the pixel's traffic permissions. On the published site Meta's real script now sends one `PageView` per song page and one `SpotifyClick` per tap, with the song, track and advert labels and no visitor details.
- `tools/real_tag_check.cjs` now checks Meta's events too, and runs as an iPhone: Meta's script sends nothing to a browser that calls itself headless.

## 25 December 2026: home page title, description and accolades for search
- With the owner's approval the home page title is now "Viruette / Boston indie rock band" and its description names the 2025 Boston Music Awards nomination.
- The nominations and honours shown on Press are now also in the band's search data on the home page (schema.org `award`).

## 25 December 2026: bio reworded for search
- The owner asked for the bio to be reworded for search. It now opens "Viruette is a Boston indie rock band", names both albums with their years and the 2025 Boston Music Awards nomination, and keeps the owner's closing line. It shows on Press, in the home page's search data and in llms.txt.

## 25 December 2026: clip tool
- `tools/clip.cjs` films a released song's Watch picture as a vertical 1080 by 1920 clip with its audio, opening two bars before the loudest chorus, frame by frame against a stopped clock. `--canvas` makes a silent loop of at most 8 seconds with no lettering. The clips are for the band to post; nothing on the site changed.

## 26 December 2026: reel tool, second pass
- `tools/clip.cjs`: logo at 17.5% from the top, title a third larger with its lower edge 40% from the bottom and long titles on two lines; `--v` picks which version of a world is filmed, `--pickup` starts the sound ahead of the bar line while the opening scene holds, `--gain` is a plain level change, `--fade` sets the sound fades (now 0.03 s in, 0.12 s out), `--hold` keeps a clip from opening on a black or stray frame, `--noblack` takes out the black frames some worlds cut through, `--layout 1` gives the old lettering. Clip lengths are whole bars so loops stay in tempo.
- `tools/shotmap.cjs` (new): lists which scene a song shows at each moment, for one or many versions, to choose what a clip opens on.
- No change to the site or its data. Three songs have beat data that stops before the recording ends (the second, eighth and eleventh tracks of the second album); for filming, a temporary copy outside the repository carried it to the end. Fixing the site data is a separate, unapproved change.
