// Film a whole song in one world and measure it: node tools/world_film.cjs <key> <world> <frames> <out.png> [base] [extra query]
// Prints, per frame, its time, brightness and which shot it belongs to (frames whose small grey thumbnails match closely
// are one shot, unless the world names its shots with post.shot, which is then used), then: distinct shots, the longest run of frames on one shot, and the frames too dark or too empty to show.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const [key, world, n, out, base = 'http://localhost:4180', extra = ''] = process.argv.slice(2);
(async () => {
	const a = JSON.parse(fs.readFileSync(path.join(__dirname, `../site/static/viz/${key}.json`)));
	const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
	const c = await b.newContext({ viewport: { width: 640, height: 360 } }); const shots = [];
	for (let i = 0; i < +n; i++) {
		const t = Math.round(2 + (a.d - 4) * i / (+n - 1)); const p = await c.newPage();
		await p.goto(`${base}/?viz=${key}&t=${t}&ch=0&world=${world}${extra ? '&' + extra : ''}`);
		await p.waitForFunction(() => document.documentElement.dataset.vizReady === '1', null, { timeout: 30000 }).catch(() => {});
		await p.waitForTimeout(900);
		await p.evaluate(() => document.querySelectorAll('.watch-close, .watch-bar').forEach((e) => (e.style.display = 'none')));
		const name = await p.evaluate(() => document.documentElement.dataset.vizShot ?? '');
		const f = `${out}.${i}.png`; await p.screenshot({ path: f }); shots.push(`${t}|${f}|${name}`); await p.close();
	}
	await b.close();
	const report = execFileSync('python3', ['-I', '-c', `
import sys, os
from PIL import Image, ImageDraw, ImageStat
rows=[l.split('|') for l in sys.argv[2:]]
fs=[(t,f) for t,f,_ in rows]; names=[nm for _,_,nm in rows]
ims=[Image.open(f).convert('RGB') for t,f in fs]
thumbs=[im.convert('L').resize((32,18)) for im in ims]
def diff(a,b): return sum(abs(x-y) for x,y in zip(a.getdata(),b.getdata()))/len(a.getdata())
# one shot = a frame within 22 grey levels (mean abs) of an earlier frame of that shot
shot=[]; reps=[]
for th in thumbs:
    for k,r in enumerate(reps):
        if diff(th,r)<22: shot.append(k); break
    else: reps.append(th); shot.append(len(reps)-1)
named=all(names)
if named:
    order=[]; [order.append(x) for x in names if x not in order]
    shot=[order.index(x) for x in names]; reps=order
lum=[ImageStat.Stat(im.convert('L')).mean[0] for im in ims]
spread=[ImageStat.Stat(im.convert('L')).stddev[0] for im in ims]
run=best=1
for i in range(1,len(shot)):
    run=run+1 if shot[i]==shot[i-1] else 1; best=max(best,run)
bad=[fs[i][0] for i in range(1,len(fs)-1) if lum[i]<18 or spread[i]<9]
cols=6; rows=(len(fs)+cols-1)//cols
o=Image.new('RGB',(cols*324,rows*184),(30,30,30)); d=ImageDraw.Draw(o)
for i,((t,f),im) in enumerate(zip(fs,ims)):
    o.paste(im.resize((320,180)),((i%cols)*324,(i//cols)*184))
    d.rectangle(((i%cols)*324,(i//cols)*184,(i%cols)*324+130,(i//cols)*184+13),fill=(0,0,0))
    d.text(((i%cols)*324+3,(i//cols)*184+2),f'{t}s ' + (names[i][:14] if named else f'shot {shot[i]}')+(' DARK' if fs[i][0] in bad else ''),fill=(255,255,0))
    os.remove(f)
o.save(sys.argv[1])
print('frames', len(fs), '| distinct shots', len(reps), '(named by the world)' if named else '(guessed from pixels: unreliable)', '| longest hold', best, 'frames (~%ds)' % round(best*(int(fs[-1][0])-int(fs[0][0]))/max(1,len(fs)-1)), '| dark or empty', bad)
`, out, ...shots]).toString();
	process.stdout.write(report); console.log('saved', out);
})();
