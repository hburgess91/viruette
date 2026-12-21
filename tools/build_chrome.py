#!/usr/bin/env python3
"""Fittings for the page frame (signboard, plates, keys, drawer fronts, wallpaper), cut from PixelLab output in
art/raw/chrome, art/raw/tex and art/raw/floor (prompts in art/manifests/chrome_a.json, chrome_b.json and floor_a.json).

Each piece is trimmed to its drawn pixels and locked to art/palette.json, then written to site/static/art/ui/.
The page uses them as CSS border images, so the slice widths in site/src/app.css go with the sizes printed here.
"""
import json, os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "art", "raw")
OUT = os.path.join(ROOT, "site", "static", "art", "ui")
PAL = json.load(open(os.path.join(ROOT, "art", "palette.json")))
RGB = [tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for r in PAL["ramps"].values() for c in r]


def lock(im):
    """Every drawn pixel to the nearest palette colour; transparency is all or nothing."""
    im = im.convert("RGBA"); px = im.load(); cache = {}
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a < 128: px[x, y] = (0, 0, 0, 0); continue
            c = (r, g, b)
            if c not in cache:
                cache[c] = min(RGB, key=lambda p: (p[0] - r) ** 2 * 3 + (p[1] - g) ** 2 * 4 + (p[2] - b) ** 2 * 2)
            px[x, y] = cache[c] + (255,)
    return im


def piece(src, crop=None):
    im = lock(Image.open(os.path.join(RAW, src)))
    im = im.crop(im.getbbox())
    return im.crop(crop) if crop else im


def save(im, name):
    os.makedirs(OUT, exist_ok=True); p = os.path.join(OUT, name)
    im.save(p, optimize=True); return {"file": name, "w": im.width, "h": im.height, "bytes": os.path.getsize(p)}


def mirror_tile(im):
    """A swatch made to repeat without a seam by reflecting it across both axes."""
    w, h = im.size; out = Image.new(im.mode, (w * 2, h * 2))
    out.paste(im, (0, 0)); out.paste(im.transpose(Image.FLIP_LEFT_RIGHT), (w, 0))
    out.paste(im.transpose(Image.FLIP_TOP_BOTTOM), (0, h)); out.paste(im.transpose(Image.ROTATE_180), (w, h))
    return out


def pressed(key):
    """The key pushed in: the face drops two pixels into its recess, and the recess shows above it.
    The page keeps two more pixels of its top edge whole (--ct: 6), so the middle repeats exactly as before."""
    out = Image.new("RGBA", key.size, (0, 0, 0, 0)); out.paste(key.crop((0, 0, key.width, key.height - 2)), (0, 2))
    dark = key.getpixel((key.width // 2, key.height - 1)); px = out.load(); src = key.load()
    for x in range(key.width):
        if src[x, 0][3] or src[x, 2][3]:
            px[x, 0] = px[x, 1] = dark
    return out


if __name__ == "__main__":
    P = {}
    P["sign"] = save(piece("chrome/fasciab_0.png"), "sign.png")
    P["notice"] = save(piece("chrome/enamelb_1.png"), "notice.png")
    P["deck"] = save(piece("chrome/deck_0.png"), "deck.png")
    P["plate"] = save(piece("chrome/plate_1.png"), "plate.png")
    P["holder"] = save(piece("chrome/holder_1.4.png"), "holder.png")
    P["pull"] = save(piece("chrome/pull_0.png"), "pull.png")
    P["tag"] = save(piece("chrome/ticket_1.2.png"), "tag.png")
    key = piece("chrome/key_1.png"); P["key"] = save(key, "key.png"); P["key_down"] = save(pressed(key), "key_down.png")
    drawer = piece("chrome/drawer_0.3.png"); P["drawer"] = save(drawer, "drawer.png")
    wall = Image.new("RGBA", (128, 128), (46, 26, 20, 255)); wall.alpha_composite(lock(Image.open(os.path.join(RAW, "tex/wallpaper_0.png"))))
    P["wallpaper"] = save(mirror_tile(wall.convert("RGB")), "wallpaper.png")
    # the cutting room floor (prompts in art/manifests/floor_a.json)
    P["tapebox"] = save(piece("floor/tapebox_2.png"), "tapebox.png")
    # the outtakes' tape-box lid and the player's body: worn leatherette and box board (prompts in art/manifests/tex_b.json)
    for name, src in (("tapecloth", "tex/tapecloth_1.png"), ("tapecard", "tex/tapecard_2.png")):
        sw = lock(Image.open(os.path.join(RAW, src))).convert("RGB").crop((10, 10, 118, 118))  # inside the drawn edge
        P[name] = save(mirror_tile(sw), name + ".png")  # one outtake: a tape box, spine on, with a paper label
    bench = lock(Image.open(os.path.join(RAW, "floor/bench_1.png"))).convert("RGB")
    bench.save(os.path.join(OUT, "..", "floor.png"), optimize=True); P["floor"] = {"file": "../floor.png", "w": bench.width, "h": bench.height}
    card = Image.open(os.path.join(OUT, "..", "card.png")).convert("RGBA")  # the index card, foxed, for the oldest shelf
    old = Image.new("RGBA", card.size); old.putdata([(int(r * .90), int(g * .83), int(b * .66), a_) for r, g, b, a_ in card.getdata()])
    old.save(os.path.join(OUT, "..", "card_old.png"), optimize=True); P["card_old"] = {"file": "../card_old.png", "w": old.width, "h": old.height}
    json.dump(P, open(os.path.join(OUT, "pieces.json"), "w"), indent=1)
    print(json.dumps(P, indent=1))
