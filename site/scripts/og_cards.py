"""Link-preview cards (1200x630) made at build time from the approved snapshot, into static/media/og/ (not committed).

    python3 scripts/og_cards.py <snapshot dir> <static dir>

default.png: the bust at its window beside the lettering. <release slug>.png: that record's cover beside the lettering.
"""
import json, os, sys
from PIL import Image

snap, static = sys.argv[1], sys.argv[2]
art, out = os.path.join(static, 'art'), os.path.join(static, 'media', 'og')
os.makedirs(out, exist_ok=True)
W, H = 1200, 630


def ground():
    tile = Image.open(os.path.join(art, 'ui', 'wallpaper.png')).convert('RGB')
    tile = tile.resize((tile.width * 2, tile.height * 2), Image.NEAREST)
    im = Image.new('RGB', (W, H))
    for x in range(0, W, tile.width):
        for y in range(0, H, tile.height):
            im.paste(tile, (x, y))
    shade = Image.new('RGBA', (W, H), (14, 27, 29, 110))
    return Image.alpha_composite(im.convert('RGBA'), shade)


def lettering(im, box):
    logo = Image.open(os.path.join(art, 'logo', 'logo.png')).convert('RGBA')
    k = max(1, min(box[2] // logo.width, box[3] // logo.height))
    logo = logo.resize((logo.width * k, logo.height * k), Image.NEAREST)
    im.alpha_composite(logo, (box[0] + (box[2] - logo.width) // 2, box[1] + (box[3] - logo.height) // 2))


def framed(im, pic, at, size):
    pic = pic.convert('RGBA')
    pic = pic.resize(size, Image.NEAREST if max(pic.size) <= size[0] // 2 else Image.LANCZOS)
    shadow = Image.new('RGBA', (size[0] + 8, size[1] + 8), (0, 0, 0, 255))
    im.alpha_composite(Image.new('RGBA', (size[0], size[1]), (0, 0, 0, 140)), (at[0] + 12, at[1] + 12))
    im.alpha_composite(shadow, (at[0] - 4, at[1] - 4))
    im.alpha_composite(pic, at)


card = ground()
bust = Image.open(os.path.join(art, 'hero', 'bust.png')).convert('RGBA')
k = 2
bust = bust.resize((bust.width * k, bust.height * k), Image.NEAREST)
card.alpha_composite(bust, (120, (H - bust.height) // 2))
lettering(card, (600, 140, 520, 350))
card.convert('RGB').save(os.path.join(out, 'default.png'), optimize=True)

data = json.load(open(os.path.join(snap, 'data', 'archive.json')))
records = data['records']
photos = {p['uid']: p for p in records.get('photos', [])}
made = 1
for r in records.get('releases', []):
    p = photos.get((r.get('artwork') or {}).get('uid'))
    src = p and p.get('image') and os.path.join(snap, p['image']['url'])
    if not src or not os.path.exists(src) or not r.get('slug'):
        continue
    card = ground()
    framed(card, Image.open(src), (90, 75), (480, 480))
    lettering(card, (640, 140, 500, 350))
    card.convert('RGB').save(os.path.join(out, f"{r['slug']}.png"), optimize=True)
    made += 1
print(f'og: {made} link-preview cards')
