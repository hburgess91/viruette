"""Write site/static/viz/index.json: for every public audio file, what its visualizer is made of.
   key (audio file name) -> {t: title, g: group, y: year, look: [verses, choruses], pal: [6 colours, dark to light],
                             art: picture, pics: [band photographs from around then]}
Run after publishing: python3 tools/viz_index.py"""
import json, os, hashlib
from PIL import Image
ROOT = os.path.join(os.path.dirname(__file__), '..')
S = os.path.join(ROOT, 'site', 'static')
A = json.load(open(os.path.join(ROOT, 'snapshot/data/archive.json')))['records']
C = json.load(open(os.path.join(ROOT, 'snapshot/data/cutting-room.json')))
by = lambda k: {x['uid']: x for x in A[k]}
photos, shoots, releases = by('photos'), by('shoots'), by('releases')
def small(url):
    if not url: return None
    p = url.replace('.jpg', '-480.jpg')
    return '/' + (p if os.path.exists(os.path.join(S, p)) else url)
def year(v): return (v or {}).get('value', '')[:4] or None
# looks, by where a song comes from: verses draw from the first list, choruses from the second
FLAVOUR = {
    'meridian': (['teletext', 'tube', 'vhs'], ['demo', 'saver', 'tube']),
    'lacuna': (['xerox', 'film'], ['film', 'vhs', 'xerox']),
    'aspic': (['camcorder', 'xerox', 'vhs'], ['vhs', 'demo', 'film']),
    'singles': (['vhs', 'tube', 'camcorder', 'teletext'], ['saver', 'demo', 'film', 'vhs']),
    'before': (['camcorder', 'vhs'], ['vhs', 'film', 'saver']),
}
WORLD = {'MERIDIAN': 'windows', 'MERIDIAN sessions': 'windows', 'Your Lacuna': 'lacuna', 'Your Lacuna sessions': 'lacuna',
         'Waylaid in Aspic': 'aspic', 'Viruette': 'showroom', 'Call Me Annabel': 'annabel', 'TEMPER TEMPER': 'warp',
         'DEADTOOTH': 'warp', 'Post Meridian': 'sketch', None: 'tape'}


def flavour(title):
    t = (title or '').lower()
    if 'meridian' in t or 'later' in t: return 'meridian'
    if 'lacuna' in t: return 'lacuna'
    if 'aspic' in t or 'waylaid' in t: return 'aspic'
    if 'before' in t: return 'before'
    return 'singles'
def pick(key, opts, avoid=None):
    h = int(hashlib.sha1(key.encode()).hexdigest(), 16)
    o = [x for x in opts if x != avoid] or opts
    return o[h % len(o)]
_pal = {}
def palette(path):
    if path in _pal: return _pal[path]
    try:
        im = Image.open(os.path.join(S, path.lstrip('/'))).convert('RGB'); im.thumbnail((96, 96))
        q = im.quantize(6, method=Image.Quantize.MEDIANCUT).convert('RGB')
        cols = sorted({c for _, c in q.getcolors(10000)}, key=lambda c: 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2])
        out = ['#%02x%02x%02x' % c for c in cols][:6]
    except Exception:
        out = []
    while len(out) < 6: out.append(['#14100c', '#2b3a3a', '#5d7a72', '#a9bfb9', '#e9c46a', '#fbf7ec'][len(out)])
    _pal[path] = out; return out
# band photographs by year
shot_year = {}
for p in photos.values():
    sh = shoots.get((p.get('shoot') or {}).get('uid'))
    if not sh or not p.get('image'): continue
    y = year(sh.get('dated'))
    if y: shot_year.setdefault(int(y), []).append(small(p['image']['url']))
def pics(key, y):
    if not shot_year: return []
    y = int(y) if y else max(shot_year)
    near = sorted(shot_year, key=lambda k: (abs(k - y), -k))
    pool = [u for k in near[:2] for u in shot_year[k]]
    h = int(hashlib.sha1(key.encode()).hexdigest(), 16)
    return [pool[(h + i * 7919) % len(pool)] for i in range(min(8, len(pool)))]
def art_of(rel):
    ph = photos.get(((rel or {}).get('artwork') or {}).get('uid'))
    return small(ph['image']['url']) if ph and ph.get('image') else None

out = {}
rel_of = {}
for t in A['tracks']:
    r = releases.get((t.get('release') or {}).get('uid'))
    if r and t.get('recording'): rel_of.setdefault(t['recording']['uid'], r)
for rec in A['recordings']:
    if not rec.get('audio'): continue
    key = os.path.splitext(os.path.basename(rec['audio']['url']))[0]
    r = rel_of.get(rec['uid'])
    fl = flavour(r['title'] if r else 'single')
    v = pick(key, FLAVOUR[fl][0]); c = pick(key[::-1], FLAVOUR[fl][1], v)
    art = art_of(r)
    y = year((r or {}).get('issued'))
    out[key] = {'t': rec['displayTitle'], 'g': (r or {}).get('title'), 'y': y, 'look': [v, c], 'pal': palette(art) if art else palette('/art/eras/before.png'), 'art': art, 'pics': pics(key, y)}
    out[key]['world'] = WORLD.get(out[key]['g'], 'tape')
eras = {e['key']: e for e in C['eras']}
crel = {r['key']: r for r in C['releases']} if isinstance(C['releases'], list) else C['releases']
for s in C['songs']:
    era = eras.get(s.get('era') or '')
    rel = crel.get(s.get('release') or '') if s.get('release') else None
    fl = 'before' if s['shelf'] == 'before' else flavour((era or {}).get('label') or (rel or {}).get('title') or 'single')
    art = ('/' + rel['art']['url']) if rel and rel.get('art') else f"/art/eras/{s.get('era') or 'before'}.png"
    if not os.path.exists(os.path.join(S, art.lstrip('/'))): art = '/art/eras/before.png'
    for v in s['versions']:
        key = os.path.splitext(os.path.basename(v['url']))[0]
        a = pick(key, FLAVOUR[fl][0]); b = pick(key[::-1], FLAVOUR[fl][1], a)
        y = (v.get('date') or '')[:4] or (s.get('years') or [None])[0]
        out[key] = {'t': s['title'], 'g': (era or {}).get('label') or (rel or {}).get('title'), 'y': y, 'look': [a, b], 'pal': palette(art), 'art': art, 'pics': pics(key, y)}
        # a demo gets one of four themes, fixed to it: its era's own world (twice as likely), the bedroom four-track,
        # the notebook, or the home video; the last three colour themselves by the era
        own = WORLD.get(out[key]['g'], 'tape')
        single = out[key]['g'] in ('Viruette', 'Call Me Annabel', 'TEMPER TEMPER', 'DEADTOOTH')  # a single keeps its own world
        out[key]['world'] = own if single else pick(key + ':world', [own, own] + [w for w in ('tape', 'sketch', 'homevideo') if w != own])
have = {os.path.splitext(f)[0] for f in os.listdir(os.path.join(S, 'viz')) if f != 'index.json'}
json.dump(out, open(os.path.join(S, 'viz', 'index.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
from collections import Counter
print(Counter(x['world'] for x in out.values())); print(len(out), 'songs;', len(set(out) - have), 'without analysis;', Counter(x['look'][0] for x in out.values()), Counter(x['look'][1] for x in out.values()))
