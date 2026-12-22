#!/usr/bin/env python3
"""WARP world: turn the generated art into what site/static/art/worlds/warp/ serves.

  python3 tools/worlds/warp_prep.py

- spin.png / crack.png: the tooth turning on its roots, and cracking (animate-with-text strips, grey keyed out).
- teeth.png: the four still teeth; shards.png: broken enamel (and a few small whole teeth) for the drop.
- kid.png / skater.png: sixteen poses each, shown one a beat like stop-motion.
- jaw_top.png / jaw_low.png: the dental x-ray split at the bite, so the jaw can bite on the kick.
- tvs.png: the wall of televisions with every screen cut out; screen rectangles are printed for worlds/warp.ts.
- pliers.png: dental forceps.
"""
import os
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RAW = os.path.join(ROOT, 'art/raw/worlds/warp'); OUT = os.path.join(ROOT, 'site/static/art/worlds/warp')
os.makedirs(OUT, exist_ok=True)


def raw(name, i=0): return os.path.join(RAW, f'{name}.png' if i == 0 else f'{name}.{i}.png')
def save(a, name): Image.fromarray(np.clip(a, 0, 255).astype('uint8'), 'RGBA').save(os.path.join(OUT, name), optimize=True)


def key(im):
    """Animation frames come back on flat grey: whatever grey touches the border is background."""
    a = np.array(im).astype(int); al = a[..., 3] > 0
    bgc = np.abs(a[..., :3] - 128).sum(2) <= 3
    lab, n = ndimage.label(bgc & al)
    edge = set(lab[0, :]) | set(lab[-1, :]) | set(lab[:, 0]) | set(lab[:, -1])
    a[np.isin(lab, list(edge - {0})), 3] = 0
    a[..., 3] = np.where(a[..., 3] > 127, 255, 0)
    return Image.fromarray(a.astype('uint8'), 'RGBA')


def strip(files, name):
    ims = [key(Image.open(f).convert('RGBA')) for f in files]; w, h = ims[0].size
    s = Image.new('RGBA', (w * len(ims), h))
    for i, im in enumerate(ims): s.paste(im, (i * w, 0))
    s.save(os.path.join(OUT, name), optimize=True); print(name, len(ims), 'frames', w, 'x', h)


strip([raw('anim_spin', i) for i in range(9)], 'spin.png')
strip([raw('anim_crack', i) for i in range(5)], 'crack.png')
strip([raw('tooth', i) for i in range(4)], 'teeth.png')
SHARDS = [0, 1, 5, 7, 16, 17, 20, 21, 22, 26, 27, 28, 32, 34, 35, 36, 40, 48, 49, 51, 55, 56, 57, 63, 19, 25, 50]
strip([raw('shard', i) for i in SHARDS], 'shards.png')
strip([raw('kid', i) for i in range(16)], 'kid.png')
strip([raw('skater', i) for i in range(16)], 'skater.png')
strip([raw('pliers', i) for i in range(4)], 'pliers.png')

# the x-ray, cropped, split at the bite
x = np.array(Image.open(raw('xray')).convert('RGBA')).astype(int)
x0, x1, y0, y1, bite = 227, 461, 120, 262, 197
top = x[y0:bite, x0:x1].copy(); low = x[bite:y1, x0:x1].copy()
save(top, 'jaw_top.png'); save(low, 'jaw_low.png'); print('jaw', x1 - x0, 'x', y1 - y0, 'bite at', bite - y0)

# the television wall: screens cut out
t = np.array(Image.open(raw('tvs')).convert('RGBA')).astype(int)
m = np.abs(t[..., :3] - 156).sum(2) <= 30
lab, n = ndimage.label(m); sz = ndimage.sum(m, lab, range(1, n + 1))
rects = []; cut = np.zeros(m.shape, bool)
for i in np.argsort(sz)[::-1]:
    if sz[i] < 500: break
    comp = ndimage.binary_fill_holes(lab == i + 1)
    ys, xs = np.nonzero(comp); r = [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1]
    # a screen split in two by a reflection is one screen
    hit = next((q for q in rects if not (r[2] < q[0] or r[0] > q[2] or r[3] < q[1] or r[1] > q[3])), None)
    if hit: hit[:] = [min(hit[0], r[0]), min(hit[1], r[1]), max(hit[2], r[2]), max(hit[3], r[3])]
    else: rects.append(r)
for r in rects:
    sub = m[r[1]:r[3], r[0]:r[2]] | ndimage.binary_dilation(m[r[1]:r[3], r[0]:r[2]], iterations=2)
    # the screen is the rectangle less its rounded corners: everything inside the box that is screen-grey or dark vignette
    box = np.zeros(m.shape, bool); box[r[1]:r[3], r[0]:r[2]] = True
    lum = t[..., :3].mean(2)
    cut |= box & (m | (lum < 150)) & ndimage.binary_dilation(box & m, iterations=3)
t[cut, 3] = 0
save(t, 'tvs.png')
rects.sort(key=lambda r: (r[1] // 40, r[0]))
print('screens', len(rects), rects)
tot = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT)); print('total', tot // 1024, 'KB')
