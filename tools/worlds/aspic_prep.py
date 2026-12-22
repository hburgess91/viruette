#!/usr/bin/env python3
"""ASPIC world: turn the generated art into what site/static/art/worlds/aspic/ serves.

  python3 tools/worlds/aspic_prep.py

- rooms: the picture, and a copy of only what stands in front of the people (counter, table, chairs) so patrons can
  stand behind it. The bar and the street come with their hanging lamps and sign painted out (inpainted), so the
  world can swing its own.
- sprites: patrons (still poses and beat loops), lamps, the street sign, the little aspic moulds. No figure holding an
  instrument is ever packed (the generated fiddler hare is left out; the hares used were made holding a glass).
Everything is saved as indexed PNG (the art already holds to the world's 14 colours).
"""
import os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RAW = os.path.join(ROOT, 'art/raw/worlds/aspic'); OUT = os.path.join(ROOT, 'site/static/art/worlds/aspic')


def raw(n, v=0): return os.path.join(RAW, f'{n}.png' if v == 0 else f'{n}.{v}.png')
def has(n, v=0): return os.path.exists(raw(n, v))
def rgba(p): return Image.open(p).convert('RGBA')


def save(im, name):
    """Indexed when it fits in 255 colours (plus clear), which every piece here does."""
    im = im.convert('RGBA'); a = np.array(im)
    a[a[..., 3] < 128] = 0; a[a[..., 3] >= 128, 3] = 255
    im = Image.fromarray(a, 'RGBA')
    cols = im.getcolors(256)
    if cols is not None:
        q = im.quantize(colors=len(cols), method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
        # quantize can merge the clear colour with a dark one: keep alpha exact via a transparency index
        pal_im = Image.new('P', im.size); pal = []; lut = {}
        px = list(im.getdata()); idx = []
        for p in px:
            k = p if p[3] else (0, 0, 0, 0)
            if k not in lut: lut[k] = len(lut); pal += list(k[:3])
            idx.append(lut[k])
        pal_im.putdata(idx); pal_im.putpalette(pal + [0] * (768 - len(pal)))
        clear = lut.get((0, 0, 0, 0))
        if clear is not None: pal_im.save(os.path.join(OUT, name), optimize=True, transparency=clear)
        else: pal_im.save(os.path.join(OUT, name), optimize=True)
    else:
        im.save(os.path.join(OUT, name), optimize=True)


def front(src, polys, rects=(), name=None):
    """Only what lies inside the polygons/rects: the things that stand in front of the patrons."""
    im = rgba(src); m = Image.new('L', im.size, 0); d = ImageDraw.Draw(m)
    for p in polys: d.polygon(p, fill=255)
    for r in rects: d.rectangle(r, fill=255)
    out = Image.new('RGBA', im.size, (0, 0, 0, 0)); out.paste(im, (0, 0), m)
    save(out, name)


def trim_h(ims):
    """Frames cropped to the union of what they show (keeps a common anchor: bottom-centre)."""
    box = None
    for im in ims:
        b = im.getbbox()
        if b: box = b if box is None else (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
    if box is None: return ims
    # keep it symmetric about the canvas centre, so flipping a sprite keeps its feet in place
    w = ims[0].width; half = max(w // 2 - box[0], box[2] - w // 2)
    x0, x1 = max(0, w // 2 - half), min(w, w // 2 + half)
    return [im.crop((x0, box[1], x1, ims[0].height)) for im in ims]


def strip(files, name, trim=True):
    files = [f for f in files if os.path.exists(f)]
    if not files: return 0
    ims = [rgba(f) for f in files]
    if trim: ims = trim_h(ims)
    w, h = ims[0].size; s = Image.new('RGBA', (w * len(ims), h))
    for i, im in enumerate(ims): s.paste(im, (i * w, 0))
    save(s, name); return len(ims)


def anim(n, frames=range(0, 8)):
    return [raw(n, v) for v in frames]


def cut_sign():
    """The sign board from the original street (dark shield with its rim), to swing on its own."""
    a = np.array(rgba(raw('bg_street')))
    box = (306, 104, 376, 184)
    sub = a[box[1]:box[3], box[0]:box[2], :3].astype(int)
    dark = sub.sum(2) < 120
    lab, n = ndimage.label(dark); big = np.argmax(np.bincount(lab.ravel())[1:]) + 1
    m = ndimage.binary_dilation(lab == big, iterations=2)
    m = ndimage.binary_fill_holes(m)
    out = np.zeros((box[3] - box[1], box[2] - box[0], 4), np.uint8); out[m] = a[box[1]:box[3], box[0]:box[2]][m]
    save(Image.fromarray(out, 'RGBA').crop(Image.fromarray(out, 'RGBA').getbbox()), 'sign.png')


def main():
    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT): os.remove(os.path.join(OUT, f))
    # the bar, its lamps painted out; in front of the barkeep: the counter, stools, crates and the barrel
    bar = raw('bg_bar_clean') if has('bg_bar_clean') else raw('bg_bar')
    save(rgba(bar), 'bar.png')
    front(bar, [[(0, 337), (330, 335), (372, 340), (398, 352), (398, 512), (0, 512)],
                [(330, 398), (432, 398), (432, 430), (512, 428), (512, 512), (330, 512)]], name='bar_front.png')
    # the street, sign and lantern painted out
    st = raw('bg_street_clean') if has('bg_street_clean') else raw('bg_street')
    save(rgba(st), 'street.png'); cut_sign()
    # the booth: the table, its mugs and candle, and the two near chairs stand in front
    if has('bg_booth'):
        save(rgba(raw('bg_booth')), 'booth.png')
        front(raw('bg_booth'), [[(98, 255), (172, 255), (190, 243), (345, 243), (360, 252), (365, 268), (450, 268), (450, 512), (98, 512)]],
              [(268, 184, 300, 243)], name='booth_front.png')
    for n in ('bg_floor', 'bg_window', 'bg_yard'):
        if has(n): save(rgba(raw(n)), n[3:] + '.png')
    if has('bg_window'):
        # the bay window's leading and frames, kept apart so shadows can dance on the glowing panes behind them
        a = np.array(rgba(raw('bg_window'))); rgb = a[..., :3].astype(int)
        lum = rgb @ np.array([0.3, 0.59, 0.11])
        glass = (lum > 140) & (rgb[..., 0] > rgb[..., 2] + 25)
        box = np.zeros(glass.shape, bool); box[146:306, 130:352] = True
        glass = glass & box
        bars = box & ~glass
        out = np.zeros_like(a); out[bars] = a[bars]
        save(Image.fromarray(out, 'RGBA'), 'window_bars.png')
    # the rework's places: kitchen, cellar, card table, hearth, guest room, canal, the taps, the back alley
    for n in ('kitchen', 'cellar', 'cards', 'hearth', 'room', 'canal', 'taps', 'alley'):
        if has('bg_' + n): save(rgba(raw('bg_' + n)), n + '.png')
    # sprites
    print('lamps', strip([raw('lamp', v) for v in (1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15)], 'lamps.png', trim=False))
    A = {
        'horse_drink': anim('anim_horse_drink', range(0, 9)), 'horse_sway': anim('anim_horse_sway'),
        'bird_drink': anim('anim_bird_drink', range(0, 9)),
        'bull_argue': anim('anim_bull_argue'), 'bull_laugh': anim('anim_bull_laugh'),
        'pig_wipe': anim('anim_pig_wipe'), 'pig_toast': anim('anim_pig_toast'),
        'hare_drink': anim('anim_hare_drink', range(0, 9)),
        'walk': anim('anim_walker_walk'),
    }
    for k, fs in A.items():
        if all(os.path.exists(f) for f in fs): print(k, strip(fs, f'p_{k}.png'))
        else: print(k, 'missing')
    # still poses (no hare with a fiddle: pat_rabbit is never used; and since the rework nobody dances, so the dancing
    # loops and poses of the dog, the fox, the couple and the bird are left out)
    for k in ('pat_hare', 'pat_cat', 'pat_goat', 'pat_owl', 'pat_argue', 'pat_walker', 'pat_horse', 'pat_bull', 'pat_pig'):
        if has(k): print(k, strip([raw(k, v) for v in range(4)], f's_{k[4:]}.png'))
    # aspic moulds (whole jellies) and loose bits (peas, parsley) for the jelly layer
    if has('bits'):
        print('moulds', strip([raw('bits', v) for v in (0, 1, 4, 5, 7, 8, 9, 10, 12, 13, 15, 18, 20, 21, 24, 25, 32, 33, 39, 41, 44, 48, 55, 56)], 'moulds.png', trim=False))
        print('loose', strip([raw('bits', v) for v in (2, 3, 16)], 'loose.png', trim=False))
    tot = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
    print('total', tot // 1024, 'KB')


if __name__ == '__main__':
    main()
