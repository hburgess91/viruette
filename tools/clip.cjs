// Film a song's picture from the Watch screen as a vertical clip, frame by frame against a stopped clock, with its audio.
//   node tools/clip.cjs <key> <out.mp4> [--at auto|<seconds>] [--len <seconds>] [--v <variant>] [--pickup <seconds>] [--gain <dB>] [--fade <in,out seconds>] [--hold <frames>] [--noblack] [--layout 1] [--canvas] [--plain] [--base http://localhost:4181]
// --at auto (the default) opens two bars before the loudest chorus and runs to its end (15 to 30 seconds).
// --canvas makes a silent loop of at most 8 seconds with no lettering, the shape Spotify asks for a Canvas.
// --plain leaves the band's lettering and the song's title off.
// --v films another version of the song's world (0 to 999): the same places in another order, to choose what the clip opens on (tools/shotmap.cjs lists them).
// --gain turns the sound up or down by a fixed amount; nothing is compressed or limited. --fade sets the fades at the two ends (default 0.03,0.12).
// --hold <frames> shows the frame after that many in place of the first ones, for a scene that comes in from black, so the clip never opens on a black frame.
// --noblack takes out the black frames some worlds cut through, for adverts: the frame after each stands in for them.
// --pickup <seconds> starts the sound that much before --at, for a word sung ahead of the bar line; the picture holds the opening scene through it
// and falls into step on the bar line, so no other scene flashes by first.
// --layout 1 is the first lettering (smaller title, higher logo); the default keeps both inside the safe area of a Reel or Story.
// Needs the built site served locally (node tools/serve_build.cjs site/build 4181) and ffmpeg.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2), flag = (n) => args.includes('--' + n), opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const [key, out] = args; if (!key || !out) { console.error('usage: node tools/clip.cjs <key> <out.mp4> [--at auto|s] [--len s] [--canvas] [--plain]'); process.exit(2); }
const base = opt('base', 'http://localhost:4181'), canvas = flag('canvas'), FPS = 30, PRE = 4;
const pickup = Math.max(0, +opt('pickup', 0)), variant = opt('v'), gain = +opt('gain', 0), hold = Math.max(0, Math.round(+opt('hold', 0))), noblack = flag('noblack'), old = opt('layout') === '1', [fin, fout] = opt('fade', old ? '0.25,0.6' : '0.03,0.12').split(',').map(Number);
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
len = Math.min(len, a.d - (start - pickup) - 0.2);
(async () => {
	const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
	const c = await b.newContext({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 2 });
	// a page with the picture drawn up to the song time asked for, lettering on
	const open = async (at) => {
		const p = await c.newPage();
		// the clock is stopped before the page loads, so every frame is drawn at a time this script chooses
		await p.clock.install({ time: new Date('2026-01-01T12:00:00Z') });
		await p.clock.pauseAt(new Date('2026-01-01T12:00:01Z'));
		const since = Math.max(0, at - PRE);
		await p.goto(`${base}/?viz=${key}&t=${since}&ch=0${variant != null ? '&v=' + variant : ''}`);
		for (let i = 0; i < 300; i++) { if (await p.evaluate(() => document.documentElement.dataset.vizReady === '1')) break; await new Promise((r) => setTimeout(r, 200)); await p.clock.runFor(50); }
		if (!(await p.evaluate(() => document.documentElement.dataset.vizReady === '1'))) { console.error('the picture never came up'); process.exit(1); }
		await p.addStyleTag({ content: `.watch-close, .watch-bar, .consent, [class*=consent] { display: none !important; }
		.clip-mark { position: fixed; left: 0; right: 0; z-index: 200; display: grid; justify-items: center; pointer-events: none; }
		.clip-logo { top: ${old ? 13 : 17.5}%; } .clip-logo img { width: 150px; image-rendering: pixelated; filter: drop-shadow(2px 0 0 #14110d) drop-shadow(-2px 0 0 #14110d) drop-shadow(0 2px 0 #14110d) drop-shadow(0 -2px 0 #14110d)${old ? '' : ' drop-shadow(0 0 5px rgba(8,7,5,.55))'}; }
		${old ? `.clip-title { bottom: 37%; } .clip-title span { font: 17px/1.2 "Viruette Typed", "Special Elite", monospace; letter-spacing: .08em; color: #fbf7ec; background: rgba(0,0,0,.72); padding: 6px 12px 5px; }`
		: `.clip-title { bottom: 40%; } .clip-title p { margin: 0; max-width: 452px; text-align: center; text-wrap: balance; font: 23px/1.78 "Viruette Typed", "Special Elite", monospace; letter-spacing: .07em; }
		.clip-title span { color: #fffaf0; background: rgba(8,7,5,.8); padding: 7px 14px 6px; -webkit-box-decoration-break: clone; box-decoration-break: clone; }`}` });
		if (!canvas && !flag('plain')) await p.evaluate((title) => {
			const mk = (cls, node) => { const d = document.createElement('div'); d.className = 'clip-mark ' + cls; d.append(node); document.body.append(d); };
			const i = new Image(); i.src = '/art/logo/logo.png'; mk('clip-logo', i);
			const s = document.createElement('span'); s.textContent = title; const para = document.createElement('p'); para.append(s); mk('clip-title', para);
			return Promise.all([i.decode().catch(() => {}), document.fonts.ready]);
		}, meta.t);
		// the page draws once per filmed frame, not twice: its frame callback is put on the stopped clock at the film's rate
		await p.evaluate((ms) => { window.requestAnimationFrame = (cb) => window.setTimeout(() => cb(performance.now()), ms); }, 1000 / FPS);
		// run up to the opening so the picture's slow parts have settled
		await p.clock.runFor(Math.round((at - since) * 1000));
		return p;
	};
	const from = start - pickup;
	const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', 'pipe:0',
		...(canvas || !audio ? [] : ['-ss', from.toFixed(3), '-t', len.toFixed(3), '-i', audio, '-af', `${gain ? `volume=${gain}dB,` : ''}afade=t=in:d=${fin},afade=t=out:st=${(len - fout).toFixed(3)}:d=${fout}`, '-c:a', 'aac', '-b:a', '256k']),
		'-vf', 'scale=1080:1920:flags=neighbor,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', canvas ? '23' : old ? '22' : '20', '-maxrate', canvas ? '6M' : old ? '9M' : '10M', '-bufsize', '24M', '-r', String(FPS), '-movflags', '+faststart', '-shortest', out], { stdio: ['pipe', 'inherit', 'inherit'] });
	const n = Math.round(len * FPS), lead = Math.min(n, Math.round(pickup * FPS)), step = 1000 / FPS;
	// one picture per frame; through a pickup the opening scene plays from the bar line, then starts again there in step with the sound
	let skip = hold + 1, owedFrames = 0, last = null;
	const film = async (frames) => {
		const p = await open(start); let owed = 0;
		for (let i = 0; i < frames; i++) {
			const shot = await p.screenshot({ type: 'jpeg', quality: 96 });
			let times = skip > 0 ? (--skip === 0 ? hold + 1 : 0) : 1;
			// a world that cuts through black: the frame after takes the black frames' place (a black frame is a twentieth the size of any other)
			if (noblack && times && shot.length < 100000) { owedFrames += times; times = 0; } else if (times) { times += owedFrames; owedFrames = 0; last = shot; }
			for (let k = 0; k < times; k++) if (!ff.stdin.write(shot)) await new Promise((r) => ff.stdin.once('drain', r));
			owed += step; const ms = Math.floor(owed); owed -= ms; await p.clock.runFor(ms);
		}
		await p.close();
	};
	if (lead) await film(lead);
	await film(n - lead);
	for (; owedFrames > 0 && last; owedFrames--) ff.stdin.write(last);
	ff.stdin.end(); await new Promise((r) => ff.on('close', r)); await b.close();
	console.log(`${out}: ${meta.t}, from ${from.toFixed(2)}s for ${len.toFixed(2)}s${pickup ? ` (bar line at ${start.toFixed(2)}s)` : ''}, ${n} frames${variant != null ? ', version ' + variant : ''}${gain ? ', gain ' + gain + ' dB' : ''}${canvas ? ', silent loop' : audio ? '' : ', NO AUDIO FOUND'}`);
})();
