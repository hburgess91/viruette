#!/usr/bin/env python3
"""Review and pack world art.

  python3 tools/worldart.py sheet art/raw/worlds/windows/fig_singer out.png [scale]   numbered grid of every variant
  python3 tools/worldart.py strip out.png a.png b.png ...                             frames side by side (same size)
  python3 tools/worldart.py check out.png <world>                                    colours not in the world's palette
"""
import glob, json, os, re, sys
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def variants(prefix):
    fs = [prefix + '.png'] + sorted(glob.glob(prefix + '.[0-9]*.png'), key=lambda f: int(re.search(r'\.(\d+)\.png$', f).group(1)))
    return [f for f in fs if os.path.exists(f)]


def sheet(prefix, out, scale=2):
    fs = variants(prefix); ims = [Image.open(f).convert('RGBA') for f in fs]
    w, h = ims[0].size; cols = min(8, len(ims)); rows = (len(ims) + cols - 1) // cols
    W, H = w * scale + 6, h * scale + 16
    s = Image.new('RGB', (cols * W, rows * H), (40, 40, 48)); d = ImageDraw.Draw(s)
    for i, im in enumerate(ims):
        x, y = (i % cols) * W, (i // cols) * H
        bg = Image.new('RGBA', im.size, (120, 120, 128, 255)); bg.alpha_composite(im)
        s.paste(bg.resize((w * scale, h * scale), Image.NEAREST), (x + 3, y + 13)); d.text((x + 4, y + 1), str(i), fill=(255, 230, 0))
    s.save(out); print(len(ims), 'variants', w, 'x', h)


def strip(out, files):
    ims = [Image.open(f).convert('RGBA') for f in files]; w, h = ims[0].size
    s = Image.new('RGBA', (w * len(ims), h))
    for i, im in enumerate(ims): s.paste(im, (i * w, 0))
    os.makedirs(os.path.dirname(out) or '.', exist_ok=True); s.save(out, optimize=True); print(out, len(ims), 'frames')


def check(path, world):
    pal = {tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for c in json.load(open(os.path.join(ROOT, 'art/worlds/palettes.json')))[world]}
    im = Image.open(path).convert('RGBA'); off = sum(1 for p in im.getdata() if p[3] > 0 and p[:3] not in pal)
    print(path, 'off-palette pixels:', off)


if __name__ == '__main__':
    cmd, *a = sys.argv[1:]
    if cmd == 'sheet': sheet(a[0], a[1], int(a[2]) if len(a) > 2 else 2)
    elif cmd == 'strip': strip(a[0], a[1:])
    elif cmd == 'check': check(a[0], a[1])
