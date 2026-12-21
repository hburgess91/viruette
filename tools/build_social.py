"""Pixel marks for the band's outside links, in each service's own colours (the owner's choice).
The shapes follow each service's own mark; '#' is the mark's colour, 'o' its inner detail.  python3 tools/build_social.py"""
import os
from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), '..', 'site', 'static', 'art', 'social')
SHADOW = (26, 16, 12, 200)
G = {
 'bandcamp': ['...............'] * 4 + ['.....##########', '....##########.', '...##########..', '..##########...', '.##########....', '##########.....'] + ['...............'] * 5,
 'spotify': ['.....#####.....', '...#########...', '..###########..', '.###ooooooo###.', '.##ooooooooo##.', '##oo#######oo##', '###############',
             '#####ooooo#####', '####ooooooo####', '###o#######o###', '###############', '.####ooooo####.', '..##o#####o##..', '...#########...', '.....#####.....'],
 'youtube': ['...............'] * 2 + ['.#############.', '###############', '######o########', '######oo#######', '######ooo######', '######oooo#####',
             '######ooo######', '######oo#######', '######o########', '###############', '.#############.'] + ['...............'] * 2,
 'list': ['...............'] * 3 + ['###############', '#o###########o#', '##o#########o##', '###o#######o###', '####o#####o####', '#####o###o#####',
          '######ooo######', '###############', '###############', '###############', '###############'] + ['...............'],
 'instagram': ['..###########..', '.#############.', '##...........##', '##.........#.##', '##....###....##', '##...#####...##', '##..##...##..##',
               '##..##...##..##', '##..##...##..##', '##...#####...##', '##....###....##', '##...........##', '##...........##', '.#############.', '..###########..'],
}
BANDCAMP, SPOTIFY, YOUTUBE = (29, 160, 195, 255), (30, 215, 96, 255), (255, 0, 0, 255)
BLACK, WHITE = (18, 18, 18, 255), (255, 255, 255, 255)
PAPER, INK = (236, 224, 192, 255), (92, 58, 40, 255)
IG = [(254, 218, 117), (250, 126, 30), (214, 41, 118), (150, 47, 191), (79, 91, 213)]   # Instagram's gradient, lower left to upper right

def ink(name, x, y, c):
    if name == 'bandcamp': return BANDCAMP
    if name == 'spotify': return SPOTIFY if c == '#' else BLACK
    if name == 'youtube': return YOUTUBE if c == '#' else WHITE
    if name == 'list': return PAPER if c == '#' else INK   # the mailing list: the site's own paper and ink
    t = min(max((x + (14 - y)) / 28, 0), 1) * (len(IG) - 1); i = min(int(t), len(IG) - 2); f = t - i
    return tuple(round(IG[i][k] + (IG[i + 1][k] - IG[i][k]) * f) for k in range(3)) + (255,)

for f in os.listdir(OUT):
    if f.endswith('_lit.png'): os.remove(os.path.join(OUT, f))
for name, rows in G.items():
    assert len(rows) == 15 and all(len(r) == 15 for r in rows), name
    im = Image.new('RGBA', (15, 16), (0, 0, 0, 0))
    on = {(x, y): c for y, r in enumerate(rows) for x, c in enumerate(r) if c != '.'}
    for (x, y) in on:
        if (x, y + 1) not in on: im.putpixel((x, y + 1), SHADOW)   # a pressed-in shadow under the mark
    for (x, y), c in on.items(): im.putpixel((x, y), ink(name, x, y, c))
    im.save(os.path.join(OUT, f'{name}.png'), optimize=True)
print('ok')
