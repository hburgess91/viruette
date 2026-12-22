#!/usr/bin/env python3
"""HOME VIDEO world (the demos' camcorder tape): turn the generated art into what site/static/art/worlds/homevideo/ serves.

  python3 tools/worlds/homevideo_prep.py

- backdrops: the chosen take of each scene, held to the world's palette as an indexed PNG (small, and exact).
- sprites: chosen variants (or animation frames) packed side by side, one strip per set.
Prints where each sparkler kid's sparkler burns, for TIPS in worlds/homevideo.ts.
"""
import json, os
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RAW = os.path.join(ROOT, 'art/raw/worlds/homevideo'); OUT = os.path.join(ROOT, 'site/static/art/worlds/homevideo')
PAL = json.load(open(os.path.join(ROOT, 'art/worlds/palettes.json')))['homevideo']
os.makedirs(OUT, exist_ok=True)


def raw(n, v=0): return os.path.join(RAW, f'{n}.png' if v == 0 else f'{n}.{v}.png')


def pal_image():
    p = Image.new('P', (1, 1)); flat = []
    for c in PAL: flat += [int(c[i:i + 2], 16) for i in (1, 3, 5)]
    p.putpalette(flat + [0] * (768 - len(flat))); return p


def indexed(im):
    """Nearest palette colour for every pixel (no dither: the art is already dithered), transparency kept."""
    a = np.array(im.convert('RGBA')).astype(int); P = np.array([[int(c[i:i + 2], 16) for i in (1, 3, 5)] for c in PAL])
    rgb = a[..., :3].reshape(-1, 3)
    d = ((rgb[:, None, :] - P[None, :, :]) ** 2 * np.array([0.3, 0.59, 0.11])).sum(2); idx = d.argmin(1)
    out = P[idx].reshape(a.shape[0], a.shape[1], 3)
    res = np.dstack([out, a[..., 3]]).astype('uint8')
    return Image.fromarray(res, 'RGBA')


def erase_swing(im):
    """The park's left swing is drawn by the world (with a kid on it): paint it out of the backdrop with the trees beside it."""
    a = np.array(im.convert('RGBA'))
    a[113:216, 212:219] = a[113:216, 205:212]   # the left chain
    a[113:216, 233:241] = a[113:216, 242:250]   # the right chain
    a[214:233, 208:246] = a[234:253, 208:246]   # the seat, covered with the ground below it
    return Image.fromarray(a, 'RGBA')


def save_bg(name, src):
    im = Image.open(src)
    if name == 'park': im = erase_swing(im)
    im = indexed(im).convert('RGB').quantize(palette=pal_image(), dither=Image.Dither.NONE)
    im.save(os.path.join(OUT, name + '.png'), optimize=True)


def strip(files, name, size=None):
    ims = [Image.open(f).convert('RGBA') for f in files if os.path.exists(f)]
    if not ims: print('  (none for', name, ')'); return 0
    w, h = size or ims[0].size
    s = Image.new('RGBA', (w * len(ims), h))
    for i, im in enumerate(ims):
        if im.size != (w, h): im = im.resize((w, h), Image.NEAREST)
        s.paste(im, (i * w, 0))
    s = indexed(s)
    s.save(os.path.join(OUT, name + '.png'), optimize=True); return len(ims)


def frames(n, count=9):
    """An animation's frames if it was made, else None."""
    fs = [raw(n, i) for i in range(count)]
    return fs if all(os.path.exists(f) for f in fs) else None


def tip(path):
    """The brightest warm pixel: the sparkler."""
    a = np.array(Image.open(path).convert('RGBA')).astype(int)
    score = a[..., 0] + a[..., 1] - a[..., 2] * 0.6; score[a[..., 3] < 128] = -999
    y, x = np.unravel_index(score.argmax(), score.shape); return int(x), int(y)


def candles(src, box=(232, 182, 296, 200)):
    """The cake's painted flames: each column's first bright run in the box, its top three pixels.
    Writes birthday_out.png (the same patch with the flames painted out) and returns the flame tips."""
    a = np.array(Image.open(src).convert('RGBA')); x0, y0, x1, y1 = box
    out = a[y0 - 4:y1 + 3, x0:x1].copy(); lum = a[..., :3].astype(int) @ np.array([0.3, 0.59, 0.11])
    tips = []
    for x in range(x0, x1):
        for y in range(y0, y1):
            if lum[y, x] > 190 and lum[y - 1, x] < 150:
                for k in range(3): out[y - (y0 - 4) + k, x - x0] = a[y - 1, x]
                if not tips or x - tips[-1][0] > 2: tips.append((x, y))
                break
    Image.fromarray(out, 'RGBA').save(os.path.join(OUT, 'birthday_out.png'), optimize=True)
    return (x0, y0 - 4), tips


BG = {'backyard': 'bg_backyard_b', 'kitchen': 'bg_kitchen', 'car': 'bg_car_b', 'beach': 'bg_beach_b', 'snow': 'bg_snow',
      'birthday': 'bg_birthday_b', 'park': 'bg_park', 'yard': 'bg_yard_night_b', 'living': 'bg_living_b', 'lake': 'bg_lake',
      'campfire': 'bg_campfire', 'driveway': 'bg_driveway'}

if __name__ == '__main__':
    for k, n in BG.items():
        if os.path.exists(raw(n)): save_bg(k, raw(n))
        else: print('missing backdrop', n)
    print('birthday_out at, candle tips', candles(raw(BG['birthday'])))
    print('dog', strip((frames('anim_dog') or [])[1:] or [raw('dog', v) for v in (0, 2, 5, 9, 12, 14)], 'dog'))
    print('run_a', strip([raw('runner', 0), raw('anim_runner_a', 1), raw('runner', 8), raw('anim_runner_a', 1)], 'run_a'))
    print('run_b', strip([raw('runner', 7), raw('anim_runner_b', 1), raw('runner', 14), raw('anim_runner_b', 1)], 'run_b'))
    print('wave_a', strip(frames('anim_waver_a') or [raw('waver', 3)], 'wave_a'))
    print('wave_b', strip(frames('anim_waver_b') or [raw('waver', 10)], 'wave_b'))
    print('poses_a', strip(frames('anim_dancer_a') or [raw('dancer_a', v) for v in (0, 2, 4, 8, 9)], 'poses_a'))
    print('poses_b', strip([raw('dancer_b', v) for v in (0, 1, 2, 3, 4, 5, 7, 8, 9, 11, 12, 13, 14, 15)], 'poses_b'))
    print('dance_b', strip((frames('anim_dancer_b') or [])[1:], 'dance_b'))
    print('poses_kid', strip([raw('dancer_c', v) for v in (0, 1, 2, 3)] + (frames('anim_dancer_c') or [])[1:], 'poses_kid'))
    print('poses_kid2', strip([raw('dancer_c', v) for v in (4, 5, 6)], 'poses_kid2'))
    print('poses_gran', strip([raw('dancer_d', v) for v in range(16)], 'poses_gran'))
    SPK = (0, 1, 8, 10, 14)
    print('spark_kids', strip([raw('sparkler_kid', v) for v in SPK], 'spark_kids'), 'tips', [tip(raw('sparkler_kid', v)) for v in SPK])
    print('swing', strip([raw('swing_kid', v) for v in (4, 9, 10, 3)], 'swing'))
    print('jumper', strip([raw('jumper', v) for v in (1, 5, 12, 0)], 'jumper'))
    print('cars', strip([raw('car', v) for v in (0, 1, 3)], 'cars'))
    print('gull', strip([raw('gull', v) for v in (1, 6, 16, 24)], 'gull'))
    for n, picks in {'snow_kid': (0, 8, 10, 12, 13), 'sledder': (0, 5, 8, 15), 'clapper': (3, 7, 11, 14, 15, 5, 2), 'digger': (0, 1, 3, 11), 'hand2': (0, 1, 2, 3)}.items():
        print(n, strip([raw(n, v) for v in picks], n))
    tot = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
    print('total', tot // 1024, 'KB')
