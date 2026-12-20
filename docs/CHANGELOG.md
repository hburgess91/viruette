# Change log

Every entry is confined to `viruette-site/`. No other file in this repository, no other repository, no hosting
setting, no bucket and no DNS record has been changed.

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
