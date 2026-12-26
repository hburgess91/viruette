// List which scene of its world a song's picture shows at each moment.
//   node tools/shotmap.cjs <key> [--v <variant> | --vs <first>-<last>] [--from <s>] [--to <s>] [--step 0.5] [--shots <dir>] [--base http://localhost:4181]
// Prints one JSON line per version: { key, v, d, cuts: [[seconds, scene], ...] }. --vs looks at a run of versions (0 to 999) of the
// song's world, to find one that opens a clip on a chosen scene. With --shots, saves one small picture of each scene once it has settled.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const key = args[0], base = opt('base', 'http://localhost:4181'), step = +opt('step', 0.5), dir = opt('shots');
const a = JSON.parse(fs.readFileSync(path.join(__dirname, `../site/static/viz/${key}.json`)));
const from = +opt('from', 0), to = Math.min(+opt('to', a.d), a.d - 0.5);
const vs = opt('vs') ? (([x, y]) => Array.from({ length: y - x + 1 }, (_, i) => x + i))(opt('vs').split('-').map(Number)) : [opt('v') ?? null];
(async () => {
	const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
	const c = await b.newContext({ viewport: { width: 270, height: 480 }, deviceScaleFactor: 1 });
	for (const v of vs) {
		const p = await c.newPage();
		await p.clock.install({ time: new Date('2026-01-01T12:00:00Z') }); await p.clock.pauseAt(new Date('2026-01-01T12:00:01Z'));
		await p.goto(`${base}/?viz=${key}&t=${Math.max(0, from - 1)}&ch=0${v != null ? '&v=' + v : ''}`);
		for (let i = 0; i < 300; i++) { if (await p.evaluate(() => document.documentElement.dataset.vizReady === '1')) break; await new Promise((r) => setTimeout(r, 100)); await p.clock.runFor(50); }
		await p.addStyleTag({ content: '.watch-close, .watch-bar, .consent, [class*=consent] { display: none !important; }' });
		await p.evaluate((ms) => { window.requestAnimationFrame = (cb) => window.setTimeout(() => cb(performance.now()), ms); }, step * 500);
		const cuts = []; let last = null, age = 0; const seen = new Set();
		for (let t = Math.max(0, from - 1); t < to; t += step) {
			await p.clock.runFor(step * 1000);
			const s = await p.evaluate(() => document.documentElement.dataset.vizShot || '');
			if (s !== last) { cuts.push([+(t + step).toFixed(2), s]); last = s; age = 0; } else age += step;
			if (dir && s && !seen.has(s) && age >= 1.5) { seen.add(s); await p.screenshot({ path: path.join(dir, `${s}.png`) }); }
		}
		await p.close(); console.log(JSON.stringify({ key, v, d: a.d, cuts }));
	}
	await b.close();
})();
