# Milestone B: the private editor, the publication boundary and one public journey

Nothing here is released or deployed. Everything in this repository is built from DEVELOPMENT FIXTURE records
(invented names, test tones, test cards). The band's own material lives only in `archive/data/`, which is ignored
by git.

## The three parts

    archive/    private editor and record store (Payload CMS, SQLite). Never deployed publicly.
    snapshot/   what the publisher writes: one JSON file and the approved media, nothing else (ignored by git)
    site/       the public site (SvelteKit, static). It reads only the snapshot.

The public site has no access to the editor, its database or its drafts. The only thing that crosses is the snapshot.

## Private editor

    cd archive && cp .env.example .env        # set PAYLOAD_SECRET
    npm install && npm run migrate
    ARCHIVE_USER_EMAIL=you@example.com ARCHIVE_USER_PASSWORD=... npm run user
    npm run seed                              # development fixtures
    npm run dev                               # editor at http://localhost:3000/admin

About forty record kinds: songs, recordings, releases and tracks, lyric versions, credits and roles, people, sessions,
shows and set lists, photographs, objects, press, notes, sources and grants. Every record has a permanent id, a state
(draft, review, cleared, scheduled, public, hidden, withdrawn), sources and private fields that are never published.

Sheets in, sheets out:

    npm run import -- --template credits                         # column headings for a kind
    npm run import -- --dry-run --label "..." credits=file.csv   # report only
    npm run import -- --apply   --label "..." credits=file.csv   # one undoable batch
    npm run import -- --rollback <batch id>
    npm run pictures -- data/intake/<folder>/pictures.json       # masters, clean display copies, permissions, artwork

Backup and restore:

    npm run backup -- /path/to/backups
    npm run backup -- --restore /path/to/backups/<backup> /path/to/empty-folder   # verifies every checksum and count

## Publication boundary

    npm run publish:preview    # fixtures and anything already public
    npm run publish:asif       # preview as if records in review were approved. Never for release.
    npm run publish:release    # production: fails if any fixture, test text or canary would be included

The publisher keeps a record only if its state and dates allow it, every required link resolves, and a grant allows
that use (display, stream, lyrics, press, download, compare: all denied until allowed; the latest refusal or
withdrawal wins). It copies only an explicit list of public fields. Files go out only as approved, metadata-stripped
copies under names made from their checksums, with a 480 px copy of each picture for cards. It then scans its own
output for private text before swapping it into place, and writes a receipt. `npm test` (21 tests) covers each rule.

## Public site

    cd site && npm install
    npm run build && node ../tools/serve_build.cjs build 4173
    npm run build:release       # refuses a preview snapshot

One journey is complete: front desk, Records, a release, a recording (playing, with words, notes, credits and a
moment link), a related object, the song, the Lyrics room, shows, the Basement, the directory and the press kit.
Sound keeps playing from page to page.

Review screenshots, phone and desktop, from the fixture-only build: `docs/review/milestone-b/`.

## Look

- The clerk is gone. In his place stands the jewellery bust from the cover of the band's first single, drawn into both
  scenes; ringing the bell makes it turn to face you.
- The page frame is drawn, not styled: a painted signboard, engraved plates, a bakelite Play key, a luggage tag for
  the next show, oak index drawers, a tape-deck player bar and embossed wallpaper. All PixelLab output cut to the
  palette by `tools/build_chrome.py`; prompts and seeds in `art/manifests/chrome_a.json`, `chrome_b.json`, `bust_b.json`.
- Long text (lyrics, credits, biographies) is typewritten in Special Elite (Apache 2.0) on aged index cards
  (`tools/build_textures.py`), with the archive's rubber stamp on lyric sheets.
- Release artwork is shown wherever a release appears: Records, front desk, release and recording pages, the Lyrics
  room and the player bar.

## Checks

    cd site && npm run check                       # 0 errors, 0 warnings
    node tools/access_checks.cjs                   # no script, target sizes, alt text, keyboard, moment link, reduced motion
    node tools/journey_shots.cjs docs/review/milestone-b
    cd archive && npm test && npm run typecheck

## Not done yet

Other rooms' scenes, people pages, old-address redirects, repeat and shuffle, RSS, cross-browser runs, cleaning the
bitmap faces (the typed Q, missing & and dashes), separate hosting and a private repository. No real audio is filed.
