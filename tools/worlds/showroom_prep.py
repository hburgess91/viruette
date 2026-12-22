#!/usr/bin/env python3
"""SHOWROOM world: turn the generated art into what site/static/art/worlds/showroom/ serves.

  python3 tools/worlds/showroom_prep.py

- front.png: the shop window (bg_window) with its glass and everything behind it cut away, so the world paints its
  own display (curtain, plinths, busts, spotlights) behind the gold frame.
- street.png / tall.png: the shopfront across the road (landscape and portrait), the display pane cut out.
- curtain.png: the velvet backdrop, brought down to the display's scale.
- turn.png, tilt.png, poses.png: the plaster busts (the turning and tilting loops are animate-with-text strips).
- hero.png + heads.png: the home page's own bust (site/static/art/hero), lifted out of its window, and the heads
  that sit on it, lifted the same way (all on one 128 x 240 canvas so they line up).
- hats.png, walk.png, car.png: hat stands for the display, the passer-by with an umbrella, the car.
Rectangles are printed for worlds/showroom.ts.
"""
import glob, os, re
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RAW = os.path.join(ROOT, 'art/raw/worlds/showroom'); OUT = os.path.join(ROOT, 'site/static/art/worlds/showroom')
HERO = os.path.join(ROOT, 'site/static/art/hero')
os.makedirs(OUT, exist_ok=True)


def rgba(p): return np.array(Image.open(p).convert('RGBA')).astype(int)
def save(a, name): Image.fromarray(np.clip(a, 0, 255).astype('uint8'), 'RGBA').save(os.path.join(OUT, name), optimize=True)
def raw(name): return os.path.join(RAW, name)


def key(im):
    """Animation frames come back on flat grey: whatever grey touches the border is background."""
    a = np.array(im).astype(int); al = a[..., 3] > 0
    bgc = np.abs(a[..., :3] - 128).sum(2) <= 3
    lab, n = ndimage.label(bgc & al)
    edge = set(lab[0, :]) | set(lab[-1, :]) | set(lab[:, 0]) | set(lab[:, -1])
    a[np.isin(lab, list(edge - {0})), 3] = 0
    return Image.fromarray(a.astype('uint8'), 'RGBA')


def strip(files, name, w=None, h=None):
    ims = [key(Image.open(f).convert('RGBA')) for f in files]
    w = w or ims[0].width; h = h or ims[0].height
    s = Image.new('RGBA', (w * len(ims), h))
    for i, im in enumerate(ims): s.paste(im, (i * w + (w - im.width) // 2, h - im.height))
    s.save(os.path.join(OUT, name), optimize=True); print(name, len(ims), 'frames', w, 'x', h)


def clean_alpha(a, cut=128):
    a = a.copy(); a[..., 3] = np.where(a[..., 3] >= cut, 255, 0); return a


# --- the shop window, glass cut away ---------------------------------------------------------------------------
GL = (46, 50, 388, 405)  # x0, y0, x1, y1 of the glass in the window picture
a = rgba(raw('bg_window.png'))
x0, y0, x1, y1 = GL
gold = (a[..., 0] > 150) & (a[..., 1] > 110) & (a[..., 2] < 120)
cut = np.zeros(a.shape[:2], bool); cut[y0:y1, x0:x1] = True
# grow the cut out to the inner gold line on every side (the frame is drawn in slight perspective)
for x in range(x0, x1):
    for y in range(y1, y1 + 25):
        if gold[y, x]: break
        cut[y, x] = True
    for y in range(y0 - 1, y0 - 10, -1):
        if gold[y, x]: break
        cut[y, x] = True
for y in range(y0, y1 + 25):
    for x in range(x1, x1 + 12):
        if gold[y, x]: break
        cut[y, x] = cut[y, x - 1]
a[cut, 3] = 0
save(a, 'front.png'); print('front glass', GL)

# --- the street across the road: content only, the display pane cut out ----------------------------------------
a = rgba(raw('bg_street.png')); al = a[..., 3] > 0
ys, xs = np.nonzero(al); cx0, cx1, cy0, cy1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
a = a[cy0:cy1, cx0:cx1]
col = np.array([26, 50, 144]); m = np.abs(a[..., :3] - col).sum(2) == 0
lab, n = ndimage.label(m); sz = ndimage.sum(m, lab, range(1, n + 1)); k = int(np.argmax(sz)) + 1
ys, xs = np.nonzero(lab == k); r = (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)
a[r[1]:r[3], r[0]:r[2], 3] = 0
save(a, 'street.png'); print('street', a.shape[1], 'x', a.shape[0], 'pane', r)

a = rgba(raw('bg_street_tall.png'))
TP = (145, 358, 223, 463)
a[TP[1]:TP[3], TP[0]:TP[2], 3] = 0
save(a, 'tall.png'); print('tall pane', TP)

# --- curtain ---------------------------------------------------------------------------------------------------
im = Image.open(raw('curtain.png')).convert('RGBA')
im = im.resize((360, 270), Image.LANCZOS)
c = np.array(im).astype(int); c = clean_alpha(c, 100)
save(c, 'curtain.png')

# --- busts ------------------------------------------------------------------------------------------------------
def frames(prefix, idx): return [raw(f'{prefix}.png' if i == 0 else f'{prefix}.{i}.png') for i in idx]
strip(frames('anim_turn0', range(9)), 'turn.png')
strip(frames('anim_tilt', range(9)), 'tilt.png')
strip([raw('bust.1.png'), raw('bust.3.png'), raw('bust_side.png'), raw('bust_side.2.png'), raw('bust_side.3.png'), raw('bust.2.png')], 'poses.png')

# --- the home page's bust, lifted out of its window, and its heads ----------------------------------------------
FRAME = [(21, 46, 48), (36, 71, 74), (14, 27, 29), (25, 47, 48), (58, 100, 102)]
def is_frame(a):
    m = np.zeros(a.shape[:2], bool)
    for c in FRAME: m |= np.abs(a[..., :3] - c).sum(2) == 0
    return m & (a[..., 3] > 0)
a = rgba(os.path.join(HERO, 'bust.png')); al = a[..., 3] > 0
m = al & ~is_frame(a); lab, n = ndimage.label(m); sz = ndimage.sum(m, lab, range(1, n + 1))
# the three biggest pieces in the window's middle are the head, the body and the round base (the rest is plinth)
order = [int(i) + 1 for i in np.argsort(sz)[::-1]]
keep = []
for k in order[:8]:
    ys, xs = np.nonzero(lab == k)
    if ys.min() < 250 and ys.max() < 282 and xs.max() - xs.min() > 30: keep.append(k)
    if len(keep) == 3: break
mm = ndimage.binary_fill_holes(ndimage.binary_closing(np.isin(lab, keep), iterations=2)) & al
glass = ndimage.binary_opening(rgba(os.path.join(HERO, 'bust_rain.png'))[..., 3] > 0, iterations=1)
near = ndimage.binary_dilation(mm, iterations=4) & al & ~glass & (np.arange(al.shape[0])[:, None] < 250)
mm = ndimage.binary_fill_holes(mm | near)
bust = a.copy(); bust[~mm, 3] = 0
heads = []
for h in ['m1', 'm2', 'm3', 'lacuna', 'meridian', 'bald']:
    b = rgba(os.path.join(HERO, f'head_{h}.png')); bl = b[..., 3] > 0
    nf = bl & ~is_frame(b); lab, n = ndimage.label(nf); sz = ndimage.sum(nf, lab, range(1, n + 1))
    core = np.isin(lab, [j + 1 for j in range(n) if sz[j] > 40])
    core = ndimage.binary_fill_holes(ndimage.binary_closing(core, iterations=3))
    b[~(bl & core), 3] = 0; heads.append(b)
allm = (bust[..., 3] > 0) | np.any([h[..., 3] > 0 for h in heads], axis=0)
ys, xs = np.nonzero(allm); bx0, by0 = xs.min() - 2, ys.min() - 2
HW, HH = 128, 240
def box(img):
    out = np.zeros((HH, HW, 4), int); sub = img[by0:by0 + HH, bx0:bx0 + HW]; out[:sub.shape[0], :sub.shape[1]] = sub; return out
save(box(bust), 'hero.png')
s = np.concatenate([box(h) for h in heads], axis=1); save(s, 'heads.png')
print('hero', HW, 'x', HH, 'heads', len(heads), 'origin', bx0, by0, 'bust bottom', int(np.nonzero(box(bust)[..., 3] > 0)[0].max()))

# --- props ------------------------------------------------------------------------------------------------------
HATS = [0, 2, 5, 6, 9, 10, 11, 13, 15, 16, 17, 20, 21, 22, 23]
strip(frames('hat', HATS), 'hats.png')
walk = sorted(glob.glob(raw('anim_walk0*.png')), key=lambda f: int((re.search(r'\.(\d+)\.png$', f) or [0, 0])[1]))
if walk: strip(walk, 'walk.png')
else: strip([raw('walker.png')], 'walk.png')
strip([raw('car.png'), raw('car.2.png')], 'car.png')
tot = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT)); print('total', tot // 1024, 'KB')
