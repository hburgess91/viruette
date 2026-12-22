#!/usr/bin/env python3
"""LACUNA world: turn the generated art into what site/static/art/worlds/lacuna/ serves.

  python3 tools/worlds/lacuna_prep.py

- backdrops: held to 16 colours and saved 4-bit; the outdoor ones also as a copy with the sky cut out (everything
  above the horizon except what stands on it), so the watching eye can sit in the sky behind trees, wells and stairs.
- home-movie rooms (for the demo sessions) are kept at a lower resolution: they are shown blown up, like tape.
- sprites: eyes cropped to their ink, moths (big and small), floating things, clouds, figures, packed side by side.
"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage
try: import zopfli.png as ZOP  # pip install zopfli: about a fifth smaller
except ImportError: ZOP = None

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RAW = os.path.join(ROOT, 'art/raw/worlds/lacuna'); OUT = os.path.join(ROOT, 'site/static/art/worlds/lacuna')
os.makedirs(OUT, exist_ok=True)


def raw(n, v=0): return os.path.join(RAW, f'{n}.png' if v == 0 else f'{n}.{v}.png')
def has(n, v=0): return os.path.exists(raw(n, v))
def rgba(p): return np.array(Image.open(p).convert('RGBA'))


def save(a, name, colors=16):
    """Opaque pictures as 4-bit indexed PNG; anything with see-through parts keeps its alpha."""
    im = Image.fromarray(a.astype('uint8'), 'RGBA')
    path = os.path.join(OUT, name)
    if a[..., 3].min() == 255:
        im.convert('RGB').quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(path, optimize=True, bits=4)
    else:
        # hard alpha, then an indexed palette with one transparent entry
        a2 = a.copy(); a2[..., 3] = np.where(a2[..., 3] > 127, 255, 0); a2[a2[..., 3] == 0] = 0
        rgb = Image.fromarray(a2[..., :3].astype('uint8'), 'RGB').quantize(colors=colors - 1, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
        idx = np.array(rgb) + 1; idx[a2[..., 3] == 0] = 0
        pal = [255, 0, 255] + rgb.getpalette()[:3 * (colors - 1)]
        p = Image.fromarray(idx.astype('uint8'), 'P'); p.putpalette(pal + [0] * (768 - len(pal)))
        p.save(path, optimize=True, transparency=0)
    if ZOP:
        with open(path, 'rb') as fh: b = fh.read()
        with open(path, 'wb') as fh: fh.write(ZOP.optimize(b))
    print(f'{name:22s} {a.shape[1]}x{a.shape[0]} {os.path.getsize(path) // 1024} KB')


def luma(a): return a[..., 0] * 0.3 + a[..., 1] * 0.59 + a[..., 2] * 0.11


def cut_sky(a, horizon, thr=110, reach=40, extra=None):
    """Sky = above the horizon, except dark things standing on it (and what they enclose).
    reach: how far above the horizon a dark thing may start and still count as standing on it."""
    H, W = a.shape[:2]; dark = luma(a) < thr
    lab, n = ndimage.label(dark)
    keep = np.zeros((H, W), bool)
    touch = np.unique(lab[horizon - 3:horizon + 2][lab[horizon - 3:horizon + 2] > 0])
    for i in touch:
        m = lab == i
        ys = np.where(m.any(1))[0]
        if ys.min() >= horizon - reach or extra: keep |= m
    keep = ndimage.binary_fill_holes(ndimage.binary_closing(keep, iterations=2))
    keep = ndimage.binary_dilation(keep, iterations=1)
    if extra is not None: keep |= extra
    sky = np.zeros((H, W), bool); sky[:horizon] = True; sky &= ~keep
    out = a.copy(); out[sky, 3] = 0
    return out


def crop_ink(a, pad=1):
    ys, xs = np.where(a[..., 3] > 127)
    return a[max(0, ys.min() - pad):ys.max() + 1 + pad, max(0, xs.min() - pad):xs.max() + 1 + pad]


def fit(a, w, h):
    """Paste centred-bottom onto a w x h canvas (shrunk if needed)."""
    im = Image.fromarray(a.astype('uint8'), 'RGBA')
    if im.width > w or im.height > h:
        k = min(w / im.width, h / im.height); im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.NEAREST)
    c = Image.new('RGBA', (w, h)); c.paste(im, ((w - im.width) // 2, (h - im.height) // 2)); return np.array(c)


def shrink(a, w, h):
    """Averaged down (for the small moths), then made solid again."""
    im = Image.fromarray(a.astype('uint8'), 'RGBA')
    pre = Image.new('RGBA', im.size); pre.paste(im, (0, 0))
    s = np.array(pre.resize((w, h), Image.BOX)).astype(float)
    out = s.copy(); out[..., 3] = np.where(s[..., 3] > 100, 255, 0)
    return out


def strip(frames):
    h = max(f.shape[0] for f in frames); w = frames[0].shape[1]
    s = np.zeros((h, w * len(frames), 4), 'uint8')
    for i, f in enumerate(frames): s[:f.shape[0], i * w:(i + 1) * w] = f
    return s


def main():
    # --- the dream's places -------------------------------------------------------------------------------------
    p = rgba(raw('bg_plain')); save(p, 'plain.png'); save(cut_sky(p, 336, thr=150, reach=24), 'plain_fg.png')
    s = rgba(raw('bg_shaft')); save(s, 'shaft.png')
    for n, name in [('bg_room', 'room'), ('bg_hall', 'hall'), ('bg_lamp', 'lamp')]:
        if has(n): save(rgba(raw(n)), name + '.png')
    if has('bg_stairs'):
        a = rgba(raw('bg_stairs')); save(a, 'stairs.png')
    if has('bg_well'):
        a = rgba(raw('bg_well')); save(a, 'well.png'); save(cut_sky(a, 305, thr=120, reach=70), 'well_fg.png')
    if has('bg_lake'):
        a = rgba(raw('bg_lake')); save(a, 'lake.png')
    if has('face_strip'):
        save(rgba(raw('face_strip')), 'sleeve.png')
    # --- home movies (the demo sessions): lower resolution, shown blown up -------------------------------------
    for n in ['home_porch', 'home_tv', 'home_road', 'home_yard', 'home_table']:
        if not has(n): continue
        im = Image.open(raw(n)).convert('RGB').resize((352, 352), Image.BOX)
        save(np.array(im.convert('RGBA')), n.replace('home_', 'h_') + '.png')
    # --- the eye ------------------------------------------------------------------------------------------------
    # one eye throughout: the blink and the glance were animated from it, so all share one crop; it is the ladder
    # from shut to open, and the wide eye (drawn apart) is fitted to the same width to dissolve in at the top
    fr = [rgba(raw('eye'))] + [rgba(raw(n, i)) for n in ['eye_blink', 'eye_look'] for i in range(1, 9) if has(n, i)]
    ys, xs = np.where(np.any([f[..., 3] > 127 for f in fr], axis=0))
    box = (ys.min(), ys.max() + 1, xs.min(), xs.max() + 1)
    def solid(a):
        # the white of the eye came out see-through: fill every hole in the ink with paper
        a = a.copy(); m = a[..., 3] > 127; holes = ndimage.binary_fill_holes(ndimage.binary_closing(m, iterations=2)) & ~m
        a[holes] = (251, 248, 241, 255); return a
    cut = lambda f: solid(fit(f[box[0]:box[1], box[2]:box[3]], 224, 112))
    save(cut(fr[0]), 'eye.png')
    if has('eye_blink', 1): save(strip([cut(rgba(raw('eye_blink', i))) for i in range(1, 9) if has('eye_blink', i)]), 'eye_blink.png')
    # the glance: looking left, looking right
    if has('eye_look', 7): save(strip([cut(rgba(raw('eye_look', i))) for i in (3, 7)]), 'eye_look.png')
    if has('eye_wide'):
        e = Image.fromarray(crop_ink(rgba(raw('eye_wide')), 0)); k = (box[3] - box[2]) * 1.04 / e.width
        e = e.resize((round(e.width * k), round(e.height * k)), Image.LANCZOS)
        save(solid(fit(np.array(e), 224, 112)), 'eye_wide.png')
    # --- moths: every variant, big (32) and small (16) ----------------------------------------------------------
    ms = [rgba(raw('moth', i)) for i in range(64) if has('moth', i)]
    save(strip(ms), 'moths.png'); save(strip([shrink(m, 16, 16) for m in ms]), 'moths_s.png')
    if has('moth_big'):
        mb = [fit(crop_ink(rgba(raw('moth_big', i))), 64, 64) for i in range(16) if has('moth_big', i)]
        save(strip(mb), 'moths_b.png')
    # --- things that float --------------------------------------------------------------------------------------
    th = []
    picks = [('thing', range(16)), ('thing_b', [0, 4, 12]), ('thing_c', [0, 5, 9])]
    picks += [('obj_umbrella', [0, 2]), ('obj_hat', [0, 4]), ('obj_bulb', [0, 7]), ('obj_fish', [0, 2]), ('obj_apple', [1, 4]), ('obj_ladder', [2, 7]),
              ('obj_door', [4, 7]), ('obj_bird', [0, 3]), ('obj_candle', [1, 5]), ('obj_phone', [0, 3])]
    for n, vs in picks:
        th += [fit(crop_ink(rgba(raw(n, i))), 64, 64) for i in vs if has(n, i)]
    save(strip(th), 'things.png'); print('  things:', len(th))
    if has('cloud'):
        cl = [fit(crop_ink(rgba(raw(n, i))), 160, 64) for n in ['cloud', 'cloud_b'] for i in range(4) if has(n, i)]
        save(strip(cl), 'clouds.png')
    for n, w, h in [('figure', 48, 96), ('figure_walk', 48, 96), ('faller', 64, 64)]:
        if has(n):
            fr = [fit(crop_ink(rgba(raw(n, i))), w, h) for i in range(16) if has(n, i)]
            save(strip(fr), n + 's.png')

    # --- the reworked dream: more places, and the face from the sleeve turning up in them ----------------------
    for n in ['field', 'mirror', 'parlour', 'moon', 'cards', 'cinema', 'sheets', 'train']:
        if has('bg_' + n): save(rgba(raw('bg_' + n)), n + '.png')
    if has('bg_field'): a = rgba(raw('bg_field')); save(cut_sky(a, 286, thr=150, reach=30), 'field_fg.png')
    if has('bg_parlour'):
        # the papered wall (above the dado, not the picture, the lamp or the chair): where the faces come into the pattern
        m = np.zeros((512, 512), bool); m[:300] = True
        m[100:222, 208:302] = False; m[150:420, 390:512] = False; m[240:420, 330:420] = False
        a = np.zeros((512, 512, 4), 'uint8'); a[m] = (255, 255, 255, 255); save(a, 'parlour_wall.png', colors=2)
    # the face itself, taken from the sleeve: an ink-only dither at three sizes (paper see-through), and a soft one
    cover = os.path.join(ROOT, 'art/work/lacuna_cover.png')
    if os.path.exists(cover):
        im = Image.open(cover).convert('L').crop((69, 131, 411, 309))
        B = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 + 1 / 32
        for w in (192, 96, 40):
            h = round(w * im.height / im.width)
            s = np.clip((np.array(im.resize((w, h), Image.LANCZOS)).astype(float) / 255 - 0.12) / 0.8, 0, 1)
            ink = s < np.tile(B, (h // 4 + 1, w // 4 + 1))[:h, :w]
            out = np.zeros((h, w, 4), 'uint8'); out[ink] = (11, 10, 10, 255); save(out, f'face_{w}.png', colors=2)
        # soft: darkness as opacity, for faces in clouds, on the moon, in water
        w = 160; h = round(w * im.height / im.width)
        s = np.array(im.resize((w, h), Image.LANCZOS)).astype(float) / 255
        out = np.zeros((h, w, 4), 'uint8'); out[..., :3] = 20; out[..., 3] = np.clip((1 - s) * 1.25 * 255, 0, 255)
        Image.fromarray(out, 'RGBA').save(os.path.join(OUT, 'face_soft.png'), optimize=True); print('face_soft.png', os.path.getsize(os.path.join(OUT, 'face_soft.png')) // 1024, 'KB')
    tot = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
    print('total', tot // 1024, 'KB')


if __name__ == '__main__':
    main()
