#!/usr/bin/env python3
"""Assemble the Reception scene study from raw PixelLab output.

Everything is locked to art/palette.json. Layers written to studies/reception/assets/:
  <scene>.png            the plate: the mannequin bust at rest, clock face blank (hands are drawn live), reels at rest
  <scene>_clerk.png      horizontal strip: the bust at rest / turning / facing the visitor
  <scene>_reels.png      horizontal strip, 4 frames
  <scene>_rain.png       horizontal strip, 6 frames, transparent except the streaks
plus layers.json with every box in art pixels, which the page reads.
"""
import json, os, random
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "art", "raw", "study")
OUT = os.path.join(ROOT, "studies", "reception", "assets")
PAL = json.load(open(os.path.join(ROOT, "art", "palette.json")))
COLORS = [c for r in PAL["ramps"].values() for c in r]
RGB = [tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for c in COLORS]
PETROL = [tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for c in PAL["ramps"]["petrol"]]


def lock(im):
    """Snap every pixel to the nearest palette colour."""
    im = im.convert("RGB"); px = im.load(); cache = {}
    for y in range(im.height):
        for x in range(im.width):
            c = px[x, y]
            if c not in cache:
                cache[c] = min(RGB, key=lambda p: (p[0] - c[0]) ** 2 * 3 + (p[1] - c[1]) ** 2 * 4 + (p[2] - c[2]) ** 2 * 2)
            px[x, y] = cache[c]
    return im


def raw(name):
    return Image.open(os.path.join(RAW, name)).convert("RGB")


def strip(frames):
    w, h = frames[0].size
    s = Image.new("RGBA", (w * len(frames), h), (0, 0, 0, 0))
    for i, f in enumerate(frames): s.paste(f, (i * w, 0))
    return s


def save(im, name):
    p = os.path.join(OUT, name)
    if im.mode == "RGB":
        im = im.quantize(colors=len(RGB), method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    im.save(p, optimize=True)
    return os.path.getsize(p)


def blank_clock(im, cx, cy, r):
    """Paint out the baked hands so the page can draw the real time."""
    px = im.load(); count = {}
    for y in range(int(cy - r), int(cy + r) + 1):
        for x in range(int(cx - r), int(cx + r) + 1):
            if (x + .5 - cx) ** 2 + (y + .5 - cy) ** 2 <= r * r: count[px[x, y]] = count.get(px[x, y], 0) + 1
    face = max(count, key=count.get)
    for y in range(int(cy - r), int(cy + r) + 1):
        for x in range(int(cx - r), int(cx + r) + 1):
            if (x + .5 - cx) ** 2 + (y + .5 - cy) ** 2 <= r * r: px[x, y] = face
    return "#%02x%02x%02x" % face


def rain(plate, box, panes, frames=6, speed=4, seed=7):
    """Streaks one ramp step lighter than the glass beneath them; never on frame or wire."""
    rnd = random.Random(seed); x0, y0, x1, y1 = box; w, h = x1 - x0, y1 - y0
    px = plate.load(); period = frames * speed; dark = set(PETROL[:3])
    cols = []
    for x in range(w):
        if rnd.random() < 0.34:
            cols.append((x, rnd.randrange(period), rnd.choice([3, 4, 5, 6]), rnd.choice([1, 1, 2])))
    out = []
    for f in range(frames):
        fr = Image.new("RGBA", (w, h), (0, 0, 0, 0)); fp = fr.load()
        for x, off, ln, step in cols:
            for y in range(h):
                if (y - off - f * speed) % period < ln:
                    X, Y = x0 + x, y0 + y
                    if not any(a <= X < c and b <= Y < d for a, b, c, d in panes): continue
                    c = px[X, Y]
                    if c in dark or c not in PETROL: continue
                    fp[x, y] = PETROL[min(len(PETROL) - 1, PETROL.index(c) + step)] + (255,)
        out.append(fr)
    return out


def scene(name, plate_file, glance, glance_origin, head_box, reel, reel_origin, reel_circles, reel_box, clock, rain_box, panes, use, touch=()):
    plate = lock(raw(plate_file)); layers = {"w": plate.width, "h": plate.height}
    # hand corrections to the generated plate, kept here so a rebuild repeats them
    for (x0, y0, x1, y1), was, now in touch:
        for y in range(y0, y1):
            for x in range(x0, x1):
                if was is None or plate.getpixel((x, y)) == was: plate.putpixel((x, y), now)
    # the bust (layer still named clerk): rest frame is the plate itself; later frames replace its box
    gx, gy = glance_origin; hx0, hy0, hx1, hy1 = head_box
    frames = [lock(raw(f"{glance}.{i}.png" if i else f"{glance}.png")) for i in use]
    clerk = [plate.crop(head_box)]
    for f in frames[1:]:
        clerk.append(f.crop((hx0 - gx, hy0 - gy, hx1 - gx, hy1 - gy)))
    layers["clerk"] = {"box": list(head_box), "frames": len(clerk), "bytes": save(strip(clerk), f"{name}_clerk.png")}
    # reels: generated frames 1..4, cut to the two reel discs and pasted over the plate
    rx, ry = reel_origin; bx0, by0, bx1, by1 = reel_box; reels = []
    for i in range(1, 5):
        f = lock(raw(f"{reel}.{i}.png")); comp = plate.copy(); m = Image.new("L", plate.size, 0); d = ImageDraw.Draw(m)
        for cx, cy, r in reel_circles: d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=255)
        full = Image.new("RGB", plate.size); full.paste(f, (rx, ry)); comp.paste(full, (0, 0), m)
        if i == 1: plate = comp.copy()
        reels.append(comp.crop(reel_box))
    reels[0] = plate.crop(reel_box)
    layers["reels"] = {"box": list(reel_box), "frames": 4, "bytes": save(strip(reels), f"{name}_reels.png")}
    cx, cy, r, rh, rm = clock
    layers["clock"] = {"cx": cx, "cy": cy, "hour": rh, "minute": rm, "face": blank_clock(plate, cx, cy, r)}
    rf = rain(plate, rain_box, panes)
    layers["rain"] = {"box": list(rain_box), "frames": len(rf), "bytes": save(strip(rf), f"{name}_rain.png")}
    layers["plate_bytes"] = save(plate, f"{name}.png")
    layers["colours"] = len(plate.getcolors(1 << 16))
    return layers


L = {
    "desk": scene("desk", "../bust/desk_2.png", "../bust/turn_desk_0", (2, 84), (10, 86, 58, 144), "reel_desk", (0, 136),
                  [(21, 157, 10), (38, 156, 9)], (9, 144, 49, 170), (251.5, 76.5, 6.6, 4, 6),
                  (390, 58, 480, 164), [(393, 84, 421, 152), (424, 68, 464, 160), (466, 58, 480, 162)], use=[0, 2, 3],
                  # the streetlamp outside read as a pair of eyes: one sodium bar instead
                  touch=[((430, 86, 450, 94), (251, 247, 236), (241, 201, 103)), ((442, 89, 443, 91), None, (241, 201, 103)), ((435, 89, 436, 90), None, (241, 201, 103))]),
    "hatch": scene("hatch", "../bust/hatch_1.png", "../bust/turn_hatch_1", (60, 112), (62, 112, 122, 172), "reel_hatch", (140, 136),
                   [(157, 158, 11), (178, 157, 11)], (144, 145, 192, 171), (54.5, 35.5, 11.6, 7, 11),
                   (200, 4, 216, 286), [(202, 4, 216, 286)], use=[0, 1, 2]),
}
json.dump(L, open(os.path.join(OUT, "layers.json"), "w"), indent=1)
print(json.dumps(L, indent=1))
