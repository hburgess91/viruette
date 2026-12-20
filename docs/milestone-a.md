# Milestone A: audit, direction and one scene study

For review. Nothing is released, deployed or bound to a domain. Approval of this page is the gate before any larger
batch of art is generated.

## 1. Separation

| | Proofs of Concept | Krelworld | This project |
|---|---|---|---|
| Repository | its own | this repository, `main` | `viruette-site/` on a working branch here, to move to its own private repository |
| Changed by this work | no (read only) | no | yes |
| Build | its own | none | none yet; SvelteKit static build planned |
| Hosting | its own | its own | none yet; a new, separate hosting project and media bucket |
| Domain | its own | its own | none yet; a new custom domain |
| Shared files, secrets, media | none | none | none |

Proofs of Concept was read to learn from and was not copied from. No recording, title, manifest, history, link or
credential from it is in this project. Its animations are not reused.

What it taught, at the level of approach:

- Keep: one sound source for the whole site with a guard against stale loads; lock-screen controls; no audio graph on
  iOS; art made from a fixed palette by a manifest with recorded seeds; viewer settings for less motion.
- Change here: never disable zoom; never make a gesture the only way to do something; nothing that needs a GPU before
  the first sound; nothing private depends on a key that ships to the browser.
- Leave alone: the project itself, its branch layout, its deployment and its address.

## 2. Direction

A council building at night that happens to hold one band's work. The first screen is a place and a way to play a song,
in that order of size: a painted room, then one yellow key. The joke is carried by the room and the signage. The copy
stays plain: titles, dates and labels. No commentary on the songs.

The page is a small adventure-game screen. Objects in the room are real links and buttons with labels that are always
visible, a sentence line names what the pointer is on, and everything in the room is also an ordinary control beneath
it, so nobody has to play to get anywhere.

**Name.** "The Viruette Institute" is retired as too close to an existing artist's project. The first screen does not
need an institution name at all: the fascia reads VIRUETTE / BOSTON INDIE ROCK and the building is implied by its signs.
Where a name is wanted (about page, stamps, letterheads), candidates in order of preference:

1. Viruette Public Record Office
2. Viruette and District Sound Archive
3. Viruette Civic Centre
4. Viruette Cultural Services

## 3. Palette

Twenty-eight colours in six ramps (`art/palette.json`). Every plate is generated against it and then locked to it, so
plates from different days sit together.

| Ramp | Use | Colours |
|---|---|---|
| Petrol | night, glass, fascia, plates | `#0E1B1D` `#152E30` `#192F30` `#24474A` `#3A6466` `#789998` `#A9BFB9` |
| Lino | floors, institutional paint | `#3D4330` `#5A6044` `#777C58` `#9BA07A` `#BFC29E` |
| Wood | veneer, counters, frames | `#2E1A14` `#4E2C20` `#6B3E2A` `#855237` `#A66F47` `#C6935F` |
| Paper | cards, labels, faces | `#D9C79A` `#F4E9C5` `#FBF7EC` |
| Lamp | the one warm accent; Play | `#B98A3E` `#F1C967` `#FBE7A4` |
| Stamp | references, warnings | `#6E2A22` `#A63D2D` `#C96449` |
| Tube | fluorescent light | `#DDE6D2` |

Lamp yellow means "this plays sound" and is used for nothing else.

## 4. Type

Three 12-pixel bitmap faces drawn for the site (`art/final/type/`), about 2 KB each:

- **Viruette Sign**: wide caps for signs, plates, keys and titles.
- **Viruette Text**: the sentence line and short running text.
- **Viruette Typed**: a slab typewriter face for references, dates and stamps.

All lettering sits on a "type pixel" that is a whole number of device pixels, so nothing is smoothed. It is real text:
selectable, searchable and read aloud. Long reading (lyrics, press, biographies) will use a humanist sans at normal
sizes instead; pixel type is for the room and its fittings. The faces need a hand-cleaning pass (the typed Q sits low,
and `&`, dashes and curly quotes are missing).

## 5. The study

`studies/reception/`. Two compositions of the same room:

- Phone: the enquiry hatch, 216 x 288, cropped around the clerk and the tape machine.
- Wide: the whole hall, 480 x 270, at 3 device pixels per art pixel on a 1440 screen and 4 on a 1920 one.

Layers: a still plate; the clerk's head (3 frames, he looks up when the bell is rung); tape reels (4 frames, only while
sound plays); rain on the glass (6 frames, drawn by script one shade lighter than the glass); a clock showing the
visitor's own time.

Weight before any interaction: about 60 KB on a phone and 65 KB wide, including type. Script: under 8 KB, and the page
reads and navigates with it switched off.

Checked in `docs/review/`:

| State | File |
|---|---|
| 390 px phone | `phone-390.png`, `phone-390-full.png` |
| 320 px phone | `phone-320.png` |
| 1440 px | `desktop-1440.png` |
| 1920 px | `desktop-1920.png` |
| Playing, bell rung | `phone-390-playing.png`, `desktop-1440-playing.png` |
| Menu | `phone-390-menu.png` |
| Reduced motion | `phone-390-reduced-motion.png` |
| No script | `phone-390-no-script.png` |

Keyboard: a skip link goes to the Play key; every object in the room is a focusable link or button in reading order;
focus is a lamp-yellow outline; the menu is a native dialog that closes on Escape. One control pauses rain, reels and
the second hand, and the same happens by itself for anyone who has asked their device for less motion. Nothing flashes
and nothing plays until asked.

Everything on the page is either public and dated (two release titles with their dates and store links), a label, or a
fixture. "Exhibit 01" is a proposal and is stamped as one. The sound is a synthetic test tone.

## 6. Content model

```mermaid
flowchart LR
  Work --> LyricVersion[Lyric version]
  Work --> Recording
  Recording --> Segment
  Recording --> Session
  Recording --> Track
  Release --> Edition --> Track
  Person --> Credit
  Credit --> Recording
  Credit --> Release
  Show --> Venue
  Show --> Bill
  Show --> SetItem[Set item] --> Work
  Press --> Claim
  Claim --> Source
  Shoot --> Photo
  Film
  Object
  Product
  Exhibit --> Trail
  Exhibit --> CuePair[Cue pair] --> Segment
  Notice
  Grant -. permits one use of .-> Recording
  Grant -.-> LyricVersion
  Grant -.-> Photo
  Relation -. typed link between any two records .- Work
```

Every record carries a state (draft, review, cleared, scheduled, public, hidden, withdrawn). Nothing leaves the private
editor unless it is public and every recording, lyric and picture on it has a grant for that exact use. The default is
no. The public site is built as static files from only what passes.

## 7. Budget

Art generation so far: about $1.90 of credit and 4 plan generations, for 6 plate candidates, 4 character inpaints,
4 animations and 6 typefaces. A finished plate costs about $0.15 a candidate.

| Batch | Contents | Estimate |
|---|---|---|
| A (done) | Reception, clerk, type | $2 |
| B | Basement and Records rooms in both shapes, compare-two-recordings fittings, type clean-up | $5 to $7 |
| C | Remaining departments (about eight rooms in both shapes), object and icon sheets | $10 to $14 |
| D | Seasonal and state variants, corrections | $3 to $5 |

About $11 of credit remains, which covers Batch B and the start of C.

Running costs when live are expected to be a domain registration and little else at this size: static hosting and a
small media bucket fit inside free allowances. These are estimates to confirm against current prices before anything
is bought.

## 8. Questions for review

1. Is this the room, the clerk and the lettering?
2. Which name, if any, for the institution?
3. Is "Two accounts of Friday night" the right first exhibit?
4. Photocopier as "Copy link": keep or drop?
5. The stairs read as going up. Redraw as a way down for the Basement?
