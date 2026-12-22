// MERIDIAN: one night in a city, one block and its neighbourhood, seen like a film and cut to the music.
//
// Twenty places: the block itself (its facade, the street, its roof) and the neighbourhood around it, an all-night
// laundromat, a bodega under its awning, a subway platform, a diner counter, a bus shelter in the rain, a fire escape
// with a cat, a kitchen through a window, the stairwell, an alley payphone, a water tower at dusk, the bridge, the back
// seat of a taxi, a record shop window, the 24-hour pharmacy, a living room lit by a television, a crossing seen from
// above, and the street at dawn. Nobody performs and nobody dances: the people get on with their night, and the music
// shows in the light and the machines. Neon and fluorescent tubes flicker on the beat, washers spin at the tempo, the
// train comes on the bar, traffic streams across the bridge, wipers sweep in time, steam rises, the camera pushes and
// cuts on bar lines. Verses cut every two to four bars; a chorus is a fast montage across the neighbourhood, coming
// back to the block, whose windows light in a new pattern each time it returns; the sleeve's paint flies at the drop.
//
// Every song gets its own night (see `version`): how the night runs (dusk into night, deep night, night into dawn,
// a storm), weather, colours, the order it walks the neighbourhood in, where it starts and ends, how the windows light,
// what paint is thrown, how the camera moves, a tape counter or none.
import type { WorldDef, WG, Ctx } from '../world.ts';
import { clamp, glow, hash, lerp, smooth, spr, frameAt, TAU, beam, particles, rng, tri, type Img } from '../kit.ts';
import { text } from '../font.ts';
import type { Frame } from '../engine.ts';

const PAL = ['#07100f', '#0f2120', '#16302e', '#1f4440', '#2b5c55', '#3d7a6e', '#5a9a86', '#86b9a0', '#c2dcc0', '#eef3e0', '#19c3d0', '#0d6f8a', '#e0508a', '#f39ab8', '#b9d43a', '#c8342c', '#f2c94c', '#8a6a2e'];
const K = { ink: PAL[0], night: PAL[1], deep: PAL[2], dark: PAL[3], teal: PAL[4], sea: PAL[5], sage: PAL[6], mint: PAL[7], pale: PAL[8], bone: PAL[9], cyan: PAL[10], cyanD: PAL[11], pink: PAL[12], pinkL: PAL[13], lime: PAL[14], red: PAL[15], lamp: PAL[16], dim: PAL[17] };
// the facade's windows: x, y, height (all 20 wide); found by tools/worlds/windows_prep.py
const WIN: [number, number, number][] = [
	[156, 119, 40], [216, 119, 40], [277, 119, 40], [336, 119, 40],
	[156, 191, 40], [216, 191, 40], [277, 191, 40], [336, 191, 40],
	[156, 263, 40], [216, 263, 40], [277, 263, 40], [336, 263, 40],
	[156, 335, 40], [216, 335, 40], [277, 335, 40], [336, 335, 41],
	[156, 407, 35], [216, 407, 35],
];
// the street's windows: placed by hand on its grid (tools/worlds/windows_prep.py), all 19 wide
const STREET: [number, number, number][] = [
	...[11, 41, 69, 97, 140, 169, 197, 225].flatMap((x) => [117, 173, 230, 287, 344].map((y) => [x, y, 33] as [number, number, number])),
	...[269, 300, 328, 358, 402].flatMap((x) => [119, 173, 230, 287, 344].map((y) => [x, y, 33] as [number, number, number])),
	...[135, 188, 237, 288, 340].map((y) => [450, y, 30] as [number, number, number]), ...[128, 180, 232, 284, 336].map((y) => [483, y, 30] as [number, number, number]),
];
const LIGHTS = [K.lamp, K.lamp, K.lamp, K.dim, K.lamp, K.pinkL, K.cyanD, K.lamp];
// the song's colours: the same painted city under another light (ten-step ramp; the accents stay the sleeve's)
const TONES: Record<string, string[] | null> = {
	mint: null,
	sodium: ['#0c0906', '#1b130c', '#281c11', '#3a2918', '#523b22', '#715330', '#93703f', '#b99357', '#dcbf8a', '#f5e8cc'],
	blue: ['#060912', '#0d1424', '#141e35', '#1c2b4a', '#283e64', '#385682', '#5373a0', '#7f9cbf', '#bccfe0', '#eef2f7'],
	rose: ['#100a0c', '#1f1418', '#2c1c22', '#3e2830', '#573842', '#764d57', '#9a6b70', '#bf9590', '#e2c6bd', '#f7ece6'],
	frost: ['#0a0d0f', '#141a1e', '#1e262b', '#2b363d', '#3f4d56', '#5b6b74', '#7f8f97', '#a9b6bc', '#d3dcdf', '#f3f6f7'],
	camcorder: ['#0b0c07', '#16180e', '#212415', '#2f341e', '#43492b', '#5d653c', '#7c8553', '#a2aa76', '#cdd1a9', '#f0f1dc'],
};
const ACCENTS = [K.cyan, K.pink, K.lime, K.red, K.lamp];

// ---- the places -------------------------------------------------------------------------------------------------
// Pictures are 512x288 (the block's three are 512x512). Each place knows where its interest lies (foci, picture
// pixels), whether weather falls on it, and in which parts of a song it belongs: q quiet (verses, bridges), l loud
// (choruses), u the run-up into a chorus.
type Name = 'laundromat' | 'bodega' | 'subway' | 'diner' | 'busstop' | 'fireescape' | 'kitchen' | 'stairwell' | 'alley' | 'watertower' | 'bridge' | 'taxi' | 'records' | 'pharmacy' | 'dawn' | 'tv' | 'crossing' | 'facade' | 'street' | 'roof';
interface PlaceDef { foci: [number, number][]; out: boolean; glass?: boolean; use: string }
const PLACES: Record<Name, PlaceDef> = {
	laundromat: { foci: [[150, 130], [300, 140], [360, 160]], out: false, glass: true, use: 'ql' },
	bodega: { foci: [[270, 140], [200, 160], [330, 150]], out: true, use: 'ql' },
	subway: { foci: [[260, 130], [300, 140], [180, 150]], out: false, use: 'qlu' },
	diner: { foci: [[230, 150], [400, 150], [150, 160]], out: false, use: 'ql' },
	busstop: { foci: [[250, 165], [205, 165], [330, 170]], out: true, use: 'ql' },
	fireescape: { foci: [[330, 150], [250, 150], [380, 140]], out: true, use: 'ql' },
	kitchen: { foci: [[250, 165], [200, 175], [300, 150]], out: false, use: 'q' },
	stairwell: { foci: [[250, 120], [220, 150], [280, 100]], out: false, use: 'qu' },
	alley: { foci: [[135, 130], [270, 170], [115, 105]], out: true, use: 'ql' },
	watertower: { foci: [[330, 140], [410, 110], [200, 150]], out: true, use: 'q' },
	bridge: { foci: [[260, 140], [380, 160], [150, 120]], out: true, use: 'ql' },
	taxi: { foci: [[310, 120], [260, 140], [360, 110]], out: false, glass: true, use: 'qlu' },
	records: { foci: [[230, 120], [150, 110], [330, 150]], out: false, glass: true, use: 'ql' },
	pharmacy: { foci: [[210, 140], [260, 90], [150, 170]], out: true, use: 'ql' },
	dawn: { foci: [[256, 170], [130, 210], [400, 170]], out: true, use: '' },
	tv: { foci: [[160, 175], [425, 150], [290, 150]], out: false, use: 'q' },
	crossing: { foci: [[256, 150], [300, 200], [180, 140]], out: true, use: 'ql' },
	facade: { foci: [], out: true, use: '' },
	street: { foci: [], out: true, use: '' },
	roof: { foci: [], out: true, use: 'q' },
};
const SCENES = Object.keys(PLACES).filter((n) => !['facade', 'street', 'roof'].includes(n)) as Name[];

/** The song's own version of the night, chosen once from its number. */
function version(n: number) {
	const r = rng(n * 7919 + 13), pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
	const time = pick(['dusk', 'dusk', 'night', 'night', 'late', 'late', 'storm'] as const);
	const weather = time === 'storm' ? 'rain' : pick(['clear', 'clear', 'rain', 'rain', 'snow', 'fog', 'wind'] as const);
	const tone = weather === 'snow' ? pick(['frost', 'blue', 'mint']) : pick(['mint', 'mint', 'sodium', 'blue', 'rose', 'camcorder']);
	const paint = pick(['blots', 'blots', 'drips', 'confetti', 'streamers'] as const);
	const inks = ACCENTS.filter(() => r() < 0.55); if (inks.length < 2) inks.push(K.pink, K.lime);
	// the order the song walks the neighbourhood in: its own shuffle of every place
	const order = [...SCENES, 'roof' as Name].map((p) => [p, r()] as const).sort((a, b) => a[1] - b[1]).map(([p]) => p);
	return {
		time, weather, tone, paint, inks, order,
		lights: Math.floor(r() * 6), home: r() < 0.5 ? 0 : 1,
		intro: time === 'dusk' ? pick(['watertower', 'watertower', 'roof'] as const) : pick(['watertower', 'bridge', 'fireescape', 'roof', 'crossing'] as const),
		outro: time === 'late' ? 'dawn' : pick(['dawn', 'dawn', 'dawn', 'busstop', 'watertower'] as const),
		pace: 0.8 + r() * 0.5, // how long the quiet shots hold
		cam: Math.floor(r() * 3), // where the camera starts its framings
		deck: pick(['', '', '', 'play', 'rec'] as const),
		wind: (r() < 0.5 ? -1 : 1) * (0.2 + r() * 0.6),
		birds: 2 + Math.floor(r() * 5),
	};
}
type V = ReturnType<typeof version>;
interface Cut { t0: number; t1: number; b0: number; bars: number; place: Name; visit: number; frame: number; kind: string; chorusN: number; home: boolean; n: number }

/** Cut the song into shots, once: on bar lines, slower in the verses, fast in the choruses, the block coming back in each. */
function cutUp(a: Ctx['a'], v: V): Cut[] {
	const beatAt = (t: number) => { let lo = 0, hi = a.b.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a.b[m] <= t) lo = m + 1; else hi = m; } return Math.max(0, lo - 1); };
	const bars: number[] = []; for (let i = 0; i < a.b.length; i++) if ((((i - a.bar) % 4) + 4) % 4 === 0) bars.push(a.b[i]);
	const barLen = 240 / (a.bpm || 120);
	const isCh = (k: string) => k === 'chorus' || k === 'peak';
	const last: Record<string, number> = {}; v.order.forEach((p, i) => (last[p] = -1000 - (v.order.length - i)));
	const visits: Record<string, number> = {};
	const cuts: Cut[] = [];
	let prev: Name | '' = '', chorusN = -1;
	const choose = (pool: Name[], t: number) => {
		let best: Name = pool[0], bt = 1e9;
		for (const p of pool) if (p !== prev && last[p] < bt) { bt = last[p]; best = p; }
		return best;
	};
	const push = (t0: number, t1: number, place: Name, kind: string, home = false) => {
		if (t1 - t0 < 0.3) { if (cuts.length) cuts[cuts.length - 1].t1 = t1; return; }
		const vis = visits[place] ?? 0; visits[place] = vis + 1; last[place] = t0; prev = place;
		const bi = beatAt(t0);
		cuts.push({ t0, t1, b0: (bi - a.bar) / 4 + (a.b[bi + 1] ? (t0 - a.b[bi]) / (a.b[bi + 1] - a.b[bi]) / 4 : 0), bars: (t1 - t0) / barLen, place, visit: vis, frame: (vis + v.cam + SCENES.indexOf(place as Name)) % 3, kind, chorusN, home, n: cuts.length });
	};
	const pool = (use: string, extra: Name[] = []) => [...SCENES.filter((p) => PLACES[p].use.includes(use)), ...extra];
	a.s.forEach(([s0, s1, kind], si) => {
		const ch = isCh(kind), lastSec = si === a.s.length - 1, intro = kind === 'intro' || (si === 0 && !ch);
		const outro = kind === 'outro' || (lastSec && !ch);
		if (ch) chorusN++;
		const finale = ch && !a.s.slice(si + 1).some((s) => isCh(s[2]));
		// bar lines inside the section
		const lines = [s0, ...bars.filter((b) => b > s0 + barLen * 0.5 && b < s1 - barLen * 0.5), s1];
		// the run-up: the two bars before a chorus get their own shot
		const nextCh = a.s[si + 1] && isCh(a.s[si + 1][2]) && !ch;
		const runAt = nextCh ? s1 - barLen * 2 : 1e9;
		const target = ch ? 3.6 : kind === 'bridge' ? 5.5 * v.pace : intro || outro ? 7.5 * v.pace : 7 * v.pace;
		const per = Math.max(1, Math.min(ch ? 2 : Math.max(1, Math.floor(10.5 / barLen)), Math.round(target / barLen)));
		let i = 0, k = 0;
		while (i < lines.length - 1) {
			const t0 = lines[i];
			if (t0 >= runAt - 0.1) { push(t0, s1, choose(pool('u'), t0), 'runup'); break; }
			let step = per;
			if (ch && k === 0) step = Math.max(2, per); // the drop holds a moment on the block
			if (ch && finale && k > 2) step = 1;
			let j = Math.min(lines.length - 1, i + step);
			while (j < lines.length - 1 && lines[j] - t0 < 2.2) j++; // never a flash of a shot
			if (lines[j] > runAt + 0.1) j = lines.findIndex((x) => x >= runAt - 0.1);
			if (j <= i) j = i + 1;
			let t1 = lines[j];
			if (lines.length - 1 - j === 1 && lines[lines.length - 1] - t1 < barLen * 0.9) { j = lines.length - 1; t1 = s1; } // no stub at the end
			// whose shot is it
			let place: Name, home = false;
			if (ch && (k === 0 || k % 5 === 0)) { place = (chorusN + v.home + (k ? 1 : 0)) % 2 ? 'street' : 'facade'; home = true; }
			else if (intro && k === 0) place = v.intro;
			else if (outro && j >= lines.length - 1) place = v.outro;
			else if (ch) place = choose(pool('l', ['roof']), t0);
			else if (kind === 'bridge') place = choose(pool('q').filter((p) => p !== 'dawn'), t0);
			else place = choose(pool('q', ['roof']).filter((p) => p !== v.outro || !outro), t0);
			// a long outro: the last shot holds no more than about ten seconds
			if (outro && j >= lines.length - 1 && t1 - t0 > 12 && place !== v.outro) { const mid = lines.findIndex((x) => x >= s1 - 10); if (mid > i) { j = mid; t1 = lines[j]; } }
			push(t0, t1, place, ch ? (finale ? 'finale' : 'chorus') : intro ? 'intro' : outro ? 'outro' : kind, home);
			i = j; k++;
		}
	});
	// nothing longer than about thirteen seconds: split long shots in two framings of the same place is still one shot,
	// so split them into two places
	for (let i = 0; i < cuts.length; i++) {
		const c = cuts[i];
		if (c.t1 - c.t0 > 12) {
			const mid = bars.find((b) => b > c.t0 + (c.t1 - c.t0) * 0.45) ?? (c.t0 + c.t1) / 2;
			const keepLast = i === cuts.length - 1;
			const other = choose(SCENES.filter((p) => PLACES[p].use.includes('q') && p !== c.place), c.t0);
			const second: Cut = { ...c, t0: mid, b0: c.b0 + (mid - c.t0) / barLen, place: keepLast ? c.place : other, visit: (visits[other] = (visits[other] ?? 0) + 1) - 1, n: 0 };
			const first: Cut = { ...c, t1: mid, place: keepLast ? other : c.place };
			cuts.splice(i, 1, first, second); last[other] = mid;
		}
	}
	cuts.forEach((c, i) => (c.n = i));
	return cuts;
}

function create(x: Ctx) {
	const { img, anim, a, rand } = x, v = version(x.variant);
	const cuts = cutUp(a, v);
	const cutAt = (t: number) => { let lo = 0, hi = cuts.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (cuts[m].t0 <= t) lo = m; else hi = m - 1; } return cuts[lo]; };
	// windows in rows and columns, for the patterns the choruses light
	const grid = (ws: [number, number, number][]) => { const xs = [...new Set(ws.map((w) => w[0]))].sort((p, q) => p - q), ys = [...new Set(ws.map((w) => w[1]))].sort((p, q) => p - q); return ws.map(([wx, wy]) => [xs.indexOf(wx), ys.indexOf(wy), xs.length, ys.length]); };
	const cells = { facade: grid(WIN), street: grid(STREET) };
	// what is behind each window: its lamp, and whether a blind, a curtain or a plant is there; nobody is in view
	const room = () => ({ order: rand(), light: LIGHTS[Math.floor(rand() * LIGHTS.length)], empty: rand() < 0.22, ph: rand() * 8, dress: Math.floor(rand() * 4), side: rand() < 0.5 });
	const rooms = { facade: WIN.map(room), street: STREET.map(room) };
	const city = [0, 1].map((layer) => Array.from({ length: 26 }, (_, i) => ({ x: i * 24 + rand() * 10, w: 14 + rand() * 18, h: 30 + rand() * (layer ? 60 : 110), lit: Array.from({ length: 6 }, () => [rand(), rand()]) })));
	const lit = document.createElement('canvas'); lit.width = lit.height = 512;
	const lc = lit.getContext('2d')!;
	const skyLayer = document.createElement('canvas'); skyLayer.width = skyLayer.height = 512;
	const sc = skyLayer.getContext('2d')!;
	let pigeonsGone = -1;

	// ---- the night's light ----------------------------------------------------------------------------------------
	/** 0 dusk, 1 night, 2 dawn, as the song goes; a storm is its own grey night. */
	function hour(t: number) {
		const p = clamp(t / Math.max(1, a.d));
		if (v.time === 'dusk') return smooth(0, 0.45, p);
		if (v.time === 'late') return 1 + smooth(0.55, 1, p);
		return 1;
	}
	function skyCols(h: number) {
		const D = [K.deep, K.sea, K.pinkL], N = [K.ink, K.night, K.dark], A = [K.teal, K.mint, K.pinkL], S = [K.night, K.deep, K.teal];
		const lerp3 = (p: string[], q: string[], k: number) => p.map((c, i) => lerpHex(c, q[i], k));
		if (v.time === 'storm') return S.map((c) => lerpHex(c, c, 0));
		return h <= 1 ? lerp3(D, N, h) : lerp3(N, A, h - 1);
	}
	/** A sky into a rectangle of the picture: the night's colours, stars once dark, the sleeve's cyan disc low or the moon high. */
	function paintSky(c: CanvasRenderingContext2D, g: WG, x0: number, y0: number, x1: number, y1: number, h: number, disc: [number, number] | null = null) {
		const [top, mid, low] = skyCols(h);
		const gr = c.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, rgbOf(top)); gr.addColorStop(0.65, rgbOf(mid)); gr.addColorStop(1, rgbOf(low));
		c.fillStyle = gr; c.fillRect(x0, y0, x1 - x0, y1 - y0);
		const dark = h <= 1 ? h : 2 - h;
		if (dark > 0.5 && v.time !== 'storm') particles(34, 5, g.time * 0.2, 9, (i, age, r1, r2) => { if (Math.sin(age * TAU) > 0.25) { c.fillStyle = r1 < 0.2 ? K.cyan : K.pale; c.fillRect(Math.round(x0 + r1 * (x1 - x0)), Math.round(y0 + r2 * (y1 - y0) * 0.7), 1, 1); } });
		if (disc && v.time !== 'storm') {
			const [dx, dy] = disc, moon = dark > 0.6, r = 9 * (1 + (g.f.chorus ? g.f.barKick * 0.1 : 0));
			glow(c, dx, dy, r * 3, K.cyan, moon ? 0.15 : 0.3);
			c.fillStyle = K.cyanD; c.beginPath(); c.arc(dx, dy, r + 1.5, 0, TAU); c.fill();
			c.fillStyle = moon ? K.pale : K.cyan; c.beginPath(); c.arc(dx, dy, r, 0, TAU); c.fill();
		}
		if (v.weather === 'rain' || v.weather === 'fog' || v.time === 'storm') clouds(c, g, y0, y1, x0, x1);
	}
	function clouds(c: CanvasRenderingContext2D, g: WG, y0: number, y1: number, x0: number, x1: number) {
		const n = v.time === 'storm' ? 7 : 4, W = x1 - x0;
		for (let i = 0; i < n; i++) {
			const y = y0 + (y1 - y0) * (0.08 + hash(i, 4) * 0.5), w = 60 + hash(i, 5) * 90, sp = 2 + hash(i, 6) * 4;
			const x = x0 + ((hash(i, 7) * (W + w) + g.f.t * sp * v.wind) % (W + w) + (W + w)) % (W + w) - w / 2;
			c.fillStyle = i % 2 ? K.night : K.deep;
			for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + (k - 2) * w * 0.18, y + Math.abs(k - 2) * 3, w * (0.16 + hash(i, k + 9) * 0.08), 0, TAU); c.fill(); }
		}
	}
	const fill = (c: CanvasRenderingContext2D, col: string, x0: number, y0: number, x1: number, y1: number) => { c.fillStyle = col; c.fillRect(x0, y0, x1 - x0, y1 - y0); };
	const vgrad = (c: CanvasRenderingContext2D, a0: string, a1: string, x0: number, y0: number, x1: number, y1: number) => { const gr = c.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, a0); gr.addColorStop(1, a1); c.fillStyle = gr; c.fillRect(x0, y0, x1 - x0, y1 - y0); };
	/** A tube or a bulb that hums: steady, a dip on some beats, now and then a stutter on a hit. */
	const hum = (f: Frame, seed: number, bad = 0) => {
		const beat = Math.floor(f.beat);
		let k = 0.85 + 0.15 * (f.chorus ? f.kick : 0);
		if (bad && f.hit > 0.7 && hash(Math.floor(f.t * 12), seed) < bad) k = 0.15;
		if (bad && !f.chorus && hash(beat, seed + 3) < bad * 0.3 && f.beat % 1 < 0.12) k = 0.3;
		return k;
	};
	function steam(c: CanvasRenderingContext2D, f: Frame, x0: number, y0: number, n: number, rise: number, col: string, seed: number, wide = 6) {
		c.fillStyle = col;
		particles(n, seed, f.t, 2.4, (i, age, r1, r2) => {
			const y = y0 - age * rise, xx = x0 + (r1 - 0.5) * wide + Math.sin(age * 5 + r2 * 6) * (2 + age * 6) + v.wind * age * 8;
			const s = age < 0.6 ? 2 : 1; c.globalAlpha = 0.55 * (1 - age);
			c.fillRect(Math.round(xx), Math.round(y), s, s);
		});
		c.globalAlpha = 1;
	}

	// ---- each place: what is painted behind the picture's clear parts, and what moves over it (picture pixels) ------
	type Fx = (c: CanvasRenderingContext2D, g: WG, cut: Cut) => void;
	const BACK: Partial<Record<Name, Fx>> = {
		laundromat(c, g) {
			// the back wall under fluorescent light, brightening on the beat; the floor; the night sidewalk
			const k = hum(g.f, 11, 0.4);
			vgrad(c, lerpHex(K.sea, K.pale, k), lerpHex(K.teal, K.mint, k), 20, 15, 495, 195);
			fill(c, K.sea, 20, 190, 495, 235); fill(c, K.deep, 0, 235, 512, 288); fill(c, K.night, 0, 0, 512, 15);
		},
		bodega(c, g) {
			const k = hum(g.f, 12, 0.2);
			paintSky(c, g, 0, 0, 512, 60, hour(g.f.t));
			fill(c, K.night, 0, 60, 512, 288);
			vgrad(c, lerpHex(K.dim, K.lamp, k), K.dim, 150, 95, 425, 200);
		},
		subway(c, g) {
			const k = hum(g.f, 13, 0.35);
			vgrad(c, lerpHex(K.deep, K.teal, k), K.deep, 40, 40, 470, 180); fill(c, K.night, 0, 175, 512, 288);
		},
		diner(c, g, cut) {
			fill(c, K.deep, 0, 0, 512, 288);
			// the night street through the window: dark, a red sign somewhere, headlights going by on the bar
			vgrad(c, K.ink, K.night, 30, 20, 265, 195);
			glow(c, 70, 60, 50, K.red, 0.35);
			const k = ((g.f.bar - cut.b0) / 2) % 1, dir = hash(Math.floor((g.f.bar - cut.b0) / 2), 2) < 0.5;
			const hx = dir ? lerp(0, 300, k) : lerp(300, 0, k);
			glow(c, hx, 150, 16, K.pale, 0.5); glow(c, hx + (dir ? -14 : 14), 150, 10, K.red, 0.4);
		},
		busstop(c, g) { paintSky(c, g, 0, 0, 512, 110, hour(g.f.t)); fill(c, K.night, 0, 110, 512, 288); },
		fireescape(c, g) {
			// the city across the way: dark walls and windows coming on
			vgrad(c, K.ink, K.night, 0, 0, 512, 288);
			for (let i = 0; i < 46; i++) {
				const wx = Math.floor(hash(i, 1) * 150), wy = Math.floor(10 + hash(i, 2) * 270);
				const on = hash(i, 3) < 0.35 + 0.4 * g.f.energy || (g.f.chorus && (Math.floor(g.f.beat) + i) % 5 === 0);
				if (on) fill(c, hash(i, 4) < 0.8 ? K.dim : K.lamp, wx, wy, wx + 3, wy + 4);
			}
		},
		kitchen(c, g) {
			fill(c, K.night, 0, 0, 512, 288);
			// the kitchen wall, lit by its lamp
			vgrad(c, K.dim, K.deep, 110, 20, 420, 270);
			const sw = Math.sin(g.f.beat / 4 * Math.PI) * 6;
			glow(c, 275 + sw, 90, 90, K.lamp, 0.35 + 0.1 * g.f.kick);
		},
		stairwell(c, g) {
			vgrad(c, K.dark, K.deep, 0, 0, 512, 288);
			glow(c, 256, 40, 120, K.mint, 0.12);
		},
		alley(c, g) {
			fill(c, K.night, 0, 0, 512, 288);
			paintSky(c, g, 240, 0, 330, 70, hour(g.f.t));
			glow(c, 112, 90, 110, K.red, 0.4 * neonA(g.f, 21)); glow(c, 290, 200, 90, K.teal, 0.25);
		},
		watertower(c, g) {
			const h = hour(g.f.t) * (g.f.t < 40 && v.time === 'dusk' ? 0.4 : 1);
			paintSky(c, g, 0, 0, 512, 170, h, [lerp(90, 140, clamp(g.f.t / 60)), lerp(110, 150, clamp(g.f.t / 50))]);
			fill(c, K.night, 0, 170, 512, 288);
		},
		bridge(c, g) {
			paintSky(c, g, 0, 0, 512, 200, Math.max(1, hour(g.f.t)), [430, 40]);
			fill(c, K.ink, 0, 195, 512, 288);
		},
		taxi(c) { fill(c, K.ink, 0, 0, 512, 288); },
		records(c, g) {
			fill(c, K.night, 0, 0, 512, 288);
			vgrad(c, K.deep, K.dim, 205, 10, 420, 215);
			fill(c, K.ink, 95, 10, 185, 235);
			// the sidewalk wet under the neon ring
			vgrad(c, K.night, K.deep, 0, 245, 512, 288);
		},
		pharmacy(c, g) {
			paintSky(c, g, 0, 0, 512, 200, hour(g.f.t));
			fill(c, K.night, 0, 195, 512, 288);
			const k = hum(g.f, 14, 0.25);
			vgrad(c, lerpHex(K.mint, K.bone, k), K.pale, 40, 110, 312, 210);
		},
		dawn(c, g) {
			// the night is over here whatever the song: first light
			const p = clamp((g.f.t - cutAt(g.f.t).t0) / 20);
			paintSky(c, g, 0, 0, 512, 225, 1.6 + p * 0.4);
			glow(c, 200, 225, 140, K.pinkL, 0.25 + p * 0.2);
			fill(c, K.sea, 0, 215, 512, 288);
		},
		tv(c, g) {
			fill(c, K.ink, 0, 0, 512, 288);
			paintSky(c, g, 100, 0, 352, 140, Math.max(1, hour(g.f.t)));
		},
		crossing(c, g) {
			fill(c, K.night, 0, 0, 512, 288);
			// wet asphalt: the shop lights lie on it in long smears that shiver
			for (const [sx, sy, col] of [[240, 110, K.cyan], [280, 105, K.pinkL], [440, 190, K.lamp], [60, 170, K.lamp]] as [number, number, string][]) {
				for (let k = 0; k < 6; k++) { const w = 6 + hash(k, sx) * 10, yy = sy + 6 + k * 5; c.globalAlpha = 0.25 - k * 0.03; fill(c, col, Math.round(sx - w / 2 + Math.sin(g.f.t * 3 + k) * 2), yy, Math.round(sx + w / 2 + Math.sin(g.f.t * 3 + k) * 2), yy + 2); }
				c.globalAlpha = 1;
			}
		},
	};
	function neonA(f: Frame, seed: number) {
		// a neon sign: on, buzzing, dropping out for a moment on a big hit, swelling with the downbeat in a chorus
		if (f.hit > 0.8 && hash(Math.floor(f.t * 10), seed) < 0.45) return 0.2;
		return 0.8 + 0.2 * (f.chorus ? f.barKick : Math.sin(f.t * 40 + seed) * 0.5 + 0.5);
	}
	const train = img.train;
	const FX: Partial<Record<Name, Fx>> = {
		laundromat(c, g) {
			const f = g.f;
			// the drums: clothes going round at the tempo (a spin cycle in the chorus)
			const drums: [number, number, number][] = [[92, 118, 1], [133, 118, 1], [180, 118, 1], [220, 118, 0], [259, 118, 0], [298, 118, 1], [259, 168, 0], [298, 168, 1]];
			const cols = [K.pink, K.cyan, K.lamp, K.lime, K.pinkL, K.bone];
			drums.forEach(([dx, dy, full], i) => {
				const turns = f.beat * (f.chorus ? 1 : 0.5) * (i % 2 ? 1 : -1) + i * 0.37;
				for (let k = 0; k < (full ? 4 : 2); k++) {
					const an = turns * TAU + k * TAU / (full ? 4 : 2), rr = 5 + (k % 2);
					c.fillStyle = cols[(i + k) % cols.length]; c.fillRect(Math.round(dx + Math.cos(an) * rr) - 1, Math.round(dy + Math.sin(an) * rr + (an % TAU > Math.PI ? 1 : 0)), 3, 2);
				}
				glow(c, dx, dy, 10, K.pale, 0.08 + 0.06 * f.kick);
			});
			// the tubes
			const k = hum(f, 11, 0.4);
			for (const [tx, ty, tw] of [[60, 35, 50], [230, 40, 70], [340, 50, 60]]) { glow(c, tx, ty, tw * 0.9, K.pale, 0.12 * k); }
			glow(c, 405, 135, 34, K.lamp, 0.16 + 0.08 * f.kick); // the vending machine
		},
		bodega(c, g) {
			const f = g.f, a1 = neonA(f, 31), a2 = neonA(f, 32);
			glow(c, 240, 140, 26, K.red, 0.45 * a1); glow(c, 298, 140, 24, K.pinkL, 0.4 * a2);
			// the signs lie in the puddles
			for (const [px, col, al] of [[240, K.red, a1], [298, K.pinkL, a2], [380, K.lamp, 0.6]] as [number, string, number][]) for (let k = 0; k < 5; k++) {
				const w = 10 - k, y = 222 + k * 6; c.globalAlpha = 0.3 * al; fill(c, col, Math.round(px - w + Math.sin(f.t * 4 + k * 1.3) * 2), y, Math.round(px + w + Math.sin(f.t * 4 + k * 1.3) * 2), y + 2); c.globalAlpha = 1;
			}
			glow(c, 280, 150, 120, K.lamp, 0.08 + 0.06 * f.barKick);
		},
		subway(c, g, cut) {
			const f = g.f, k = hum(f, 13, 0.35);
			for (const [tx, ty] of [[120, 62], [255, 62], [388, 62], [255, 37]]) glow(c, tx, ty, 40, K.pale, 0.12 * k);
			// the train: in a quiet part it pulls in and stands; in a chorus or the run-up it comes through on the bar
			if (!train) return;
			const s = 1.3, tw = train.width * s, th = train.height * s, base = 284, fast = f.chorus || cut.kind === 'runup';
			const ph = f.bar - cut.b0;
			let x: number;
			if (fast) { const per = cut.kind === 'runup' ? 2 : 1, q = (ph / per) % 1; x = lerp(560, -tw * 2 - 60, q); if (cut.kind === 'runup' && ph < 1) x = lerp(900, 560, ph); }
			else { const q = ph / Math.max(2, cut.bars); x = q < 0.55 ? lerp(560, 40, 1 - (1 - q / 0.55) ** 2) : q < 0.85 ? 40 : lerp(40, -tw * 2, ((q - 0.85) / 0.15) ** 2); }
			// headlights in the tunnel first
			if (x > 512) glow(c, 512, base - 40, 40 + (900 - x) * 0.1, K.pale, 0.5);
			for (let car = 0; car < 2; car++) {
				const cx = Math.round(x + car * (tw + 4));
				if (cx > 512 || cx + tw < 0) continue;
				c.save(); c.imageSmoothingEnabled = false; c.drawImage(train, cx, base - th, tw, th); c.restore();
				// the light from its windows across the platform wall
				glow(c, cx + tw * 0.3, base - th * 0.55, 40, K.lamp, 0.18); glow(c, cx + tw * 0.7, base - th * 0.55, 40, K.lamp, 0.18);
			}
		},
		diner(c, g) {
			const f = g.f;
			steam(c, f, 193, 122, 10, 26, K.pale, 41, 3);
			steam(c, f, 420, 128, 22 + Math.round(f.energy * 20), 40, K.pale, 42, 18);
			glow(c, 238, 57, 22, K.pink, 0.35 * neonA(f, 43));
			glow(c, 400, 200, 50, K.lamp, 0.18 + 0.1 * f.kick); // the pie case
			glow(c, 290, 90, 14, K.lamp, 0.4);
		},
		busstop(c, g, cut) {
			const f = g.f;
			// the poster's light stutters on the beat; a bus's headlights sweep through every two bars
			const pa = f.chorus ? 0.25 + 0.25 * f.kick : 0.25 * hum(f, 51, 0.4);
			glow(c, 202, 170, 50, K.pinkL, pa);
			glow(c, 382, 48, 40, K.lamp, 0.4);
			const q = ((f.bar - cut.b0) / 2) % 1;
			if (q < 0.6) { const bx = lerp(-60, 600, q / 0.6); glow(c, bx, 236, 30, K.pale, 0.55); beam(c, bx, 236, -Math.PI / 2, 140, 30, K.pale, 0.2); glow(c, bx - 120, 236, 12, K.red, 0.4); }
			// rings in the puddles
			c.fillStyle = K.mint; particles(14, 52, f.t, 0.8, (i, age, r1, r2) => { const px = Math.round(r1 * 512), py = Math.round(228 + r2 * 50), w = Math.round(1 + age * 4); c.globalAlpha = 0.5 * (1 - age); c.fillRect(px - w, py, w * 2, 1); }); c.globalAlpha = 1;
		},
		fireescape(c, g) {
			const f = g.f, beat = Math.floor(f.beat);
			// the string of bulbs: steady, then chasing in the chorus
			const B: [number, number][] = [[108, 114], [127, 105], [149, 114], [169, 109], [189, 102], [207, 102], [218, 91], [231, 96], [263, 85], [117, 137], [129, 152], [141, 159], [158, 178], [173, 184], [188, 200], [205, 220], [218, 230], [242, 253], [262, 273], [304, 281], [342, 275], [371, 264], [395, 263], [427, 250], [447, 241]];
			B.forEach(([bx, by], i) => {
				const on = f.chorus ? ((i + beat) % 3 === 0 ? 1 : 0.35) : 0.5 + 0.2 * Math.sin(f.t * 1.3 + i);
				glow(c, bx, by, 7 + on * 4, K.lamp, 0.3 * on + 0.1);
			});
			glow(c, 370, 90, 80, K.lamp, 0.16 + 0.06 * Math.sin(f.t * 0.9)); // the room behind the curtain
		},
		kitchen(c, g) {
			const f = g.f, sw = Math.sin(f.beat / 4 * Math.PI) * 6;
			steam(c, f, 185, 190, 26 + Math.round(f.energy * 18), 70, K.pale, 61, 14);
			glow(c, 275 + sw, 70, 30, K.lamp, 0.4);
			glow(c, 318, 112, 8, (Math.floor(f.beat) % 2) ? K.lime : K.lamp, 0.5 * f.kick + 0.1); // the radio
		},
		stairwell(c, g, cut) {
			const f = g.f, beat = Math.floor(f.beat);
			// a bulb on every landing: they come on in turn up the well (in the run-up they climb to the skylight)
			const L: [number, number][] = [[165, 172], [210, 128], [310, 135], [232, 100], [256, 60]];
			const up = cut.kind === 'runup' ? clamp((f.bar - cut.b0) / Math.max(1, cut.bars)) * L.length : -1;
			L.forEach(([lx, ly], i) => {
				const on = up >= 0 ? (i < up ? 1 : 0.15) : f.chorus ? ((beat + i) % L.length < 2 ? 1 : 0.3) : 0.55 + 0.45 * ((beat % L.length) === i ? f.kick : 0);
				glow(c, lx, ly, 26 * (0.6 + on * 0.6), i === 4 ? K.cyan : K.lamp, 0.35 * on);
			});
			// dust in the light
			c.fillStyle = K.pale; particles(20, 71, f.t, 7, (i, age, r1, r2) => { c.globalAlpha = 0.5 * Math.sin(age * Math.PI); c.fillRect(Math.round(150 + r1 * 200 + Math.sin(age * 4) * 4), Math.round(60 + r2 * 160 - age * 10), 1, 1); }); c.globalAlpha = 1;
		},
		alley(c, g) {
			const f = g.f, na = neonA(f, 21);
			glow(c, 112, 88, 44, K.red, 0.6 * na); glow(c, 112, 200, 60, K.red, 0.15 * na);
			if (na > 0.5) { c.strokeStyle = K.pinkL; c.globalAlpha = 0.7 * na; c.lineWidth = 1; c.beginPath(); c.moveTo(92, 72); c.lineTo(122, 78); c.lineTo(122, 72); c.lineTo(135, 90); c.lineTo(122, 104); c.lineTo(122, 96); c.lineTo(92, 92); c.closePath(); c.stroke(); c.globalAlpha = 1; }
			const sw = Math.sin(f.t * 1.5) * 3; glow(c, 168 + sw, 88, 16, K.lamp, 0.5);
			steam(c, f, 290, 230, 30 + Math.round(f.energy * 20), 90, K.mint, 22, 26);
		},
		watertower(c, g) {
			const f = g.f, beat = Math.floor(f.beat);
			const S: [number, number][] = [[230, 166], [240, 171], [250, 174], [298, 174], [308, 172], [317, 169], [326, 165], [335, 160], [345, 152]];
			S.forEach(([sx, sy], i) => glow(c, sx, sy, 6 + (f.chorus && (beat + i) % 2 ? 3 : 0), K.lamp, 0.3 + 0.2 * Math.sin(f.t * 2 + i)));
			// lights coming on across the city
			const dark = clamp(hour(f.t)), n = Math.floor(30 * dark);
			for (let i = 0; i < n; i++) fill(c, hash(i, 81) < 0.8 ? K.lamp : K.cyan, Math.round(hash(i, 82) * 500), Math.round(150 + hash(i, 83) * 60), Math.round(hash(i, 82) * 500) + 1, Math.round(150 + hash(i, 83) * 60) + 1);
			birds(c, g, 90, 60);
		},
		bridge(c, g) {
			const f = g.f;
			// the traffic: headlights one way, tail lights the other, each car crossing in four bars (two in a chorus)
			const per = (f.chorus ? 2 : 4) * f.spb * 4;
			const deck = (xx: number) => 95 + xx * 0.172;
			particles(f.chorus ? 22 : 12, 91, f.t, per, (i, age, r1) => {
				const right = r1 < 0.5, xx = right ? lerp(-10, 450, age) : lerp(450, -10, age), yy = deck(xx) + (right ? 1 : -1);
				c.fillStyle = right ? K.bone : K.red; c.fillRect(Math.round(xx), Math.round(yy), 2, 1);
				c.globalAlpha = 0.4; c.fillRect(Math.round(xx - (right ? 6 : -2)), Math.round(yy), 6, 1); c.globalAlpha = 1;
			});
			// a chase of light along the deck on the beat
			const bx = ((f.beat % 4) / 4) * 450; glow(c, bx, deck(bx), 22, K.lamp, 0.2 + 0.2 * f.kick);
			// the river
			for (let k = 0; k < 12; k++) { const rx = 300 + hash(k, 92) * 200, ry = 196 + k * 4, w = 4 + hash(k, 93) * 12; c.globalAlpha = 0.35; fill(c, k % 3 ? K.lamp : K.pinkL, Math.round(rx + Math.sin(f.t * 2 + k) * 3), ry, Math.round(rx + w + Math.sin(f.t * 2 + k) * 3), ry + 1); }
			c.globalAlpha = 1;
		},
		taxi(c, g) {
			const f = g.f;
			// tail lights ahead brake on the kick
			glow(c, 305, 130, 18, K.red, 0.3 + 0.4 * f.kick); glow(c, 345, 130, 18, K.red, 0.3 + 0.4 * f.kick);
			// the city sliding past: a band of light across the cab every bar
			const q = (f.bar % 1), lx = lerp(560, -80, q); glow(c, lx, 150, 120, f.chorus ? v.inks[Math.floor(f.bar) % v.inks.length] : K.lamp, 0.12);
			// the radio's level meter
			for (let i = 0; i < 8; i++) { const hgt = Math.round(clamp(f.energy * 0.8 + hash(Math.floor(f.beat * 2), i) * 0.5 * f.kick) * 7); fill(c, i < 6 ? K.cyan : K.pink, 268 + i * 5, 215 - hgt, 271 + i * 5, 215); }
			// the wipers, one sweep a beat
			const sweep = tri(f.beat / 2);
			for (const [px, py] of [[235, 172], [375, 172]]) {
				const an = lerp(-Math.PI * 0.95, -Math.PI * 0.12, sweep);
				c.strokeStyle = K.ink; c.lineWidth = 3; c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(an) * 128, py + Math.sin(an) * 128); c.stroke();
				c.strokeStyle = K.teal; c.lineWidth = 1; c.beginPath(); c.moveTo(px, py - 1); c.lineTo(px + Math.cos(an) * 128, py + Math.sin(an) * 128 - 1); c.stroke();
			}
		},
		records(c, g) {
			const f = g.f;
			// the neon record turns once a bar; the sign hums
			const an = f.bar * TAU, na = neonA(f, 101);
			glow(c, 144, 64, 44, K.pink, 0.22 * na);
			c.fillStyle = K.bone; c.globalAlpha = na; for (let k = 0; k < 3; k++) { const aa = an + k * 0.12; c.fillRect(Math.round(144 + Math.cos(aa) * 30), Math.round(64 + Math.sin(aa) * 30), 2, 2); } c.globalAlpha = 1;
			glow(c, 390, 115, 46, K.lamp, 0.25 + 0.05 * Math.sin(f.t));
			// its reflection on the wet sidewalk
			for (let k = 0; k < 5; k++) { c.globalAlpha = 0.3 * na; fill(c, k % 2 ? K.cyan : K.pink, Math.round(120 + Math.sin(f.t * 3 + k) * 3), 252 + k * 6, Math.round(168 + Math.sin(f.t * 3 + k) * 3), 254 + k * 6); } c.globalAlpha = 1;
		},
		pharmacy(c, g, cut) {
			const f = g.f, beat = Math.floor(f.beat);
			// the cross: steady in the verses, beating in the chorus
			const ca = f.chorus ? (beat % 2 ? 1 : 0.4) : 0.65 + 0.15 * Math.sin(f.t * 2);
			glow(c, 256, 55, 40, K.lime, 0.4 * ca);
			// its reflection in the road
			for (let k = 0; k < 6; k++) { c.globalAlpha = 0.3 * ca; fill(c, K.lime, Math.round(244 + Math.sin(f.t * 3 + k) * 2), 252 + k * 5, Math.round(268 + Math.sin(f.t * 3 + k) * 2), 254 + k * 5); } c.globalAlpha = 1;
			// the lights change on the bar
			const red = Math.floor((f.bar - cut.b0) / 2) % 2 === 0;
			glow(c, 300, 110, 8, red ? K.red : K.lime, 0.8); glow(c, 505, 42, 9, red ? K.red : K.lime, 0.8);
		},
		dawn(c, g) {
			const f = g.f;
			glow(c, 152, 232, 14, K.lamp, 0.6); glow(c, 115, 232, 14, K.lamp, 0.6);
			// the sweeper's brushes throw up the gutter
			c.fillStyle = K.mint; particles(24, 111, f.t, 0.7, (i, age, r1, r2) => { const side = r1 < 0.5 ? 70 : 140; c.globalAlpha = 1 - age; c.fillRect(Math.round(side + (r2 - 0.5) * 30 * age * 2), Math.round(262 - age * 10 + age * age * 10), 1, 1); }); c.globalAlpha = 1;
			steam(c, f, 250, 255, 30, 70, K.pale, 112, 16);
			birds(c, g, 300, 50);
		},
		tv(c, g) {
			const f = g.f, beat = Math.floor(f.beat), bar = Math.floor(f.bar);
			// the screen: a new picture on every bar, rolling, brighter on the beat
			const cols = [K.cyan, K.pinkL, K.lime, K.bone, K.lamp, K.cyanD], col = cols[(bar + (f.chorus ? beat : 0)) % cols.length];
			fill(c, col, 406, 116, 454, 168);
			for (let y = 116; y < 168; y += 2) { c.globalAlpha = 0.25; fill(c, K.ink, 406, y, 454, y + 1); }
			c.globalAlpha = 1; const roll = 116 + ((f.t * 30) % 52); fill(c, K.bone, 406, Math.round(roll), 454, Math.round(roll) + 2);
			if (f.chorus) { c.globalAlpha = 0.6; fill(c, cols[(bar + 2) % cols.length], 418, 128, 442, 156); c.globalAlpha = 1; }
			// the room in its light
			glow(c, 430, 150, 160, col, 0.12 + 0.12 * f.kick);
			glow(c, 280, 180, 140, col, 0.08 + 0.06 * f.kick);
		},
		crossing(c, g, cut) {
			const f = g.f, red = Math.floor((f.bar - cut.b0) / 2) % 2 === 0;
			for (const [lx, ly] of [[258, 155], [330, 118], [118, 150], [215, 208], [370, 152]]) glow(c, lx, ly, 5, red ? K.red : K.lime, 0.9);
			// a car crossing the junction when the lights let it, headlights out in front
			const q = ((f.bar - cut.b0) / 2) % 1;
			const [x0, y0, x1, y1] = red ? [60, 270, 470, 80] : [470, 250, 40, 110];
			const px = lerp(x0, x1, q), py = lerp(y0, y1, q), ang = Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2;
			glow(c, px, py, 16, K.pale, 0.45); beam(c, px, py, ang, 60, 26, K.pale, 0.22); glow(c, lerp(x0, x1, q - 0.04), lerp(y0, y1, q - 0.04), 8, K.red, 0.3);
		},
	};
	function birds(c: CanvasRenderingContext2D, g: WG, bx: number, by: number) {
		c.fillStyle = K.ink;
		for (let i = 0; i < v.birds; i++) {
			const t = g.f.t * 0.06 + hash(i, 7), x = bx + ((t * 300 + i * 40) % 480) - 100, y = by + Math.sin(t * 9 + i) * 8 + i * 5, flap = Math.sin(g.f.t * 8 + i * 2) > 0;
			c.fillRect(Math.round(x) - 2, Math.round(y) - (flap ? 1 : 0), 2, 1); c.fillRect(Math.round(x), Math.round(y), 1, 1); c.fillRect(Math.round(x) + 1, Math.round(y) - (flap ? 1 : 0), 2, 1);
		}
	}

	/** A place from the neighbourhood, through the camera: a wide push, a pan between two of its points, or close. */
	function scene(g: WG, cut: Cut) {
		const { c, W, H, f } = g, P = PLACES[cut.place], im = img['sc_' + cut.place];
		if (!im) return;
		const base = Math.max(W / 512, H / 288), port = H > W;
		const k = smooth(0, 1, clamp((f.t - cut.t0) / Math.max(1, cut.t1 - cut.t0)));
		const fo = P.foci, A = fo[(cut.visit + cut.frame) % fo.length], B = fo[(cut.visit + cut.frame + 1) % fo.length];
		const loud = cut.kind === 'chorus' || cut.kind === 'finale';
		let s: number, cx: number, cy: number;
		const mode = loud ? (cut.frame === 0 ? 1 : 2) : cut.kind === 'runup' ? 3 : cut.frame;
		if (mode === 0) { s = base * lerp(1, 1.14, k); cx = lerp(256, A[0], port ? 1 : k * 0.6); cy = lerp(144, A[1], k * 0.5); } // wide, pushing in
		else if (mode === 1) { s = port ? base * 1.08 : 1; cx = lerp(A[0], B[0], k); cy = lerp(A[1], B[1], k); } // a pan from one thing to another
		else if (mode === 2) { s = port ? base * 1.45 : 1.6; cx = lerp(A[0], A[0] + (B[0] - A[0]) * 0.25, k); cy = A[1]; } // close
		else { s = base * lerp(1.05, 1.5, k); cx = A[0]; cy = A[1]; } // the run-up: a steady push
		// keep the picture filling the view
		const hw = W / 2 / s, hh = H / 2 / s;
		cx = clamp(cx, hw, 512 - hw); cy = clamp(cy, hh, 288 - hh);
		c.save();
		c.imageSmoothingEnabled = s < 0.99;
		c.translate(W / 2, H / 2); c.scale(s, s); c.translate(-cx, -cy);
		BACK[cut.place]?.(c, g, cut);
		c.drawImage(im, 0, 0);
		c.imageSmoothingEnabled = false;
		FX[cut.place]?.(c, g, cut);
		c.restore();
	}

	// ---- the block: its facade and its street, where the windows light in the choruses -------------------------------
	interface Block { pic: string; fg: string; glass: string; front?: string; wins: [number, number, number][]; ww: number; lamps: [number, number][]; road: number; horizon: number }
	const BLOCKS: Record<'facade' | 'street', Block> = {
		facade: { pic: 'facade', fg: 'facade_fg', glass: 'facade_glass', wins: WIN, ww: 20, lamps: [[347, 386]], road: 492, horizon: 470 },
		street: { pic: 'street', fg: 'street_fg', glass: 'street_glass', front: 'street_front', wins: STREET, ww: 19, lamps: [[22, 330], [470, 330]], road: 482, horizon: 100 },
	};
	const PATTERNS = ['wave', 'checker', 'columns', 'scatter', 'rise', 'ring'] as const;
	/** Which windows are lit in a chorus: the chorus's own pattern, stepping on the beat; everything on the downbeat of the drop. */
	function pattern(f: Frame, which: string, col: number, row: number, nc: number, nr: number, i: number) {
		const beat = Math.floor(f.beat);
		if (f.drop > 0.6 || (f.inBar === 0 && f.kick > 0.5 && f.finale)) return true;
		switch (which) {
			case 'wave': return ((col + row - beat) % 4 + 4) % 4 < 2;
			case 'checker': return (col + row + beat) % 2 === 0;
			case 'columns': return col === beat % nc || col === (beat + 2) % nc || col === (beat + 4) % nc;
			case 'scatter': return hash(i, beat) < 0.55;
			case 'rise': return nr - 1 - row <= (beat % (nr + 1));
			default: { const cx = (nc - 1) / 2, cy = (nr - 1) / 2, d = Math.max(Math.abs(col - cx), Math.abs(row - cy)); return Math.floor(d) === beat % Math.ceil(Math.max(cx, cy) + 1); }
		}
	}
	function windows(g: WG, B: Block, rs: ReturnType<typeof room>[], cl: number[][], onCount: number, cut: Cut) {
		const f = g.f, beat = Math.floor(f.beat), ww = B.ww;
		const pat = PATTERNS[(v.lights + Math.max(0, cut.chorusN) + (cut.n % 3)) % PATTERNS.length];
		const inks = f.finale ? [K.lamp, K.pinkL, K.lime, K.cyan] : [K.lamp, v.inks[Math.max(0, cut.chorusN) % v.inks.length]];
		lc.clearRect(0, 0, 512, 512);
		const sweep = f.runup > 0 ? Math.floor(f.runup * 16 * 4) : -1;
		B.wins.forEach(([wx, wy, wh], i) => {
			const r = rs[i], [col, row, nc, nr] = cl[i];
			let on = r.order < onCount && !r.empty;
			const lamp = on;
			if (cut.home) on = pattern(f, pat, col, row, nc, nr, i);
			if (sweep >= 0) on = on || (i % 16) === sweep % 16;
			if (!on && cut.home && lamp) { lc.fillStyle = r.light; lc.globalAlpha = 0.45; lc.fillRect(wx - 1, wy - 1, ww + 3, wh + 2); lc.globalAlpha = 1; return; }
			if (!on) return;
			const flick = cut.home ? 0.82 + 0.18 * (((beat + i) % 4 === 0) ? f.kick : 0) : 0.9 + 0.1 * Math.sin(g.time * 0.7 + r.ph);
			lc.fillStyle = cut.home ? inks[(col + row + (f.finale ? beat : 0)) % inks.length] : r.light;
			lc.globalAlpha = flick; lc.fillRect(wx - 1, wy - 1, ww + 3, wh + 2); lc.globalAlpha = 1;
			// what is in the room: a blind half down, a curtain, a plant on the sill, or just the lamp
			lc.fillStyle = 'rgba(7,16,15,0.55)';
			if (r.dress === 0) for (let y = wy; y < wy + wh * 0.45; y += 3) lc.fillRect(wx, y, ww, 1);
			else if (r.dress === 1) lc.fillRect(r.side ? wx : wx + ww - 6, wy, 6, wh);
			else if (r.dress === 2) { lc.fillRect(wx + 7, wy + wh - 6, 6, 6); lc.fillRect(wx + 5, wy + wh - 11, 10, 5); }
			else { lc.fillStyle = 'rgba(255,255,230,0.35)'; lc.fillRect(wx + ww / 2 - 3, wy + 4, 6, 3); }
		});
		lc.globalCompositeOperation = 'destination-in'; lc.drawImage(img[B.glass], 0, 0); lc.globalCompositeOperation = 'source-over';
		if (B.front && img[B.front]) lc.drawImage(img[B.front], 0, 0);
	}
	function block(g: WG, which: 'facade' | 'street', cut: Cut) {
		const { c, W, H, f } = g, B = BLOCKS[which], rs = rooms[which], P = img[B.pic];
		const h = hour(f.t), dark = clamp(h <= 1 ? 0.4 + h * 0.5 : 1.4 - (h - 1) * 0.6, 0.3, 0.95);
		const onCount = clamp(dark * 0.6 + f.energy * 0.5);
		const k = clamp((f.t - cut.t0) / Math.max(1, cut.t1 - cut.t0));
		// where the camera is: the home shot opens wide on the whole block, later returns frame a few floors close
		const r1 = hash(cut.n, 3), r2 = hash(cut.n, 7);
		// the facade is narrower than a wide screen: come in until the block fills it
		const s = which === 'facade' && W > 300 ? W / 300 : 1, vw = W / s, vh = H / s;
		const maxX = Math.max(0, P.width - vw), maxY = Math.max(0, P.height - vh);
		let cx = which === 'facade' ? clamp(256 - vw / 2 + (r1 - 0.5) * (W > H ? 20 : 200) + (k - 0.5) * 10, 0, maxX) : maxX * (0.5 + (r1 - 0.5) * 0.6) + (k - 0.5) * 14, cy: number;
		if (which === 'facade') cy = cut.home && cut.n % 2 === 0 ? lerp(maxY * 0.2, maxY * 0.45, k) : lerp(maxY * r2, maxY * (r2 * 0.7 + 0.15), k);
		else cy = lerp(maxY * (0.15 + r2 * 0.5), maxY * (0.2 + r2 * 0.5), k);
		cy -= f.barKick * 2;
		const horizon = (B.horizon - cy) * s;
		paintSky(c, g, 0, 0, W, Math.max(0, horizon), h, [W * 0.75, Math.max(14, horizon - 30)]);
		city.forEach((layer, li) => layer.forEach((b) => {
			const xx = Math.round((b.x * (li ? 1.3 : 1) - cx * (li ? 0.35 : 0.6)) % (W + 40) + (W + 40)) % (W + 40) - 20;
			const yy = Math.round(horizon - b.h * (li ? 0.6 : 0.9));
			c.fillStyle = li ? K.night : K.deep; c.fillRect(xx, yy, Math.round(b.w), Math.round(horizon - yy));
			for (const [u, q] of b.lit) if (u < dark) { c.fillStyle = q < 0.7 ? K.lamp : K.cyan; c.fillRect(xx + 2 + Math.floor(q * (b.w - 4)), yy + 3 + Math.floor(u * (horizon - yy - 6)), 1, 1); }
		}));
		c.save(); c.translate(-Math.round(cx * s), -Math.round(cy * s)); c.scale(s, s);
		c.drawImage(img[B.fg], 0, 0);
		windows(g, B, rs, cells[which], onCount, cut);
		c.drawImage(lit, 0, 0);
		B.wins.forEach(([wx, wy, wh], i) => {
			const r = rs[i]; if (!(cut.home || (r.order < onCount && !r.empty))) return;
			glow(c, wx + B.ww / 2, wy + wh / 2, 22 + (cut.home ? f.kick * 12 : 0), cut.home ? K.lamp : r.light, (cut.home ? 0.14 + f.kick * 0.12 : 0.07) * (0.4 + dark));
		});
		for (const [lx, ly] of B.lamps) { glow(c, lx, ly, 34, K.lamp, 0.35); beam(c, lx, ly + 2, 0, 100, 70, K.lamp, 0.18); }
		const carBar = Math.floor(f.bar / 2);
		if (hash(carBar, 3) < 0.6) {
			const q = (f.bar / 2) % 1, dir = hash(carBar, 4) < 0.5 ? 1 : -1, xx = dir > 0 ? lerp(60, 450, q) : lerp(450, 60, q);
			glow(c, xx, B.road, 18, K.pale, 0.5); beam(c, xx, B.road, dir * -Math.PI / 2, 120, 26, K.pale, 0.28);
		}
		c.restore();
	}

	/** The roof of the block: the parapet, the pigeons, the city beyond. */
	function roof(g: WG, cut: Cut) {
		const { c, W, H, f } = g, R = img.roof;
		const s = Math.max(1, Math.ceil(Math.max(W / R.width, H / R.height) * 100) / 100);
		const k = smooth(0, 1, clamp((f.t - cut.t0) / Math.max(1, cut.t1 - cut.t0)));
		const maxY = R.height * s - H, cy = Math.round(lerp(maxY * 0.8, maxY, k));
		const cx = Math.round((R.width * s - W) * (0.3 + 0.4 * hash(cut.n, 2) + 0.1 * k));
		const h = hour(f.t);
		c.save(); c.translate(-cx, -cy); c.scale(s, s); c.imageSmoothingEnabled = false;
		c.drawImage(R, 0, 0);
		sc.clearRect(0, 0, 512, 512);
		sc.save(); paintSky(sc, g, 0, 0, 512, 380, h, [lerp(120, 400, clamp(f.t / a.d)), 240]); sc.restore();
		sc.globalCompositeOperation = 'destination-out'; sc.drawImage(img.roof_fg, 0, 0); sc.globalCompositeOperation = 'source-over';
		c.drawImage(skyLayer, 0, 0);
		const dark = clamp(h);
		particles(30, 9, 0, 1e9, (i, _a, r1, r2) => { if (r1 * 0.9 < dark) { c.fillStyle = r2 < 0.8 ? K.lamp : K.cyan; c.fillRect(Math.round(10 + r2 * 480), Math.round(300 + r1 * 70), 1, 1); } });
		const P = anim.pigeons, F = anim.pigeon_fly;
		for (let i = 0; i < v.birds; i++) {
			const px = 140 + i * (290 / v.birds) + hash(i, 2) * 20, py = 457;
			if (pigeonsGone >= 0 && f.t > pigeonsGone) {
				const age = f.t - pigeonsGone - i * 0.12; if (age < 0) { spr(c, frameAt(P, hash(i, 1)), px, py); continue; }
				if (age < 2.5) spr(c, frameAt(F, Math.min(0.99, age * 1.4)), px + age * 60, py - age * age * 40, { flip: hash(i, 3) < 0.4 });
				continue;
			}
			const peck = Math.floor(f.beat / 2 + hash(i, 5) * 8) % 5 === 0;
			spr(c, frameAt(P, hash(i, 1) + (peck ? 1 / 12 : 0)), px, py, { flip: hash(i, 6) < 0.5 });
		}
		c.restore();
	}

	// ---- paint from the sleeve, thrown when a chorus lands ------------------------------------------------------------
	const inkOf = (im: Img) => { const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const q = cv.getContext('2d', { willReadFrequently: true })!; q.drawImage(im, 0, 0); const d = q.getImageData(0, 0, im.width, im.height).data; let best = '', bn = 1e18; const sum = [0, 0, 0]; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { sum[0] += d[i]; sum[1] += d[i + 1]; sum[2] += d[i + 2]; n++; } if (!n) return ''; for (const k of ACCENTS) { const h = [1, 3, 5].map((j) => parseInt(k.slice(j, j + 2), 16)); const e = h.reduce((s2, c2, j) => s2 + (c2 - sum[j] / n) ** 2, 0); if (e < bn) { bn = e; best = k; } } return best; };
	const blotsOk = (anim.blots ?? []).map((im, i) => [i, inkOf(im)] as const).filter(([, k]) => v.inks.includes(k)).map(([i]) => i);
	const blots: { t: number; x: number; y: number; v: number; s: number; flip: boolean }[] = [];
	const flying: { t: number; x: number; y: number; vx: number; vy: number; col: string; w: number }[] = [];
	let lastBar = -1;
	function splats(g: WG) {
		const { c, W, H, f } = g, B = anim.blots;
		const bar = Math.floor(f.bar), newBar = bar !== lastBar; lastBar = bar;
		// only at the drop (its first two bars) and through the last chorus
		const throwing = f.chorus && newBar && (f.dropAge < f.spb * 8 || f.finale);
		const ink = () => v.inks[Math.floor(x.rand() * v.inks.length)];
		if (v.paint === 'confetti' || v.paint === 'streamers') {
			if (throwing) for (let i = 0, n = f.dropAge < f.spb * 4 ? 40 : 14; i < n; i++) flying.push({ t: f.t, x: x.rand() * W, y: H * (0.1 + x.rand() * 0.4), vx: (x.rand() - 0.5) * 60, vy: -30 - x.rand() * 60, col: ink(), w: v.paint === 'streamers' ? 1 : 2 });
			while (flying.length > 160) flying.shift();
			for (const p of flying) {
				const age = f.t - p.t; if (age < 0 || age > 5) continue;
				const px = p.x + p.vx * age + v.wind * 20 * age, py = p.y + p.vy * age + 40 * age * age;
				c.fillStyle = p.col;
				if (p.w === 2) { const fl = Math.sin(age * 12 + p.x) > 0; c.fillRect(Math.round(px), Math.round(py), fl ? 2 : 1, 2); }
				else for (let k = 0; k < 8; k++) c.fillRect(Math.round(px + Math.sin(age * 6 + k * 0.7) * 2 - p.vx * k * 0.004), Math.round(py - k), 1, 1);
			}
			return;
		}
		if (v.paint === 'drips') {
			if (throwing) for (let i = 0, n = f.dropAge < f.spb * 4 ? 8 : 2; i < n; i++) flying.push({ t: f.t, x: Math.floor(x.rand() * W), y: 0, vx: 0, vy: 30 + x.rand() * 50, col: ink(), w: 2 + Math.floor(x.rand() * 4) });
			while (flying.length > 50) flying.shift();
			for (const p of flying) {
				const age = f.t - p.t; if (age < 0 || age > 6) continue;
				const len = Math.min(H * 1.2, p.vy * age), a2 = age < 4 ? 1 : 1 - (age - 4) / 2;
				c.globalAlpha = a2; c.fillStyle = p.col; c.fillRect(p.x, 0, p.w, Math.round(len));
				c.beginPath(); c.arc(p.x + p.w / 2, len, p.w * 0.75, 0, TAU); c.fill(); c.globalAlpha = 1;
			}
			return;
		}
		if (!B || !blotsOk.length) return;
		if (throwing) {
			const n = f.dropAge < f.spb * 4 ? 2 : 1;
			for (let i = 0; i < n; i++) blots.push({ t: f.t, x: x.rand() * W, y: x.rand() * H * 0.8, v: blotsOk[Math.floor(x.rand() * blotsOk.length)], s: 1, flip: x.rand() < 0.5 });
		}
		while (blots.length > 10) blots.shift();
		for (const b of blots) {
			const age = f.t - b.t; if (age < 0 || age > 5) continue;
			const grow = Math.min(1, age / 0.08), drip = Math.max(0, age - 0.6) * 6, al = age < 3 ? 1 : 1 - (age - 3) / 2;
			const im = B[b.v]; if (!im) continue;
			spr(c, im, b.x, b.y + drip, { ax: 0.5, ay: 0.5, s: b.s * grow, flip: b.flip, a: al, snap: true });
		}
	}

	/** Weather over the places it falls on: rain (and rain on glass), snow, fog, things on the wind, lightning. */
	let bolt = -9, boltX = 0;
	function weather(g: WG, P: PlaceDef) {
		const { c, W, H, f, post } = g, heavy = f.chorus ? 1 : 0.6, w = v.wind;
		if (!P.out && !P.glass) return;
		const thin = P.out ? 1 : 0.4;
		if (v.weather === 'rain') {
			const n = Math.round((v.time === 'storm' ? 200 : 110) * heavy * thin);
			c.fillStyle = K.mint; c.globalAlpha = 0.5;
			particles(n, 21, f.t, 0.6, (i, age, r1, r2) => { const x0 = r1 * (W + 60) - 30 + w * 40 * age, y0 = -10 + age / 0.6 * (H + 20); for (let k = 0; k < 4; k++) c.fillRect(Math.round(x0 - w * k), Math.round(y0 - k * 2), 1, 2); if (P.out && age > 0.55 && r2 < 0.3) { c.fillRect(Math.round(x0) - 2, H - 3, 1, 1); c.fillRect(Math.round(x0) + 2, H - 3, 1, 1); } });
			c.globalAlpha = 1;
		} else if (v.weather === 'snow') {
			particles(Math.round((100 * heavy + 40) * thin), 23, f.t, 9, (i, age, r1, r2, r3) => { const x0 = r1 * W + Math.sin(age * 1.3 + r3 * 9) * 6 + w * 12 * age, y0 = -4 + age / 9 * (H + 8); c.fillStyle = r2 < 0.2 ? K.mint : K.bone; c.fillRect(((Math.round(x0) % W) + W) % W, Math.round(y0), r2 < 0.12 ? 2 : 1, r2 < 0.12 ? 2 : 1); });
		} else if (v.weather === 'fog' && P.out) {
			for (let i = 0; i < 4; i++) { const y = H * (0.3 + i * 0.18) + Math.sin(f.t * 0.2 + i) * 6; const gr = c.createLinearGradient(0, y - 18, 0, y + 18); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, K.mint); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = 0.13 + 0.04 * Math.sin(f.t * 0.3 + i * 2); c.fillStyle = gr; c.fillRect(0, y - 18, W, 36); }
			c.globalAlpha = 1;
		} else if (v.weather === 'wind' && P.out) {
			particles(Math.round(22 * heavy + 6), 25, f.t, 4, (i, age, r1, r2, r3) => { const x0 = w > 0 ? -10 + age / 4 * (W + 20) : W + 10 - age / 4 * (W + 20), y0 = r1 * H + Math.sin(age * 3 + r3 * 7) * 10; c.fillStyle = r2 < 0.5 ? K.dim : r2 < 0.8 ? K.pale : K.lamp; const spin = Math.sin(age * 9 + r3 * 5); c.fillRect(Math.round(x0), Math.round(y0), spin > 0 ? 3 : 1, spin > 0 ? 1 : 2); });
		}
		if (v.time === 'storm' && P.out) {
			if (f.hit > 0.92 && f.t - bolt > 2 && hash(Math.floor(f.t * 4), 5) < 0.6) { bolt = f.t; boltX = 0.2 + hash(f.t, 2) * 0.6; }
			const age = f.t - bolt;
			if (age >= 0 && age < 0.25) post.flash = [K.bone, (0.25 - age) * 1.6];
		}
	}
	/** A tape deck's words in the corner, for the songs that have one. */
	function deck(g: WG) {
		if (!v.deck) return;
		const { c, W, H, f } = g, m = Math.floor(f.t / 60), sec = Math.floor(f.t % 60);
		const tc = `0:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
		if (v.deck === 'rec') { if (Math.floor(g.time * 1.5) % 2 === 0) { c.fillStyle = K.red; c.beginPath(); c.arc(9, 9, 3, 0, TAU); c.fill(); } text(c, 'REC', 15, 6, K.bone); }
		else text(c, 'PLAY  SP', 6, 6, K.bone);
		text(c, tc, W - 6, H - 12, K.bone, 1, 1);
	}

	return {
		pal: TONES[v.tone] ? [...TONES[v.tone]!, ...PAL.slice(10)] : undefined,
		draw(g: WG) {
			const { c, W, H, f, post } = g;
			const cut = cutAt(f.t);
			if (f.drop > 0.99 && pigeonsGone < 0) pigeonsGone = f.t;
			c.fillStyle = K.ink; c.fillRect(0, 0, W, H);
			if (cut.place === 'facade' || cut.place === 'street') block(g, cut.place, cut);
			else if (cut.place === 'roof') roof(g, cut);
			else scene(g, cut);
			post.shot = cut.place;
			weather(g, PLACES[cut.place]);
			splats(g);
			deck(g);
			// the moment a chorus lands: a flash of the sleeve's cyan; the last chorus, pink
			if (f.drop > 0) post.flash = [f.finale ? K.pinkL : K.cyan, f.drop * f.drop * 0.3];
			if (f.chorus) post.zoom = 1 + f.barKick * 0.015;
			if (f.runup > 0) post.zoom = Math.max(post.zoom, 1 + f.runup * 0.04);
			post.fade = Math.max(f.t < 1.5 ? 1 - f.t / 1.5 : 0, smooth(f.d - 3, f.d, f.t));
			post.crt = 0.6; post.dither = 0.1;
			post.wobble = f.hit > 0.92 && f.chorus ? [1, 3, 4] : [0, 0, 0];
		},
	};
}

function lerpHex(a: string, b: string, k: number) {
	const p = (h: string) => h.startsWith('rgb') ? h.slice(4, -1).split(',').map(Number) : [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b), kk = clamp(k);
	return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * kk)).join(',')})`;
}
const rgbOf = (s: string) => s;

const world: WorldDef = {
	id: 'windows', pal: PAL, short: 192,
	img: {
		facade: 'facade.png', facade_fg: 'facade_fg.png', facade_glass: 'facade_glass.png', street: 'street.png', street_fg: 'street_fg.png', street_glass: 'street_glass.png', street_front: 'street_front.png', roof: 'roof.png', roof_fg: 'roof_fg.png', train: 'train.png',
		...Object.fromEntries(SCENES.map((n) => ['sc_' + n, `sc_${n}.png`])),
	},
	anim: { blots: ['blots.png', 16], pigeons: ['pigeons.png', 12], pigeon_fly: ['pigeon_fly.png', 7] },
	create,
};
export default world;
