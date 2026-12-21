#!/usr/bin/env python3
"""The central pictures and the button plates (prompts in art/manifests/hero_a.json), locked to art/palette.json.

Writes to site/static/art/hero/:
  bust.png        the display bust in the arched window (home)
  bust_flash.png  the same, with the sky and the room lit by lightning and a bolt in the left-hand panes
  bust_rain.png   where rain may run: the dark glass of the window, never the bust
  tape.png        the tape machine on the basement floor (the Cutting Room Floor)
  button.png, button_red.png   push-button plates, used as border images
"""
import json, os, random
from PIL import Image, ImageDraw
from build_chrome import ROOT, RAW, PAL, lock

OUT = os.path.join(ROOT, "site", "static", "art", "hero")
RAMPS = [[tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for c in r] for r in PAL["ramps"].values()]
NIGHT = (14, 27, 29)
lum = lambda p: 0.3 * p[0] + 0.59 * p[1] + 0.11 * p[2]


def up(p, n):
    """n steps lighter along the pixel's own palette ramp."""
    for r in RAMPS:
        if p in r:
            r = sorted(r, key=lum); return r[min(len(r) - 1, r.index(p) + n)]
    return p


def cutout(im, box):
    """Crop to the drawing and make the flat background around it transparent (flood from the edges)."""
    im = im.crop(box).convert("RGBA"); W, H = im.size; px = im.load(); bg = px[0, 0]; seen = set()
    stack = [(x, y) for x in range(W) for y in (0, H - 1)] + [(x, y) for y in range(H) for x in (0, W - 1)]
    while stack:
        x, y = stack.pop()
        if (x, y) in seen or not (0 <= x < W and 0 <= y < H) or px[x, y] != bg: continue
        seen.add((x, y)); px[x, y] = (0, 0, 0, 0); stack += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
    return im


def clean(im, rows):
    px = im.load()
    for y in rows:
        for x in range(im.width):
            if lum(px[x, y][:3]) > 150: px[x, y] = NIGHT + (255,)
    return im


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    bust = clean(lock(Image.open(os.path.join(RAW, "hero/bust_0.png"))), range(0, 10)).convert("RGB")
    bust.save(os.path.join(OUT, "bust.png"), optimize=True)
    W, H = bust.size
    glass = lambda x, y: 88 <= x <= 232 and y <= 243 and (y >= 100 or (x - 160) ** 2 + (y - 100) ** 2 <= 72 ** 2) and lum(bust.getpixel((x, y))) < 120  # inside the arch, not the bust
    rain = Image.new("L", bust.size, 0)
    for y in range(H):
        for x in range(W):
            if glass(x, y): rain.putpixel((x, y), 255)
    mask = Image.new("RGBA", bust.size, (255, 255, 255, 0)); mask.putalpha(rain); mask.save(os.path.join(OUT, "bust_rain.png"), optimize=True)
    flash = bust.copy(); fp = flash.load()
    for y in range(H):
        for x in range(W):
            p = fp[x, y]
            if lum(p) < 140: fp[x, y] = up(p, 3 if glass(x, y) else 1)
    # a forked bolt in the upper left panes, drawn only where there is glass
    rnd = random.Random(7); x, y = 108, 32; pts = [(x, y)]
    while y < 160:
        y += rnd.randint(5, 11); x = max(94, min(112, x + rnd.randint(-5, 5))); pts.append((x, y))
    bolt = Image.new("L", bust.size, 0); d = ImageDraw.Draw(bolt); d.line(pts, fill=255, width=1)
    fx, fy = pts[4]; d.line([(fx, fy), (fx - 4, fy + 9), (fx - 6, fy + 18)], fill=255, width=1)
    white = max((c for r in RAMPS for c in r), key=lum)
    for yy in range(H):
        for xx in range(W):
            if bolt.getpixel((xx, yy)) and glass(xx, yy): fp[xx, yy] = white
    BOX = (54, 6, 266, 314)  # the drawing, with a little air
    cutout(bust, BOX).save(os.path.join(OUT, "bust.png"), optimize=True)
    cutout(flash, BOX).save(os.path.join(OUT, "bust_flash.png"), optimize=True)
    m = Image.open(os.path.join(OUT, "bust_rain.png")).crop(BOX); m.save(os.path.join(OUT, "bust_rain.png"), optimize=True)
    cutout(lock(Image.open(os.path.join(RAW, "hero/tape_2.png"))).convert("RGB"), (40, 0, 280, 284)).save(os.path.join(OUT, "tape.png"), optimize=True)
    for name, src in (("button", "hero/button_1.png"), ("button_red", "hero/buttonred_0.png")):
        b = lock(Image.open(os.path.join(RAW, src))); b = b.crop(b.getbbox()); b.save(os.path.join(OUT, name + ".png"), optimize=True)
        print(name, b.size)
    # tape-deck keys (art/manifests/buttons_b.json): cream at rest, the same key with an amber face when lit
    k = lock(Image.open(os.path.join(RAW, "btn2/key_0.png"))); k = k.crop(k.getbbox()); k.save(os.path.join(OUT, "key.png"), optimize=True)
    AMBER = {(244, 233, 197): (241, 201, 103), (251, 247, 236): (251, 231, 164), (217, 199, 154): (185, 138, 62)}
    lit = k.copy(); px = lit.load()
    for yy in range(lit.height):
        for xx in range(lit.width):
            r, g, b_, a = px[xx, yy]
            if (r, g, b_) in AMBER: px[xx, yy] = AMBER[(r, g, b_)] + (a,)
    lit.save(os.path.join(OUT, "key_lit.png"), optimize=True)
    print("key", k.size)
    print("bust", bust.size)
