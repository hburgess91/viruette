// Photograph a song's world at chosen moments, without playing it:
//   node tools/world_shots.cjs <recording key> <t,t,...> <out.png> [base] [ch] [extra query, e.g. v=3]
// A moment may carry its own query after '@': 35@v=3 is 35 s into the song's third version.
// Each moment is a fresh page opened at /?viz=<key>&t=<t>; the picture is taken 1.2 s later. Desktop row then phone row.
const { chromium, devices } = require('playwright');
const { execFileSync } = require('child_process');
const [key, times, out, base = 'http://localhost:4180', ch = '0', extra = ''] = process.argv.slice(2);
(async () => {
	const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
	const shots = [];
	for (const [name, opts] of [['desk', { viewport: { width: 960, height: 540 } }], ['phone', { ...devices['iPhone 13'] }]]) {
		const c = await b.newContext(opts);
		for (const t of times.split(',')) {
			const p = await c.newPage(); const errs = [];
			p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
			const [tt, q = ''] = t.split('@');
			await p.goto(`${base}/?viz=${key}&t=${tt}&ch=${ch}${extra ? '&' + extra : ''}${q ? '&' + q : ''}`);
			await p.waitForFunction(() => document.documentElement.dataset.vizReady === '1', null, { timeout: 20000 }).catch(() => errs.push('never ready'));
			await p.waitForTimeout(1200);
			const f = `${out}.${name}.${t}.png`; await p.screenshot({ path: f }); shots.push([name, t, f]);
			if (errs.length) console.log(name, t, errs.slice(0, 3).join(' | '));
			await p.close();
		}
		await c.close();
	}
	await b.close();
	execFileSync('python3', ['-I', '-c', `
import sys
from PIL import Image, ImageDraw
rows={}
for n,t,f in [l.split('|') for l in sys.argv[2:]]: rows.setdefault(n,[]).append((t,f))
D=[(t,Image.open(f).convert('RGB').resize((480,270))) for t,f in rows['desk']]; P=[(t,Image.open(f).convert('RGB').resize((180,390))) for t,f in rows['phone']]
W=max(len(D)*484,len(P)*184); s=Image.new('RGB',(W,270+390+8),(30,30,30)); d=ImageDraw.Draw(s)
for i,(t,im) in enumerate(D): s.paste(im,(i*484,0)); d.text((i*484+4,4),t+'s',fill=(255,255,0))
for i,(t,im) in enumerate(P): s.paste(im,(i*184,278)); d.text((i*184+4,282),t+'s',fill=(255,255,0))
s.save(sys.argv[1])`, out, ...shots.map((x) => x.join('|'))]);
	console.log('saved', out);
})();
