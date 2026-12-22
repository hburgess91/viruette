#!/usr/bin/env python3
"""Post Meridian notebook world: turn the generated art into what site/static/art/worlds/sketch/ serves.

  python3 tools/worlds/sketch_prep.py

- faces: chosen pencil heads, lines only (the paper shows through), each in three "boiling" frames (the lines
  nudged by a slow random warp, so cycling the frames makes the drawing shimmer like hand-drawn animation),
  plus a solid silhouette of each for when they overlap.
- doodles: small margin doodles, lines only, three boil frames each.
- notes, pencils, eraser, clip: chosen sprites packed side by side.
"""
import os, re, glob
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RAW = os.path.join(ROOT, 'art/raw/worlds/sketch'); OUT = os.path.join(ROOT, 'site/static/art/worlds/sketch')


def load(name, i):
    p = os.path.join(RAW, f'{name}.png' if i == 0 else f'{name}.{i}.png')
    return np.array(Image.open(p).convert('RGBA'))


def save(a, name): Image.fromarray(a.astype('uint8'), 'RGBA').save(os.path.join(OUT, name), optimize=True)


def lum(a): return (a[..., 0] * 0.3 + a[..., 1] * 0.59 + a[..., 2] * 0.11)


def clean(a, keep_colour=False):
    """Drop the palette swatches the generator leaves in corners: saturated pixels, and specks away from the body."""
    a = a.copy(); rgb = a[..., :3].astype(int)
    sat = rgb.max(2) - rgb.min(2)
    if not keep_colour: a[sat > 40, 3] = 0
    m = a[..., 3] > 0
    lab, n = ndimage.label(m, structure=np.ones((3, 3)))
    if n > 1:
        sizes = ndimage.sum(m, lab, range(1, n + 1)); big = sizes.max()
        for k, s in enumerate(sizes):
            if s < max(6, big * 0.02): a[lab == k + 1, 3] = 0
    return a


def lines(a, cut=0.78):
    """Pencil lines only: the dark and middle greys; the light fill becomes paper (transparent)."""
    L = lum(a) / 255; out = a.copy(); out[(L >= cut) | (a[..., 3] == 0), 3] = 0
    sil = np.zeros_like(a); m = ndimage.binary_fill_holes(a[..., 3] > 0); sil[m] = (246, 242, 228, 255)
    return out, sil


def boil(a, k, amp=0.9):
    """The same drawing, its lines nudged by a smooth random warp: frame k of a boil."""
    if k == 0: return a
    H, W = a.shape[:2]; rs = np.random.RandomState(100 + k * 17)
    yy, xx = np.mgrid[0:H, 0:W].astype(float)
    dx = np.zeros((H, W)); dy = np.zeros((H, W))
    for _ in range(3):
        f1, f2, p1, p2 = rs.uniform(0.05, 0.2), rs.uniform(0.05, 0.2), rs.uniform(0, 6.28), rs.uniform(0, 6.28)
        dx += np.sin(xx * f1 + yy * f2 + p1); dy += np.sin(xx * f2 - yy * f1 + p2)
    dx = np.round(dx / 3 * amp * 1.6).astype(int); dy = np.round(dy / 3 * amp * 1.6).astype(int)
    sx = np.clip(xx.astype(int) + dx, 0, W - 1); sy = np.clip(yy.astype(int) + dy, 0, H - 1)
    return a[sy, sx]


def strip(frames):
    h = max(f.shape[0] for f in frames); w = sum(f.shape[1] for f in frames)
    out = np.zeros((h, w, 4), 'uint8'); x = 0
    for f in frames: out[h - f.shape[0]:, x:x + f.shape[1]] = f; x += f.shape[1]
    return out


def crop_pad(a, size):
    """Centre the drawing on a square of `size` (bottom-aligned for heads)."""
    ys, xs = np.nonzero(a[..., 3]); out = np.zeros((size, size, 4), 'uint8')
    if not len(xs): return out
    b = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; h, w = b.shape[:2]
    h2, w2 = min(h, size), min(w, size); oy = size - h2; ox = (size - w2) // 2
    out[oy:oy + h2, ox:ox + w2] = b[:h2, :w2]; return out


os.makedirs(OUT, exist_ok=True)
# heads: (file, variant) chosen from the contact sheets
FACES = [('face_1', 0), ('face_1', 2), ('face_1', 3), ('face_2', 0), ('face_2', 1), ('face_2', 2), ('face_2', 9), ('face_2', 13),
         ('face_1', 10), ('face_1', 15), ('face_2', 3), ('face_2', 14), ('face_0', 10), ('face_0', 6), ('face_1', 6), ('face_2', 10)]
lf, sf = [], []
for name, i in FACES:
    a = crop_pad(clean(load(name, i)), 64); ln, sil = lines(a, 0.86)
    lf += [boil(ln, k) for k in range(3)]; sf.append(sil)
save(strip(lf), 'faces.png'); save(strip(sf), 'faces_sil.png')
print('faces', len(FACES))

big = []
for name in ('face_big', 'face_big2'):
    if not os.path.exists(os.path.join(RAW, name + '.png')): continue
    for i in range(4):
        p = os.path.join(RAW, f'{name}.png' if i == 0 else f'{name}.{i}.png')
        if not os.path.exists(p): continue
        a = crop_pad(clean(load(name, i)), 128); ln, sil = lines(a, 0.86)
        big.append((ln, sil))
BIG_PICK = [int(x) for x in os.environ.get('BIG', '').split(',') if x] or list(range(len(big)))
big = [big[i] for i in BIG_PICK if i < len(big)]
if big:
    save(strip([boil(ln, k, 1.1) for ln, _ in big for k in range(3)]), 'bigs.png'); save(strip([s for _, s in big]), 'bigs_sil.png')
print('big heads', len(big))

# doodles: lines only, boiled
dd = []
for name in ('doodle_a', 'doodle_b'):
    for p in sorted(glob.glob(os.path.join(RAW, name + '*.png'))):
        m = re.search(r'\.(\d+)\.png$', p); i = int(m.group(1)) if m else 0
        dd.append((name, i))
# the outline doodles worth keeping, from the contact sheets
DA = [0, 1, 2, 3, 4, 5, 6, 7, 11, 13, 14, 15, 19, 20, 21, 24, 26, 27, 29, 31, 34, 35, 37, 41, 42, 45, 57, 58]
DB = [0, 1, 2, 3, 4, 5, 6, 8, 9, 10, 13, 14, 15, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 30, 31, 32, 33, 35, 38, 40, 41, 42, 43, 45, 48, 49, 50, 54, 55, 59, 61]
dd = [('doodle_a', i) for i in DA] + [('doodle_b', i) for i in DB]
df = []
for name, i in dd:
    a = crop_pad(clean(load(name, i)), 32); ln, _ = lines(a, 0.7)
    if (ln[..., 3] > 0).sum() < 12: continue
    df += [boil(ln, k, 0.7) for k in range(3)]
if df: save(strip(df), 'doodles.png')
print('doodles', len(df) // 3)

NOTES = [0, 1, 2, 4, 9, 12, 13, 14, 20, 24, 27, 30, 31, 37, 39, 43, 46, 50, 57, 62]
save(strip([crop_pad(clean(load('note', i), True), 32) for i in NOTES]), 'notes.png')
PENCILS = [0, 9, 3, 6]
save(strip([clean(load('pencil', i), True) for i in PENCILS]), 'pencils.png')
for name, pick in (('eraser', [0, 3, 19]), ('clip', [1, 4, 14, 47, 36, 9])):
    if os.path.exists(os.path.join(RAW, name + '.png')):
        save(strip([crop_pad(clean(load(name, i), True), 32) for i in pick if os.path.exists(os.path.join(RAW, f'{name}.png' if i == 0 else f'{name}.{i}.png'))]), name + 's.png')

# ---- the rework: whole pencil drawings of places and things (rooms, streets, hands, objects, a bus stop, a window,
# a park, a cafe table), four takes of each, lines only (the paper shows through).
# The world reveals them stroke by stroke itself.
DRAWS = ['sk_room', 'sk_street', 'sk_hands', 'sk_things', 'sk_busstop', 'sk_window', 'sk_park', 'sk_table']
RED = np.array([200, 70, 58])
dl = []
for name in DRAWS:
    for i in range(4):
        if not os.path.exists(os.path.join(RAW, f'{name}.png' if i == 0 else f'{name}.{i}.png')): continue
        a = load(name, i)
        if name not in ('sk_things', 'sk_hands'):  # stray red specks the generator left on some of them
            near = np.abs(a[..., :3].astype(int) - RED).sum(-1) < 60; a[near, 3] = 0
        if name == 'sk_table' and i == 0: a[:26, :10, 3] = 0  # the generator's colour swatches
        a = clean(a, True)
        ln, sil = lines(a, 0.86)
        dl.append(ln)
save(strip(dl), 'draws.png')
print('drawings', len(dl), 'of', [d.shape for d in dl[:1]])
tot = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT)); print('total KB', tot // 1024)
