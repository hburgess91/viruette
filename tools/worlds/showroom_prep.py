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


# === the places: the busts' life away from the window (rework) =================================================
# Each sc_<name>.png (512 x 288) is a whole picture. They are held to one shared palette: the window's own ramp and
# gold first (so the song's tone still recolours the window), then colours gathered from all the places together,
# which keep each place its own light (tungsten back room, sodium van, red bus stop, pink mirrors, green tiles).
# Printed: the extra palette for worlds/showroom.ts, and per place its lamps (bright blobs) and glints (bright specks).
from scipy.cluster.vq import kmeans2
PLACES = ['backroom', 'van', 'workshop', 'escalator', 'skip', 'sink', 'bench', 'busstop', 'mirrors', 'dressing', 'pawn',
          'lostprop', 'studio', 'train', 'gallery']
PLACES = [p for p in PLACES if os.path.exists(raw(f'sc_{p}.png'))]
BASE = ['#04060f', '#0a1230', '#10205a', '#1a3290', '#2747c4', '#3f66e0', '#7894ec', '#b8c8f4', '#e6ecfb', '#f7f8fc',
        '#c9a64a', '#f3dd8a', '#8a8f9a', '#d8dbe0']
hx = lambda h: [int(h[i:i + 2], 16) for i in (1, 3, 5)]
W8 = np.array([0.3, 0.59, 0.11])


def place(p):
    a = rgba(raw(f'sc_{p}.png'))
    hole = a[..., 3] < 128
    if hole.any():
        # the back room came with its back wall left open: a dark plaster wall, a little lighter round the bulb
        yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]
        d = np.sqrt((xx - 252) ** 2 + (yy - 40) ** 2 * 1.6)
        k = np.clip(1 - d / 220, 0, 1) ** 1.6
        wall = np.stack([28 + 70 * k, 20 + 48 * k, 14 + 28 * k], -1)
        bayer = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - 0.5
        wall = wall + bayer[yy % 4, xx % 4][..., None] * 18
        a[..., :3] = np.where(hole[..., None], wall, a[..., :3]); a[..., 3] = 255
    return a


pics = {p: place(p) for p in PLACES}
px = np.concatenate([pics[p][..., :3].reshape(-1, 3) for p in PLACES]).astype(float)
rs = np.random.default_rng(5); sample = px[rs.choice(len(px), 60000, replace=False)]
cent, _ = kmeans2(sample * np.sqrt(W8), 40, seed=7, minit='++')
cent = np.clip(cent / np.sqrt(W8), 0, 255)
base = np.array([hx(h) for h in BASE], float)
ext = []
for c in sorted(cent.tolist(), key=lambda c: c[0] * .3 + c[1] * .59 + c[2] * .11):
    near = np.min((((np.array(ext + base.tolist()) - c) ** 2) * W8).sum(1))
    if near > 60: ext.append(c)
EXT = ['#%02x%02x%02x' % tuple(int(round(v)) for v in c) for c in ext]
FULL = np.array([hx(h) for h in BASE + EXT], float)
print('EXT', len(EXT), str(EXT))


def hold(a):
    """every pixel to its nearest palette colour (the engine's own measure)"""
    f = a[..., :3].reshape(-1, 3).astype(float)
    idx = np.empty(len(f), int)
    for i in range(0, len(f), 40000):
        d = (((f[i:i + 40000, None, :] - FULL[None]) ** 2) * W8).sum(2); idx[i:i + 40000] = d.argmin(1)
    return idx.reshape(a.shape[:2])


for p in PLACES:
    a = pics[p]; idx = hold(a)
    im = Image.fromarray(idx.astype('uint8'), 'P'); im.putpalette([int(v) for v in FULL.flatten()] + [0] * (768 - FULL.size))
    im.save(os.path.join(OUT, f'p_{p}.png'), optimize=True)
    # lamps and glints, from the picture's brightest pixels
    lum = (a[..., :3] * W8).sum(2)
    lab, n = ndimage.label(lum > 222)
    lamps, glints = [], []
    for j, sl in enumerate(ndimage.find_objects(lab)):
        m = lab[sl] == j + 1; area = int(m.sum())
        cy, cx = ndimage.center_of_mass(m); x, y = sl[1].start + cx, sl[0].start + cy
        if area >= 14: lamps.append((round(x), round(y), max(3, round(np.sqrt(area)))))
        elif area >= 1: glints.append((round(x), round(y), area))
    lamps.sort(key=lambda l: -l[2]); lamps = lamps[:14]
    # glints spread out: keep one every 14 px
    keep = []
    for g in sorted(glints, key=lambda g: -g[2]):
        if all(abs(g[0] - k[0]) + abs(g[1] - k[1]) > 14 for k in keep): keep.append(g)
    keep = keep[:18]
    print(f"\t{p}: {{ lamps: {[list(l) for l in lamps]}, glints: {[[g[0], g[1]] for g in keep]} }},")
tot = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT)); print('total', tot // 1024, 'KB')

# the home page's own picture, in its weathers (rain, a clear night, dawn, snow, the storm's flash): one strip
HOME = ['bust', 'bust_clear', 'bust_dawn', 'bust_snow', 'bust_storm_flash']
hs = Image.new('RGBA', (212 * len(HOME), 308))
for i, h in enumerate(HOME): hs.paste(Image.open(os.path.join(HERO, h + '.png')).convert('RGBA'), (i * 212, 0))
hs.save(os.path.join(OUT, 'home.png'), optimize=True)
tot = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT)); print('total with home', tot // 1024, 'KB')
