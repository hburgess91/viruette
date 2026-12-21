# Viruette site

The official website for Viruette, in progress. This folder is a self-contained project.

**It is parked here, not part of Krelworld.** It lives on a working branch of the Krelworld repository only because that
is where the art tooling has access. It must never be merged into `main`, it shares no files, build, hosting or domain
with Krelworld or with any other project, and it is meant to be lifted out into its own private repository with its own
hosting project before anything is released. Nothing outside this folder has been changed.

## Where things stand

Milestone B: a private editor, a publication boundary and one complete public journey, built on development fixtures.
Nothing here is released and nothing is deployed. See `docs/milestone-b.md` (and `docs/milestone-a.md` for the audit,
palette and first scene study).

The demo archive is a room of the site, The Cutting Room Floor. How it is fed, approved and hosted is in
`docs/cutting-room.md`.

    archive/    private editor and record store. Its data folder is ignored by git.
    snapshot/   the publisher's output, the only thing the public site reads (ignored by git)
    site/       the public site

## Look at the study

    cd studies/reception && python3 -m http.server 8080

Then open http://localhost:8080. It is plain HTML, CSS and one small script, with no build step. The sound is a
synthetic test tone labelled as a development fixture; no recording by the band is in this repository.

Screenshots of every review state:

    node tools/study_shots.cjs out/        # needs Playwright

## Layout

    art/palette.json        the 28 colours everything is drawn in
    art/manifests/          one JSON entry per generated image, with prompt and seed
    art/raw/                generator output, untouched, each with a sidecar recording how it was made
    art/work/               masks and crops used between steps
    art/final/type/         the three bitmap typefaces
    tools/pixellab.py       runs a manifest
    tools/build_study.py    turns raw plates into palette-locked layers for the page
    tools/build_chrome.py   cuts the page fittings (signboard, plates, keys, drawers, wallpaper)
    tools/build_textures.py aged index card and rubber stamp
    tools/study_shots.cjs   review screenshots
    tools/floor_shots.cjs   walks the cutting room in a browser and checks the listening promises
    tools/frame_preview.cjs packs a build for a private sandboxed viewer
    studies/reception/      the scene study
    docs/                   milestone notes, review screenshots, change log

## Standing rules

- No recordings, lyrics, private titles, private links or credentials in this repository. It is public.
- Every statement about the band is sourced or supplied by the band and approved before release.
- Test material is synthetic and labelled DEVELOPMENT FIXTURE. A production build must fail if any fixture is present.
- No DNS change, public upload, purchase or release without the owner's specific approval.
