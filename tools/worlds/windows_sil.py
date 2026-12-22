#!/usr/bin/env python3
"""MERIDIAN world: lift the figure out of each generated lit-window sprite as a flat silhouette.

  python3 tools/worlds/windows_sil.py <kind> [<kind> ...]     -> art/work/worlds/windows/sil_<kind>.png (+ a review sheet)

Each variant: find the lit interior (the biggest bright region), take the dark pixels inside it, drop window bars
(rows/columns that are nearly all dark), keep the biggest dark shape, and stand it bottom-centre on a 40x48 canvas.
"""
import glob, os, re, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CW, CH = 40, 48
INK = (7, 16, 15, 255)


def variants(prefix):
    fs = [prefix + '.png'] + sorted(glob.glob(prefix + '.[0-9]*.png'), key=lambda f: int(re.search(r'\.(\d+)\.png$', f).group(1)))
    return [f for f in fs if os.path.exists(f)]


def lift(path):
    a = np.array(Image.open(path).convert('RGBA')).astype(int)
    rgb, al = a[..., :3], a[..., 3]
    lum = rgb @ [0.3, 0.59, 0.11]
    bright = (lum > 120) & (al > 0)
    lab, n = ndimage.label(bright)
    if not n: return None
    big = 1 + np.argmax(ndimage.sum(bright, lab, range(1, n + 1)))
    ys, xs = np.where(lab == big)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    if (y1 - y0) < 20 or (x1 - x0) < 14: return None
    inner = (lum[y0:y1, x0:x1] < 50) & (al[y0:y1, x0:x1] > 0)
    for r in range(inner.shape[0]):
        if inner[r].mean() > 0.8: inner[r] = False
    for c in range(inner.shape[1]):
        if inner[:, c].mean() > 0.8: inner[:, c] = False
    lab2, n2 = ndimage.label(inner)
    if not n2: return None
    sizes = ndimage.sum(inner, lab2, range(1, n2 + 1)); k = 1 + np.argmax(sizes)
    m = lab2 == k
    ys, xs = np.where(m)
    if ys.max() - ys.min() < 0.45 * inner.shape[0] or sizes.max() < 60: return None
    m = m[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    im = Image.fromarray((m * 255).astype('uint8'))
    if im.width > CW or im.height > CH:
        s = min(CW / im.width, CH / im.height); im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.NEAREST)
    out = Image.new('RGBA', (CW, CH)); ink = Image.new('RGBA', im.size, INK)
    out.paste(ink, ((CW - im.width) // 2, CH - im.height), im)
    return out


def main():
    os.makedirs(os.path.join(ROOT, 'art/work/worlds/windows'), exist_ok=True)
    for kind in sys.argv[1:]:
        got = []
        for f in variants(os.path.join(ROOT, f'art/raw/worlds/windows/fig_{kind}')):
            s = lift(f)
            if s is not None: got.append((int(re.search(r'(?:\.(\d+))?\.png$', f).group(1) or 0), s))
        strip = Image.new('RGBA', (CW * len(got), CH))
        for i, (_, s) in enumerate(got): strip.paste(s, (i * CW, 0))
        strip.save(os.path.join(ROOT, f'art/work/worlds/windows/sil_{kind}.png'))
        sheet = Image.new('RGB', (CW * 3 * max(1, len(got)), CH * 3 + 12), (242, 201, 76)); d = ImageDraw.Draw(sheet)
        for i, (v, s) in enumerate(got):
            sheet.paste(s.resize((CW * 3, CH * 3), Image.NEAREST), (i * CW * 3, 12), s.resize((CW * 3, CH * 3), Image.NEAREST)); d.text((i * CW * 3 + 2, 0), str(v), fill=(0, 0, 0))
        sheet.save(os.path.join(ROOT, f'art/work/worlds/windows/sil_{kind}_sheet.png'))
        print(kind, len(got), 'silhouettes from variants', [v for v, _ in got])


if __name__ == '__main__':
    main()
