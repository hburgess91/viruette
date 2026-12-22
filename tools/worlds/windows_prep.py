#!/usr/bin/env python3
"""MERIDIAN world: turn the generated art into what site/static/art/worlds/windows/ serves.

  python3 tools/worlds/windows_prep.py

- facade / street: the picture, a copy with its sky cut out (so dusk and the sun can move behind it), and a mask of
  every pane of window glass (so lit rooms show through the glass while frames and fire escapes stay in front).
- roof: the picture and a copy with the sky cut out.
- sprites: chosen variants packed side by side; silhouettes lifted by windows_sil.py.
Window rectangles are printed for worlds/windows.ts.
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RAW = os.path.join(ROOT, 'art/raw/worlds/windows'); OUT = os.path.join(ROOT, 'site/static/art/worlds/windows')
sys.path.insert(0, os.path.dirname(__file__)); import windows_sil as SIL


def rgba(p): return np.array(Image.open(p).convert('RGBA'))
def save(a, name): Image.fromarray(a.astype('uint8'), 'RGBA').save(os.path.join(OUT, name), optimize=True)


def cut_sky(a, boxes, flat_sides=None, haze=None):
    """Sky is what each column shows from the top down until the first colour the sky never uses.
    flat_sides: (x0, x1, colour) - outside x0..x1 every pixel of that flat colour is sky too."""
    H, W = a.shape[:2]; rows = [set() for _ in range(H)]
    for x0, y0, x1, y1 in boxes:
        for y in range(y0, y1):
            for yy in range(max(0, y - 1), min(H, y + 2)): rows[yy] |= {tuple(c) for c in a[y, x0:x1, :3]}
    sky = np.zeros((H, W), bool)
    for x in range(W):
        for y in range(H):
            if tuple(a[y, x, :3]) in rows[y]: sky[y, x] = True
            else: break
    if flat_sides:
        x0, x1, col = flat_sides
        m = (np.abs(a[..., :3].astype(int) - col).sum(2) == 0); m[:, x0:x1] = False; sky |= m
    if haze:  # (colour, lowest row): that colour, where it touches the sky above that row, is sky too
        col, ymax = haze
        m = (np.abs(a[..., :3].astype(int) - col).sum(2) == 0); m[ymax:] = False
        lab, n = ndimage.label(m | sky)
        sky |= np.isin(lab, np.unique(lab[sky])) & m
    out = a.copy(); out[sky, 3] = 0
    return out, sky


def glass(a, col=(7, 16, 15)):
    m = (np.abs(a[..., :3].astype(int) - col).sum(2) < 4)
    lab, n = ndimage.label(m); rects = []
    for i, sl in enumerate(ndimage.find_objects(lab)):
        h, w = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
        if 8 <= w <= 40 and 8 <= h <= 40 and (lab[sl] == i + 1).mean() > 0.85: rects.append((sl[1].start, sl[0].start, w, h))
    # two panes one above the other make one window
    rects.sort(key=lambda r: (r[0] // 4, r[1])); wins = []
    for r in rects:
        prev = next((wn for wn in wins if abs(wn[0] - r[0]) <= 2 and 0 <= r[1] - (wn[1] + wn[3]) <= 4), None)
        if prev: prev[3] = r[1] + r[3] - prev[1]
        else: wins.append(list(r))
    mask = np.zeros_like(a); mask[m] = (255, 255, 255, 255)
    return mask, sorted(wins, key=lambda w: (w[1], w[0]))


def glass_open(a, cols=((7, 16, 15), (22, 48, 46), (15, 33, 32), (31, 68, 64))):
    """Glass that shares its colours with outlines and fire escapes: keep only window-shaped regions, rails removed."""
    rgb = a[..., :3].astype(int)
    cand = np.zeros(a.shape[:2], bool)
    for c in cols: cand |= (np.abs(rgb - c).sum(2) == 0)
    opened = ndimage.binary_opening(cand, structure=np.ones((3, 3)), iterations=2)
    lab, n = ndimage.label(opened); wins = []; keep = np.zeros_like(opened)
    for i, sl in enumerate(ndimage.find_objects(lab)):
        h, w = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
        if 8 <= w <= 34 and 12 <= h <= 50 and (lab[sl] == i + 1).mean() > 0.6:
            wins.append([sl[1].start, sl[0].start, w, h]); keep[sl] |= lab[sl] == i + 1
    mask = np.zeros_like(a); mask[keep] = (255, 255, 255, 255)
    return mask, sorted(wins, key=lambda w: (w[1], w[0]))


STREET = ([(x, y, 19, 33) for x in (11, 41, 69, 97, 140, 169, 197, 225) for y in (117, 173, 230, 287, 344)]
          + [(x, y, 19, 33) for x in (269, 300, 328, 358, 402) for y in (119, 173, 230, 287, 344)]
          + [(450, y, 19, 30) for y in (135, 188, 237, 288, 340)] + [(483, y, 19, 30) for y in (128, 180, 232, 284, 336)])


def glass_grid(a, rects, cols=((7, 16, 15), (22, 48, 46), (15, 33, 32), (31, 68, 64))):
    """Glass inside hand-placed window rectangles; the thin dark lines in front of it (rails) kept apart to redraw on top."""
    rgb = a[..., :3].astype(int); cand = np.zeros(a.shape[:2], bool)
    for c in cols: cand |= (np.abs(rgb - c).sum(2) == 0)
    inside = np.zeros_like(cand)
    for x, y, w, h in rects: inside[y:y + h, x:x + w] = True
    opened = ndimage.binary_opening(cand, structure=np.ones((3, 3)), iterations=1)
    glass_m = ndimage.binary_closing(cand & inside & opened, iterations=2) & inside
    rails = inside & ~glass_m & ndimage.binary_dilation(glass_m, iterations=2)
    mask = np.zeros_like(a); mask[glass_m] = (255, 255, 255, 255)
    front = np.zeros_like(a); front[rails] = a[rails]
    return mask, front, [list(r) for r in rects]


def strip(files, name, frame=None):
    ims = [Image.open(f).convert('RGBA') for f in files]
    w, h = ims[0].size; s = Image.new('RGBA', (w * len(ims), h))
    for i, im in enumerate(ims): s.paste(im, (i * w, 0))
    s.save(os.path.join(OUT, name), optimize=True); return len(ims)


def raw(n, v=0): return os.path.join(RAW, f'{n}.png' if v == 0 else f'{n}.{v}.png')


def sil_strip(picks, name):
    """picks: [(kind, variant)]; silhouettes on a 40x48 canvas, side by side."""
    got = []
    for kind, v in picks:
        s = SIL.lift(raw(kind, v))
        if s is not None: got.append(s)
    s = Image.new('RGBA', (40 * len(got), 48))
    for i, im in enumerate(got): s.paste(im, (i * 40, 0))
    s.save(os.path.join(OUT, name), optimize=True); return len(got)


def main():
    os.makedirs(OUT, exist_ok=True)
    zones = {}
    SKY = {'facade': [(130, 0, 170, 74), (220, 0, 300, 58), (0, 0, 120, 400)], 'street': [(0, 0, 512, 6)]}
    for name in ('facade', 'street'):
        if not os.path.exists(raw('bg_' + name)): continue
        a = rgba(raw('bg_' + name)); save(a, f'{name}.png')
        fg, sky = cut_sky(a, SKY[name], (130, 382, (134, 185, 160)) if name == 'facade' else None); save(fg, f'{name}_fg.png')
        if name == 'facade': m, wins = glass(a)
        else: m, front, wins = glass_grid(a, STREET); save(front, f'{name}_front.png')
        save(m, f'{name}_glass.png')
        zones[name] = {'windows': wins, 'skyline': [int(np.argmax(~sky[:, x])) for x in range(0, a.shape[1], 8)]}
        print(name, len(wins), 'windows')
    a = rgba(raw('bg_roof')); save(a, 'roof.png'); fg, sky = cut_sky(a, [(0, 0, 400, 262), (80, 262, 330, 290)], haze=((194, 220, 192), 360)); save(fg, 'roof_fg.png')
    zones['roof'] = {'skyline': [int(np.argmax(~sky[:, x])) for x in range(0, a.shape[1], 8)]}
    print('blots', strip([raw('blot', v) for v in range(16)], 'blots.png'))
    print('pigeons', strip([raw('pigeon', v) for v in (0, 1, 2, 4, 6, 7, 9, 13, 14, 16, 19, 21)], 'pigeons.png'))
    print('pigeon_fly', strip([raw('pigeon_fly', v) for v in range(1, 8)], 'pigeon_fly.png'))
    print('close_dancer', strip([raw('close_dancer', v) for v in range(1, 9)], 'close_dancer.png'))
    print('sil_dance', sil_strip([('fig_dancer', v) for v in (0, 1, 2, 3, 4, 6, 7, 8, 10, 13, 14, 15)], 'sil_dance.png'))
    PICK = {'fig_smoker': (0, 2, 3, 8, 10, 11, 12), 'fig_couple': (5, 9, 13, 14), 'fig_cat': (0, 2, 5, 9, 12), 'fig_phones': (6, 14, 15),
            'life_reading': (0, 3, 4, 5, 8, 10, 11, 13, 14), 'life_cooking': (2,), 'life_phone': (0, 1, 2, 5, 6, 7, 9, 10, 12, 13, 14, 15),
            'life_plants': (2, 3, 5, 7, 9, 10, 12, 13, 15), 'life_mirror': (8, 13, 14, 15), 'life_sleeper': (5,), 'life_kiss': (1, 3, 6, 8, 11, 12, 14, 15),
            'life_argue': (3, 4, 7, 9, 10, 13, 14), 'life_party': (0, 2, 9, 10)}
    life = [(k, v) for k, vs in PICK.items() if os.path.exists(raw(k)) for v in vs]
    for n in ('stretch', 'wave', 'laundry', 'dog', 'painter'):  # not yet looked at: every variant that lifts cleanly
        if os.path.exists(raw('life_' + n)): life += [('life_' + n, v) for v in range(16)]
    print('sil_life', sil_strip(life, 'sil_life.png'))
    json.dump(zones, open(os.path.join(OUT, 'zones.json'), 'w'))
    for k, z in zones.items():
        if 'windows' in z: print(k, json.dumps(z['windows']))


if __name__ == '__main__':
    main()
