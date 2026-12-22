#!/usr/bin/env python3
"""ANNABEL world: turn the generated art into what site/static/art/worlds/annabel/ serves.

  python3 tools/worlds/annabel_prep.py

- thirteen places: five at one table at night (the table, its hand painted out so the world brings its own; a candle
  close up; the window; the mirror; the glass), darkened by the world and lit again by candlelight; and eight rooms of
  the house painted already candlelit (desk, mantel, stair, bed, glasshouse, dining table, garden pond, hall).
- the hand: reaching (closing on nothing), curling, resting, holding the glass. Moths: three wingbeat loops, small
  ones for the swarm and big ones for close-ups.
"""
import os
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RAW = os.path.join(ROOT, 'art/raw/worlds/annabel'); OUT = os.path.join(ROOT, 'site/static/art/worlds/annabel')
import importlib.util
spec = importlib.util.spec_from_file_location('aspic_prep', os.path.join(os.path.dirname(__file__), 'aspic_prep.py'))
AP = importlib.util.module_from_spec(spec); spec.loader.exec_module(AP)
AP.OUT = OUT  # share the indexed-PNG saver and strip packer


def raw(n, v=0): return os.path.join(RAW, f'{n}.png' if v == 0 else f'{n}.{v}.png')


def main():
    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT): os.remove(os.path.join(OUT, f))
    src = raw('bg_table_clean') if os.path.exists(raw('bg_table_clean')) else raw('bg_table')
    AP.save(AP.rgba(src), 'table.png')
    for n in ('candle', 'window', 'mirror', 'glass'):
        im = AP.rgba(raw('bg_' + n))
        if n == 'candle':
            # the wax's cold highlights would turn mint in the world's palette: warm them to cream
            a = np.array(im); rgb = a[..., :3].astype(int)
            cold = (rgb[..., 2] > rgb[..., 0]) & (rgb.sum(2) > 300)
            a[cold, :3] = (246, 220, 152)
            im = Image.fromarray(a, 'RGBA')
        AP.save(im, n + '.png')
    # the rest of the house (the rework): painted already candlelit, so they need less darkening
    for n, name in [('desk', 'desk'), ('mantel', 'mantel'), ('stair', 'stair'), ('bed', 'bed'), ('conservatory', 'glasshouse'), ('dining', 'dining'), ('garden', 'garden'), ('hall', 'hall')]:
        if os.path.exists(raw('bg_' + n)): AP.save(AP.rgba(raw('bg_' + n)), name + '.png')
    print('reach', AP.strip([raw('anim_hand_reach', v) for v in range(9)], 'hand_reach.png', trim=False))
    print('curl', AP.strip([raw('anim_hand_curl', v) for v in range(9)], 'hand_curl.png', trim=False))
    print('rest', AP.strip([raw('hand_rest', v) for v in range(4)], 'hand_rest.png', trim=False))
    print('hold', AP.strip([raw('hand_glass', v) for v in range(4)], 'hand_glass.png', trim=False))
    for k in 'abc':
        if os.path.exists(raw(f'anim_moth_{k}')): print('moth', k, AP.strip([raw(f'anim_moth_{k}', v) for v in range(7)], f'flap_{k}.png', trim=False))
    print('moths', AP.strip([raw('moth', v) for v in (0, 1, 2, 3, 5, 6, 9, 10, 12, 16, 21, 26, 29, 34, 40, 46)], 'moths.png', trim=False))
    if os.path.exists(raw('moth_big')): print('big', AP.strip([raw('moth_big', v) for v in range(16)], 'moth_big.png', trim=False))
    tot = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
    print('total', tot // 1024, 'KB')


if __name__ == '__main__':
    main()
