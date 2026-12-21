"""Pixel glyphs for the band's outside links, in the site palette (cream at rest, amber when lit).
The shapes follow each service's own mark, flat and single-colour.  python3 tools/build_social.py"""
import os
from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), '..', 'site', 'static', 'art', 'social')
CREAM, AMBER, SHADOW = (244, 233, 197, 255), (241, 201, 103, 255), (26, 16, 12, 200)
G = {
 'bandcamp': ['...............'] * 4 + ['.....##########', '....##########.', '...##########..', '..##########...', '.##########....', '##########.....'] + ['...............'] * 5,
 'spotify': ['.....#####.....', '...#########...', '..###########..', '.###.......###.', '.##.........##.', '##..#######..##', '###############',
             '#####.....#####', '####.......####', '###.#######.###', '###############', '.####.....####.', '..##.#####.##..', '...#########...', '.....#####.....'],
 'youtube': ['...............'] * 2 + ['.#############.', '###############', '######.########', '######..#######', '######...######', '######....#####',
             '######...######', '######..#######', '######.########', '###############', '.#############.'] + ['...............'] * 2,
 'instagram': ['..###########..', '.#############.', '##...........##', '##.........#.##', '##....###....##', '##...#####...##', '##..##...##..##',
               '##..##...##..##', '##..##...##..##', '##...#####...##', '##....###....##', '##...........##', '##...........##', '.#############.', '..###########..'],
}
for name, rows in G.items():
    assert len(rows) == 15 and all(len(r) == 15 for r in rows), name
    for tag, ink in (('', CREAM), ('_lit', AMBER)):
        im = Image.new('RGBA', (15, 16), (0, 0, 0, 0))
        on = {(x, y) for y, r in enumerate(rows) for x, c in enumerate(r) if c == '#'}
        for x, y in on:
            if (x, y + 1) not in on: im.putpixel((x, y + 1), SHADOW)   # a pressed-in shadow under each stroke
        for x, y in on: im.putpixel((x, y), ink)
        im.save(os.path.join(OUT, f'{name}{tag}.png'), optimize=True)
print('ok')
