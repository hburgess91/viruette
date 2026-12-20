"""Aged surfaces for the inner pages, drawn on the site palette so they sit with the painted rooms.
   python3 tools/build_textures.py   ->  site/static/art/{card,stamp}.png
   Deterministic: the same seed draws the same stains every time."""
import random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'site/static/art'
hexc = lambda h, a=255: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (a,)
NIGHT, WOOD0, WOOD1, WOOD2 = hexc('#0E1B1D'), hexc('#2E1A14'), hexc('#4E2C20'), hexc('#6B3E2A')
PAPER, PAGE, PAPER_D, LAMP_D, RUST, STAMP = hexc('#F4E9C5'), hexc('#FBF7EC'), hexc('#D9C79A'), hexc('#B98A3E'), hexc('#A66F47'), hexc('#A63D2D')
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
dither = lambda x, y, level: BAYER[y % 4][x % 4] < level * 16   # level 0..1

def blobs(r, w, h, n, lo, hi, tall=1.0):
    """A soft field of n patches (tall > 1 stretches them downwards, like a drip), wrapped so the tile repeats without a join."""
    pts = [(r.randrange(w), r.randrange(h), r.uniform(lo, hi)) for _ in range(n)]
    def at(x, y):
        v = 0.0
        for px, py, rad in pts:
            dx = min(abs(x - px), w - abs(x - px)); dy = min(abs(y - py), h - abs(y - py)) / tall
            d = (dx * dx + dy * dy) ** .5 + ((x * 7 + y * 3) % 5) * .6        # a ragged outline, not a circle
            if d < rad: v = max(v, 1 - d / rad)
        return v
    return at

def wall():
    """Dark veneer panelling: boards 64 wide, grain, a few knots, damp patches and scuffs."""
    r = random.Random(1907); W, H, B = 256, 256, 64
    im = Image.new('RGBA', (W, H), WOOD0); px = im.load()
    damp = blobs(r, W, H, 7, 10, 22, tall=4.5)
    for b in range(W // B):
        x0 = b * B
        tint = r.choice((0, 0, .12, .25))                      # some boards have faded more than others
        if tint:
            for y in range(H):
                for x in range(x0 + 1, x0 + B - 1):
                    if dither(x, y, tint): px[x, y] = WOOD1
        for _ in range(18):                                   # long grain lines that wander a little
            x = x0 + r.randrange(3, B - 3); y = r.randrange(H); run = r.randrange(50, 230); tone = WOOD1 if r.random() < .55 else NIGHT
            for i in range(run):
                if i % 9 == 0 and r.random() < .5: x = min(x0 + B - 3, max(x0 + 2, x + r.choice((-1, 1))))
                if (i + x) % (2 if tone == WOOD1 else 3) == 0: px[x, (y + i) % H] = tone
        for y in range(H):                                    # the join between boards
            px[x0 + B - 1, y] = NIGHT
            if y % 2 == 0: px[x0, y] = WOOD1
    for y in range(H):
        for x in range(W):
            if x % B in (0, B - 1): continue
            d = damp(x, y)
            if d > .1 and dither(x, y, min(.32, d * .45)): px[x, y] = NIGHT           # damp
    for _ in range(26):                                       # scuffs and scratches
        x, y, n = r.randrange(W), r.randrange(H), r.randrange(3, 10)
        for i in range(n):
            if (x + i) % B not in (0, B - 1) and r.random() < .8: px[(x + i) % W, y] = WOOD2 if r.random() < .3 else WOOD1
    im.save(OUT / 'wall.png', optimize=True)

def card():
    """An index card that has been handled: foxing, a darkened rim, chipped edges and one folded corner.
       Used as a nine-slice border image: 8 pixels of edge round a 192 pixel middle that repeats."""
    r = random.Random(1933); E, M = 8, 192; S = M + 2 * E
    im = Image.new('RGBA', (S, S), PAPER); px = im.load()
    fox = blobs(r, M, M, 18, 4, 10)
    for y in range(S):
        for x in range(S):
            mx, my = (x - E) % M, (y - E) % M
            if r.random() < .018: px[x, y] = PAPER_D
            elif r.random() < .012: px[x, y] = PAGE
            f = fox(mx, my)
            if f > .2 and r.random() < f * .75: px[x, y] = RUST if f > .8 and r.random() < .5 else (LAMP_D if f > .6 and r.random() < .35 else PAPER_D)
    for _ in range(90):                                       # fibres
        x, y, n = r.randrange(S), r.randrange(S), r.randrange(2, 6)
        for i in range(n): px[(x + i) % S, y] = PAPER_D
    for y in range(S):                                        # the rim darkens towards the edge
        for x in range(S):
            d = min(x, y, S - 1 - x, S - 1 - y)
            if d < 6 and dither(x, y, (.95, .7, .45, .3, .18, .08)[d]): px[x, y] = PAPER_D if d else LAMP_D
    clear = (0, 0, 0, 0)
    for side in range(4):                                     # chips out of the edge; they repeat every 192, so keep them few
        for _ in range(7):
            at, n, deep = r.randrange(E + 4, S - E - 8), r.randrange(1, 5), r.choice((1, 1, 2))
            for i in range(n):
                for d in range(deep if 0 < i < n - 1 or n < 3 else 1):
                    x, y = ((at + i, d), (at + i, S - 1 - d), (d, at + i), (S - 1 - d, at + i))[side]
                    px[x, y] = clear
    for c, (sx, sy) in enumerate(((0, 0), (S - 1, 0), (0, S - 1), (S - 1, S - 1))):   # rounded, worn corners
        cut = ((0, 0), (1, 0), (0, 1)) if c != 1 else ((0, 0), (1, 0), (0, 1), (2, 0), (0, 2), (1, 1), (3, 0), (0, 3))
        for dx, dy in cut: px[sx + (dx if sx == 0 else -dx), sy + (dy if sy == 0 else -dy)] = clear
    for i in range(1, 5): px[S - 1 - i, 4 - i + 1] = LAMP_D   # the crease of the folded top-right corner
    im.save(OUT / 'card.png', optimize=True)

def stamp():
    """The archive's rubber stamp, struck unevenly. Set in the site's own typewriter bitmap face."""
    r = random.Random(1951); font = ImageFont.truetype(str(ROOT / 'art/final/type/viruette-typed.ttf'), 12)
    lines = ['VIRUETTE', 'MUNICIPAL ARCHIVE']
    widths = [round(font.getlength(l)) for l in lines]; W, H = max(widths) + 14, 12 * len(lines) + 12
    mask = Image.new('1', (W, H), 0); d = ImageDraw.Draw(mask); d.fontmode = '1'
    d.rectangle((0, 0, W - 1, H - 1), outline=1); d.rectangle((2, 2, W - 3, H - 3), outline=1)
    for i, l in enumerate(lines): d.text(((W - widths[i]) // 2, 5 + i * 12), l, font=font, fill=1)
    worn = blobs(r, W, H, 5, 8, 18)
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); px = im.load(); m = mask.load()
    for y in range(H):
        for x in range(W):
            if m[x, y] and r.random() > .06 + worn(x, y) * .38: px[x, y] = STAMP
    im.save(OUT / 'stamp.png', optimize=True)

if __name__ == '__main__':
    card(); stamp()   # the wall is now drawn wallpaper: tools/build_chrome.py
    for n in ('card', 'stamp'): print(n, Image.open(OUT / f'{n}.png').size, (OUT / f'{n}.png').stat().st_size, 'bytes')
