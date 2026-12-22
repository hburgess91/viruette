#!/usr/bin/env python3
"""The bedroom four-track (demo recordings): turn the generated art into what site/static/art/worlds/tape/ serves.

  python3 tools/worlds/tape_prep.py

- room: the bedroom with the window's sky cut out (the world paints the night, and its hours, behind the glass) and
  the made-up words on the posters painted out; the fairy-light bulbs found and printed for worlds/tape.ts.
- window: the close view out of the window, sky cut out the same way.
- swing: pieces of the wall (posters, polaroids) cut out so they can swing on the kicks.
- deck, fourtrack, desk: the machines, and the desk they stand on.
- sprites: chosen variants packed side by side (cassettes, cats, lava lamp frames, props).
"""
import os, sys, json
from collections import Counter
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RAW = os.path.join(ROOT, 'art/raw/worlds/tape'); OUT = os.path.join(ROOT, 'site/static/art/worlds/tape')
PAL = json.load(open(os.path.join(ROOT, 'art/worlds/palettes.json')))['tape']
P = np.array([[int(c[i:i + 2], 16) for i in (1, 3, 5)] for c in PAL])


def raw(name, i=0):
    p = os.path.join(RAW, f'{name}.png' if i == 0 else f'{name}.{i}.png')
    return np.array(Image.open(p).convert('RGBA')) if os.path.exists(p) else None


def save(a, name): Image.fromarray(a.astype('uint8'), 'RGBA').save(os.path.join(OUT, name), optimize=True)


def snap(a):
    """Every pixel onto the palette (the generator is close but not exact)."""
    rgb = a[..., :3].astype(int); d = ((rgb[..., None, :] - P[None, None]) ** 2 * [3, 6, 1]).sum(-1)
    out = a.copy(); out[..., :3] = P[d.argmin(-1)]; out[..., 3] = np.where(a[..., 3] > 127, 255, 0); return out


def col(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)])


def is_(a, h): return (np.abs(a[..., :3].astype(int) - col(h)).sum(-1) == 0)


def strip(frames):
    h = max(f.shape[0] for f in frames); w = sum(f.shape[1] for f in frames)
    out = np.zeros((h, w, 4), 'uint8'); x = 0
    for f in frames: out[h - f.shape[0]:, x:x + f.shape[1]] = f; x += f.shape[1]
    return out


def common(a, box):
    x0, y0, x1, y1 = box; c = Counter(map(tuple, a[y0:y1, x0:x1, :3].reshape(-1, 3))); return np.array(c.most_common(1)[0][0])


os.makedirs(OUT, exist_ok=True)
room = snap(raw('bg_room'))
# the posters' made-up words, painted out with each poster's own ground
for box, cols in [((53, 70, 93, 103), ['#6e8e94', '#a9c2bd', '#4f6670', '#e6e0c8']), ((364, 76, 423, 101), ['#c2382e', '#e86a4a']),
                  ((0, 203, 23, 247), ['#c2382e', '#e86a4a']), ((446, 84, 477, 103), ['#6e8e94', '#a9c2bd', '#e6e0c8', '#4f6670'])]:
    x0, y0, x1, y1 = box; g = common(room, box); sub = room[y0:y1, x0:x1]
    for h in cols: sub[is_(sub, h)] = [*g, 255]
# the swinging pieces of wall, cut before the sky goes
SWING = [(131, 94, 179, 153), (119, 157, 136, 176), (144, 157, 159, 176), (166, 161, 183, 179), (33, 186, 70, 253), (57, 188, 74, 206),
         (57, 211, 74, 229), (387, 161, 421, 206), (361, 164, 381, 183), (361, 192, 381, 213), (361, 211, 379, 231), (386, 212, 405, 231),
         (406, 212, 425, 231), (449, 178, 479, 238)]
sw = [room[y0:y1, x0:x1].copy() for x0, y0, x1, y1 in SWING]
save(strip([np.pad(s, ((0, 0), (0, 0), (0, 0))) for s in sw]), 'swing.png')
print('SWING', [(x0, y0, x1 - x0, y1 - y0) for x0, y0, x1, y1 in SWING])
# the sky through the window
sky = np.zeros(room.shape[:2], bool); sky[84:212, 208:326] = True; sky &= is_(room, '#3a6ea8')
room[sky, 3] = 0
# fairy-light bulbs: small bright blobs with a white-hot core, around the window
hot = (is_(room, '#fbf5e1') | is_(room, '#f0b23c') | is_(room, '#e86a4a')); hot[:, :165] = False; hot[:, 355:] = False; hot[:50] = False; hot[235:] = False
lab, n = ndimage.label(hot); bulbs = []
for i, sl in enumerate(ndimage.find_objects(lab)):
    m = lab[sl] == i + 1
    if m.sum() <= 40 and sl[1].stop - sl[1].start <= 8 and sl[0].stop - sl[0].start <= 8 and (is_(room, '#fbf5e1')[sl] & m).any():
        cy, cx = ndimage.center_of_mass(m); bulbs.append((round(sl[1].start + cx), round(sl[0].start + cy)))
print('BULBS', json.dumps(sorted(bulbs)))
save(room, 'room.png')

win = raw('bg_window')
if win is not None:
    win = snap(win)
    # the sky: in each column of the panes, everything above the first solid run of five non-sky pixels (trees, roofs,
    # the lamp); the sky's dither, the stars and the thin wires go with it; the bulbs hanging over the glass stay
    BLUE = {'#3a6ea8', '#7aa6d6', '#4f6670', '#39414a', '#fbf5e1'}
    DARK = {'#0a0a0c', '#17181d', '#262a31'}
    BULB = {'#f0b23c', '#e86a4a', '#c2382e', '#fbf5e1', '#e6e0c8'}
    hexes = np.vectorize(lambda r, g, b: '#%02x%02x%02x' % (r, g, b))(win[..., 0], win[..., 1], win[..., 2])
    solid = lambda y, x: hexes[y, x] not in BLUE and (y >= 140 or hexes[y, x] not in DARK) and not (y < 80 and hexes[y, x] in BULB)
    cut = np.zeros(win.shape[:2], bool)
    for x0, x1 in ((66, 247), (266, 446)):
        for x in range(x0, x1):
            y = 59
            while y < 425 and not all(solid(y + k, x) for k in range(5)): y += 1
            cut[59:y, x] = True
            for yy in range(59, 80):
                if hexes[yy, x] in BULB: cut[yy, x] = False
    # thin vertical streaks of the sky's dither left standing between cut columns go too
    for _ in range(3):
        keep = ~cut; keep[:59] = False; keep[425:] = False
        l1 = np.roll(cut, 1, 1); r1 = np.roll(cut, -1, 1); l2 = np.roll(cut, 2, 1); r2 = np.roll(cut, -2, 1)
        cut |= keep & ((l1 & r1) | (l1 & r2) | (l2 & r1)) & ~np.isin(hexes, list(BULB))
    win[cut, 3] = 0; save(win, 'window.png')
deck = raw('deck')
save(snap(deck), 'deck.png')
desk = raw('bg_desk')
if desk is not None:
    desk = snap(desk); save(desk, 'desk.png')
    # the things on the desk that hop on the kicks: cassettes, the mug, the polaroids
    DSW = [(275, 148, 373, 196), (381, 153, 485, 211), (76, 243, 194, 311), (318, 305, 433, 361), (486, 146, 585, 213), (541, 273, 648, 347),
           (452, 84, 502, 138), (472, 28, 520, 87), (517, 66, 567, 127), (28, 175, 98, 248)]
    save(strip([desk[y0:y1, x0:x1] for x0, y0, x1, y1 in DSW]), 'dswing.png')
    print('DSWING', [(x0, y0, x1 - x0, y1 - y0) for x0, y0, x1, y1 in DSW])
four = raw('fourtrack')
if four is not None: save(snap(four), 'fourtrack.png')
save(strip([snap(raw('cassette', i)) for i in range(9)]), 'cassettes.png')


def pick(name, idx, size=None):
    fr = [snap(raw(name, i)) for i in idx if raw(name, i) is not None]
    return strip(fr) if fr else None


for name, idx, out in [('cat_sleep', [0, 10, 5], 'cat_sleep.png'), ('cat_sit', [7, 11, 1], 'cat_sit.png'), ('prop_lava', [0, 1, 11, 14, 17, 25, 35, 8], 'lava.png'),
                       ('prop_globe', [0, 7, 19], 'globe.png'), ('prop_toy', [1, 10, 22], 'toy.png'), ('prop_walkman', [0, 14, 16, 33], 'walkman.png'),
                       ('prop_plant', [1, 25, 41], 'plant.png'), ('prop_tv', [2, 7, 16], 'tv.png'), ('moth', [0, 4], 'moth.png')]:
    s = pick(name, idx)
    if s is not None: save(s, out)

# ---- the places round the bedroom and out in the night (the rework): whole pictures, held to the palette, saved indexed
def save_indexed(a, name):
    im = Image.fromarray(snap(a)[..., :3].astype('uint8'), 'RGB')
    pal = Image.new('P', (1, 1)); pal.putpalette([v for c in P for v in c] + [0] * (768 - 3 * len(P)))
    im.quantize(palette=pal, dither=Image.Dither.NONE).save(os.path.join(OUT, name), optimize=True)


# a cream frame the generator drew round some pictures: (top, bottom, left, right) pixels to cut
TRIM = {'tp_cat': (4, 5, 9, 9)}
for name in ('tp_drawer', 'tp_cat', 'tp_chair', 'tp_kitchen', 'tp_street', 'tp_carradio', 'tp_bus', 'tp_laundrette'):
    a = raw(name)
    if a is None: continue
    t, b, l, r = TRIM.get(name, (0, 0, 0, 0)); a = a[t:a.shape[0] - b, l:a.shape[1] - r]
    save_indexed(a, name[3:] + '.png'); print(name, a.shape[1], 'x', a.shape[0])
tot = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT)); print('total KB', tot // 1024)
