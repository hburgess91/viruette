// Film a song's picture from the Watch screen as a vertical clip, frame by frame against a stopped clock, with its audio.
//   node tools/clip.cjs <key> <out.mp4> [--at auto|<seconds>] [--len <seconds>] [--canvas] [--plain] [--base http://localhost:4181]
// --at auto (the default) opens two bars before the loudest chorus and runs to its end (15 to 30 seconds).
// --canvas makes a silent loop of at most 8 seconds with no lettering, the shape Spotify asks for a Canvas.
// --plain leaves the band's lettering and the song's title off.
// Needs the built site served locally (node tools/serve_build.cjs site/build 4181) and ffmpeg.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2), flag = (n) => args.includes('--' + n), opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const [key, out] = args; if (!key || !out) { console.error('usage: node tools/clip.cjs <key> <out.mp4> [--at auto|s] [--len s] [--canvas] [--plain]'); process.exit(2); }
const base = opt('base', 'http://localhost:4181'), canvas = flag('canvas'), FPS = 30, PRE = 4;
const site = path.join(__dirname, '../site');
const a = JSON.parse(fs.readFileSync(path.join(site, `static/viz/${key}.json`)));
const meta = JSON.parse(fs.readFileSync(path.join(site, 'static/viz/index.json')))[key];
const audio = ['mp3', 'm4a'].map((x) => path.join(site, `static/media/audio/${key}.${x}`)).find((f) => fs.existsSync(f));
// where to open: two bars before the loudest chorus, on a beat
const beatAt = (t) => a.b.reduce((best, b) => (Math.abs(b - t) < Math.abs(best - t) ? b : best), a.b[0] ?? 0);
const ch = a.s.filter((s) => s[2] === 'chorus' || s[2] === 'peak').sort((x, y) => (y[3] ?? 0) - (x[3] ?? 0) || x[0] - y[0])[0] ?? a.s[Math.floor(a.s.length / 2)];
const spb = 60 / (a.bpm || 120);
let start, len;
if (canvas) { start = beatAt(ch[0]); len = Math.min(8, Math.max(4, Math.floor(7.9 / (spb * 4)) * spb * 4)); }
else { start = Math.max(0, beatAt(ch[0] - spb * 8)); len = Math.min(30, Math.max(15, beatAt(ch[1]) - start)); }
if (opt('at', 'auto') !== 'auto') start = +opt('at');
if (opt('len')) len = +opt('len');
len = Math.min(len, a.d - start - 0.2);
(async () => {
	const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
	const c = await b.newContext({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 2 });
	const p = await c.newPage();
	// the clock is stopped before the page loads, so every frame is drawn at a time this script chooses
	await p.clock.install({ time: new Date('2026-01-01T12:00:00Z') });
	await p.clock.pauseAt(new Date('2026-01-01T12:00:01Z'));
	await p.goto(`${base}/?viz=${key}&t=${Math.max(0, start - PRE)}&ch=0`);
	for (let i = 0; i < 300; i++) { if (await p.evaluate(() => document.documentElement.dataset.vizReady === '1')) break; await new Promise((r) => setTimeout(r, 200)); await p.clock.runFor(50); }
	if (!(await p.evaluate(() => document.documentElement.dataset.vizReady === '1'))) { console.error('the picture never came up'); process.exit(1); }
	await p.addStyleTag({ content: `.watch-close, .watch-bar, .consent, [class*=consent] { display: none !important; }
		.clip-mark { position: fixed; left: 0; right: 0; z-index: 200; display: grid; justify-items: center; pointer-events: none; }
		.clip-logo { top: 13%; } .clip-logo img { width: 150px; image-rendering: pixelated; filter: drop-shadow(2px 0 0 #14110d) drop-shadow(-2px 0 0 #14110d) drop-shadow(0 2px 0 #14110d) drop-shadow(0 -2px 0 #14110d); }
		.clip-title { bottom: 37%; } .clip-title span { font: 17px/1.2 "Viruette Typed", "Special Elite", monospace; letter-spacing: .08em; color: #fbf7ec; background: rgba(0,0,0,.72); padding: 6px 12px 5px; }` });
	if (!canvas && !flag('plain')) await p.evaluate((title) => {
		const mk = (cls, node) => { const d = document.createElement('div'); d.className = 'clip-mark ' + cls; d.append(node); document.body.append(d); };
		const i = new Image(); i.src = '/art/logo/logo.png'; mk('clip-logo', i);
		const s = document.createElement('span'); s.textContent = title; mk('clip-title', s);
		return Promise.all([i.decode().catch(() => {}), document.fonts.ready]);
	}, meta.t);
	// the page draws once per filmed frame, not twice: its frame callback is put on the stopped clock at the film's rate
	await p.evaluate((ms) => { window.requestAnimationFrame = (cb) => window.setTimeout(() => cb(performance.now()), ms); }, 1000 / FPS);
	// run up to the opening so the picture's slow parts have settled, then one picture per frame
	const since = Math.max(0, start - PRE); await p.clock.runFor(Math.round((start - since) * 1000));
	const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', 'pipe:0',
		...(canvas || !audio ? [] : ['-ss', start.toFixed(3), '-t', len.toFixed(3), '-i', audio, '-af', `afade=t=in:d=0.25,afade=t=out:st=${(len - 0.6).toFixed(2)}:d=0.6`, '-c:a', 'aac', '-b:a', '256k']),
		'-vf', 'scale=1080:1920:flags=neighbor,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', canvas ? '23' : '22', '-maxrate', canvas ? '6M' : '9M', '-bufsize', '24M', '-r', String(FPS), '-movflags', '+faststart', '-shortest', out], { stdio: ['pipe', 'inherit', 'inherit'] });
	const n = Math.round(len * FPS), step = 1000 / FPS; let owed = 0;
	for (let i = 0; i < n; i++) {
		const shot = await p.screenshot({ type: 'jpeg', quality: 96 });
		if (!ff.stdin.write(shot)) await new Promise((r) => ff.stdin.once('drain', r));
		owed += step; const ms = Math.floor(owed); owed -= ms; await p.clock.runFor(ms);
	}
	ff.stdin.end(); await new Promise((r) => ff.on('close', r)); await b.close();
	console.log(`${out}: ${meta.t}, from ${start.toFixed(1)}s for ${len.toFixed(1)}s, ${n} frames${canvas ? ', silent loop' : audio ? '' : ', NO AUDIO FOUND'}`);
})();
