// HOME VIDEO: the demos as a family's camcorder tape. Not a stage show, not a band: ordinary days. The backyard with
// the sprinkler going, the garden from the deck, the beach, two parks, a snow day and a snowball fight in the street,
// the driveway, the drive home through the windscreen, the lake and the cabin, a birthday table, kids eating cake,
// Christmas morning, gran's front room, the TV in the living room, the front hall with its coats, the washing-up,
// a barbecue, a school hall before the play, a fairground at dusk, lanterns in the yard, a campfire.
//
// Someone edited the tape together in camera: a new clip every 2-4 bars in the verses and every 1-2 bars in the
// choruses, joined with what a camcorder does (the picture rolling in as REC starts, fast-forward streaks, a cut
// with a tracking glitch, a hand over the lens), each song walking its own order through the places and never
// back to one within ~40 s. Choruses are shot brighter and warmer, the camera shakier, and the places busier
// (the sprinkler turned up, fireworks over the roof, sparklers, confetti thrown at the lens); nobody dances.
//
// Every song gets its own tape (see `version`): the order of the clips, the season (the foliage changes colour
// with it, and some places only happen in their season), how worn the tape is, what the viewfinder shows, how
// shaky the hands are, how the clips are joined, and what the celebrations throw. The record a demo belongs to
// tints the whole tape toward that record's colours.
//
// No dates or years appear anywhere: the counter is a tape counter.
import type { WorldDef, WG, Ctx } from '../world.ts';
import { clamp, glow, hash, lerp, smooth, spr, frameAt, TAU, particles, rng, hex, flat, beam, type Img } from '../kit.ts';
import { text, textWidth } from '../font.ts';

const PAL = ['#0e0a10', '#1d1620', '#2f2530', '#45363f', '#604b4f', '#806660', '#a38672', '#c5a68b', '#dfc8a9', '#f4e8cf', '#c4566c', '#e9998c', '#f1c463', '#5c8768', '#9fc189', '#4d7290', '#97b9c6', '#2d4b48'];
const K = { ink: PAL[0], night: PAL[1], deep: PAL[2], plum: PAL[3], brown: PAL[4], clay: PAL[5], tan: PAL[6], sand: PAL[7], cream: PAL[8], bone: PAL[9], red: PAL[10], salmon: PAL[11], gold: PAL[12], green: PAL[13], leaf: PAL[14], blue: PAL[15], sky: PAL[16], pine: PAL[17] };
// the records' own colours (art/worlds/palettes.json), so a demo's tape leans toward the record it became
const ERA: Record<string, string[]> = {
	windows: ['#07100f', '#0f2120', '#16302e', '#1f4440', '#2b5c55', '#3d7a6e', '#5a9a86', '#86b9a0', '#c2dcc0', '#eef3e0', '#19c3d0', '#0d6f8a', '#e0508a', '#f39ab8', '#b9d43a', '#c8342c', '#f2c94c', '#8a6a2e'],
	lacuna: ['#0b0a0a', '#2a2726', '#4f4a46', '#7d7671', '#aaa39b', '#d3cdc3', '#efeae0', '#fbf8f1', '#b8322a', '#7a1f1b', '#6f8fa6', '#3b5266'],
	aspic: ['#0a0807', '#1d1713', '#352a22', '#574536', '#806650', '#ad9175', '#d8c3a3', '#f3e9d2', '#7a1c1a', '#b33a24', '#e0a040', '#f6d27a', '#3f5a4c', '#6f8c6a'],
	sketch: ['#1a1a1f', '#3a3a40', '#5c5c63', '#84848a', '#ababaf', '#d0cfc8', '#e9e5d6', '#f6f2e4', '#19c3d0', '#0d8fa0', '#e05a7a', '#f2a3b5', '#d8c25a', '#c8463a'],
	tape: ['#0a0a0c', '#17181d', '#262a31', '#39414a', '#4f6670', '#6e8e94', '#a9c2bd', '#e6e0c8', '#fbf5e1', '#c2382e', '#e86a4a', '#f0b23c', '#3a6ea8', '#7aa6d6'], // (its violet left out: a tape should not turn purple)
};
const eraOf = (g: string | null | undefined) => {
	if (!g) return 'tape';
	if (g.startsWith('MERIDIAN')) return 'windows';
	if (g.startsWith('Your Lacuna')) return 'lacuna';
	if (g.startsWith('Waylaid')) return 'aspic';
	if (g.startsWith('Post Meridian')) return 'sketch';
	return 'tape';
};
// the season repaints the foliage slots (green, leaf, pine) and a little of the light
const SEASON: Record<string, Record<number, string>> = {
	summer: {},
	spring: { 13: '#6f9a6a', 14: '#b9d79a', 11: '#f0a8a0' },
	autumn: { 13: '#a2683a', 14: '#dca24c', 17: '#5a3e2c' },
	winter: { 13: '#64766e', 14: '#a9b8ab', 17: '#33433f', 16: '#a9c3cf' },
};

type ClipId = 'backyard' | 'garden' | 'beach' | 'park' | 'park2' | 'snow' | 'snowstreet' | 'driveway' | 'car' | 'lake' | 'cabin' | 'birthday' | 'living' | 'yard' | 'campfire'
	| 'stage' | 'bbq' | 'fair' | 'hall' | 'sink' | 'presents' | 'gran' | 'cake';
type Trans = 'intro' | 'cut' | 'rec' | 'ff' | 'rew' | 'hand';

/** The song's own tape, chosen once from its number. */
function version(n: number) {
	const r = rng(n * 7919 + 101), pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
	const season = pick(['summer', 'summer', 'summer', 'autumn', 'winter', 'spring'] as const);
	return {
		season,
		/** the order of the clips: one long day into night, or all over the place */
		day: pick(['allday', 'allday', 'shuffle'] as const),
		/** how shaky the hands are */
		shake: pick([0.35, 0.6, 0.8, 1, 1, 1.3, 1.7]),
		/** how worn the tape is */
		wear: pick([0.12, 0.25, 0.4, 0.4, 0.6, 0.85]),
		cast: pick(['warm', 'warm', 'magenta', 'green', 'faded', 'cool'] as const),
		eraK: 0.18 + r() * 0.2,
		/** what the viewfinder shows */
		osd: pick(['cam', 'cam', 'vcr', 'vcr', 'bare'] as const),
		counter: r() < 0.75, counter0: 60 + Math.floor(r() * 5400),
		joins: pick(['cuts', 'mixed', 'mixed', 'ff'] as const),
		party: pick(['confetti', 'bubbles', 'streamers', 'sparkles', 'confetti'] as const),
		bridge: pick(['slow', 'slow', 'pause', 'plain'] as const),
		zoomy: pick([0.25, 0.5, 0.8, 1.1]),
		intro: pick(['blue', 'lens', 'waver', 'tracking', 'blue'] as const),
		shy: r() < 0.5, bye: r() < 0.6,
		wob: pick([0, 0.3, 0.5, 0.8]),
		seed: Math.floor(r() * 1e6),
	};
}
type V = ReturnType<typeof version>;

// ---- colour -------------------------------------------------------------------------------------------------------
const toHex = (c: number[]) => '#' + c.map((x) => Math.round(clamp(x, 0, 255)).toString(16).padStart(2, '0')).join('');
function tapeColours(v: V, era: string) {
	const E = ERA[era].map(hex), S = SEASON[v.season] ?? {};
	const cast: Record<string, [number, number, number]> = { warm: [10, 2, -10], magenta: [9, -5, 3], green: [-6, 8, -4], faded: [6, 4, 0], cool: [-6, 0, 10] };
	const wash = v.cast === 'faded' ? 0.35 : 0.12;
	return PAL.map((h, i) => {
		let c = hex(S[i] ?? h) as number[];
		const cc = cast[v.cast]; c = c.map((x, j) => x + cc[j] * (0.4 + (i < 10 ? 0.6 * (1 - Math.abs(i - 5) / 5) : 0.3)));
		// toward the record: the nearest of its colours, by how a person sees them
		let best = E[0], bd = 1e9;
		for (const e of E) { const d = (e[0] - c[0]) ** 2 * 0.3 + (e[1] - c[1]) ** 2 * 0.59 + (e[2] - c[2]) ** 2 * 0.11; if (d < bd) { bd = d; best = e; } }
		c = c.map((x, j) => lerp(x, best[j], v.eraK * (i < 10 ? 1 : 0.5)));
		// washed out: toward grey, and the blacks lifted like a worn tape
		const y = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
		c = c.map((x) => lerp(x, y, wash) * (1 - wash * 0.15) + wash * 22);
		return toHex(c);
	});
}

// ---- the clips ----------------------------------------------------------------------------------------------------
interface T {
	t: number; beat: number; kick: number; ch: number; drop: number; dropAge: number; age: number; len: number; finale: boolean;
	seed: number; spb: number; energy: number; runup: number; left: number; time: number; chorus: boolean; live: boolean;
}
interface ClipDef {
	bg: string; light: number; seasons: string; calm: boolean; party: boolean; out: boolean;
	/** framings: centre x, centre y (backdrop pixels), zoom */
	shots: [number, number, number][];
}
const ANY = 'summer spring autumn winter';
const CLIPS: Record<ClipId, ClipDef> = {
	backyard: { bg: 'backyard', light: 0, seasons: 'summer spring', calm: true, party: true, out: true, shots: [[256, 200, 1], [270, 210, 1.5], [120, 200, 1.4], [400, 200, 1.4]] },
	garden: { bg: 'garden', light: 0, seasons: 'summer spring', calm: true, party: true, out: true, shots: [[256, 220, 1], [220, 240, 1.5], [400, 230, 1.4]] },
	beach: { bg: 'beach', light: 0, seasons: 'summer', calm: true, party: true, out: true, shots: [[256, 200, 1], [200, 230, 1.4], [330, 220, 1.4]] },
	park: { bg: 'park', light: 0, seasons: 'autumn spring', calm: true, party: true, out: true, shots: [[256, 200, 1], [256, 210, 1.5], [180, 220, 1.3]] },
	park2: { bg: 'park2', light: 0, seasons: 'autumn', calm: true, party: true, out: true, shots: [[256, 220, 1], [240, 200, 1.4], [420, 250, 1.5]] },
	snow: { bg: 'snow', light: 0, seasons: 'winter', calm: true, party: true, out: true, shots: [[256, 230, 1], [160, 260, 1.4], [380, 250, 1.4]] },
	snowstreet: { bg: 'snowstreet', light: 0, seasons: 'winter', calm: true, party: true, out: true, shots: [[256, 240, 1], [180, 280, 1.4], [380, 220, 1.4]] },
	driveway: { bg: 'driveway', light: 0, seasons: 'summer spring autumn', calm: true, party: true, out: true, shots: [[256, 220, 1], [200, 220, 1.4], [400, 240, 1.4]] },
	car: { bg: 'car', light: 1, seasons: ANY, calm: true, party: true, out: false, shots: [[256, 170, 1], [250, 180, 1.4], [330, 160, 1.3]] },
	lake: { bg: 'lake', light: 1, seasons: 'summer', calm: true, party: true, out: true, shots: [[200, 240, 1], [150, 275, 1.4], [230, 235, 1.25]] },
	cabin: { bg: 'cabin', light: 1, seasons: 'summer autumn', calm: true, party: true, out: true, shots: [[256, 220, 1], [150, 170, 1.5], [330, 200, 1.4]] },
	bbq: { bg: 'bbq', light: 1, seasons: 'summer spring', calm: true, party: true, out: true, shots: [[256, 144, 1], [180, 140, 1.5], [400, 160, 1.4]] },
	fair: { bg: 'fair', light: 1, seasons: 'summer spring autumn winter', calm: true, party: true, out: true, shots: [[256, 144, 1], [200, 100, 1.4], [420, 150, 1.4], [90, 140, 1.5]] },
	birthday: { bg: 'birthday', light: 2, seasons: ANY, calm: true, party: true, out: false, shots: [[258, 220, 1], [262, 205, 1.7], [256, 240, 1.3]] },
	cake: { bg: 'cake', light: 2, seasons: ANY, calm: true, party: true, out: false, shots: [[247, 142, 1], [200, 170, 1.5], [330, 160, 1.4]] },
	presents: { bg: 'presents', light: 2, seasons: 'winter', calm: true, party: true, out: false, shots: [[256, 144, 1], [200, 160, 1.5], [400, 150, 1.4]] },
	gran: { bg: 'gran', light: 2, seasons: ANY, calm: true, party: true, out: false, shots: [[256, 144, 1], [190, 160, 1.5], [280, 170, 1.4]] },
	hall: { bg: 'hall', light: 2, seasons: ANY, calm: true, party: true, out: false, shots: [[256, 144, 1], [265, 120, 1.5], [120, 150, 1.4]] },
	sink: { bg: 'sink', light: 2, seasons: ANY, calm: true, party: true, out: false, shots: [[256, 144, 1], [230, 160, 1.5], [360, 140, 1.4]] },
	stage: { bg: 'stage', light: 2, seasons: ANY, calm: true, party: true, out: false, shots: [[256, 144, 1], [270, 110, 1.5], [256, 180, 1.3]] },
	living: { bg: 'living', light: 2, seasons: 'autumn winter spring summer', calm: true, party: true, out: false, shots: [[200, 220, 1], [110, 175, 1.6], [180, 260, 1.3]] },
	yard: { bg: 'yard', light: 3, seasons: ANY, calm: true, party: true, out: true, shots: [[256, 230, 1], [200, 260, 1.4], [330, 210, 1.4]] },
	campfire: { bg: 'campfire', light: 3, seasons: 'summer autumn spring', calm: true, party: true, out: true, shots: [[256, 230, 1], [256, 245, 1.5], [180, 240, 1.3]] },
};

interface Seg {
	t0: number; t1: number; b0: number; s0: number; clip: ClipId; kind: string; chorus: boolean; finale: boolean; first: boolean; drop: boolean;
	trans: Trans; f0: [number, number]; f1: [number, number]; z0: number; z1: number; snap: boolean; seed: number;
}

function create(x: Ctx) {
	const { img, anim, a } = x, v = version(x.variant), era = eraOf(x.meta?.g);
	const A = (n: string) => anim[n] ?? [];
	const isCh = (k: string) => k === 'chorus' || k === 'peak';

	// ---- the tape's clips: the season's, in the order of the day (or shuffled)
	const r = rng(v.seed + 7);
	let pool = (Object.keys(CLIPS) as ClipId[]).filter((k) => CLIPS[k].seasons.includes(v.season) && img[CLIPS[k].bg]);
	if (pool.length < 4) pool = (Object.keys(CLIPS) as ClipId[]).filter((k) => img[CLIPS[k].bg]);
	if (!pool.length) pool = ['backyard'];
	for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
	if (v.day === 'allday') pool.sort((p, q) => CLIPS[p].light - CLIPS[q].light);

	// ---- the edit: cuts on bar lines, a new clip every 2-4 bars in a verse and every 1-2 in a chorus ------------------
	const beats = a.b.length > 8 ? a.b : Array.from({ length: Math.ceil(a.d / 0.5) }, (_, i) => i * 0.5);
	const bars: number[] = []; for (let i = Math.max(0, a.bar | 0); i < beats.length; i += 4) bars.push(beats[i]);
	const beatAt = (t: number) => { let lo = 0, hi = beats.length; while (lo < hi) { const m = (lo + hi) >> 1; if (beats[m] <= t) lo = m + 1; else hi = m; } const i = Math.max(0, lo - 1), b0 = beats[i] ?? 0, b1 = beats[i + 1] ?? b0 + 0.5; return i + clamp((t - b0) / Math.max(0.05, b1 - b0), 0, 1); };
	const secs = a.s.length ? a.s : [[0, a.d, 'verse', 50] as [number, number, string, number]];
	const nCh = secs.filter((s) => isCh(s[2])).length;
	const segs: Seg[] = [];
	const used = new Map<ClipId, number>(); let ptr = 0, chSeen = 0;
	/** the next clip along the song's order that hasn't been seen for 40 s (else the longest unseen) */
	const take = (t0: number, prev: ClipId | undefined) => {
		const L = pool.length;
		for (let k = 0; k < L; k++) { const q = pool[(ptr + k) % L]; if (q !== prev && t0 - (used.get(q) ?? -99) >= 40) { ptr += k + 1; return q; } }
		let best = pool[0], bt = 1e9; for (const q of pool) { const u = used.get(q) ?? -99; if (q !== prev && u < bt) { bt = u; best = q; } }
		return best;
	};
	secs.forEach(([s0, s1, kind]) => {
		const ch = isCh(kind), last = ch && chSeen === nCh - 1 && nCh > 1; if (ch) chSeen++;
		const inner = bars.filter((b) => b > s0 + 0.3 && b < s1 - 0.3);
		const barLen = inner.length > 1 ? (inner[inner.length - 1] - inner[0]) / (inner.length - 1) : 2;
		const nb = ch ? clamp(Math.round((last ? 3 : 4) / barLen), 1, 3) : clamp(Math.round((kind === 'bridge' ? 8 : 6.5) / barLen), 2, 4);
		const edges = [s0];
		if (inner.length) inner.forEach((b, i) => { if ((i + 1) % nb === 0 && s1 - b > barLen * 0.9) edges.push(b); });
		else for (let t = s0 + 6; t < s1 - 3; t += 6) edges.push(t);
		edges.push(s1);
		// where no beats were found (a free intro, a held chord) the camera still moves on: no piece longer than ~8 s
		for (let j = edges.length - 1; j > 0; j--) { const len = edges[j] - edges[j - 1], n = Math.ceil(len / 8); for (let q = n - 1; q > 0; q--) edges.splice(j, 0, edges[j - 1] + (len * q) / n); }
		for (let j = 0; j < edges.length - 1; j++) {
			const t0 = edges[j], t1 = edges[j + 1], prev = segs[segs.length - 1]?.clip;
			const clip = take(t0, prev); used.set(clip, t0);
			const seed = Math.floor(hash(segs.length, v.seed) * 1e6);
			const sh = CLIPS[clip].shots, s1_ = sh[seed % sh.length], s2_ = sh[(seed >> 3) % sh.length];
			const mode = hash(seed, 3), zoom = v.zoomy;
			let z0 = s1_[2], z1 = s1_[2], f0: [number, number] = [s1_[0], s1_[1]], f1: [number, number] = [s1_[0], s1_[1]];
			if (mode < 0.3 * zoom + 0.15) z1 = z0 + 0.2 + zoom * 0.25; // a slow push in
			else if (mode < 0.5 * zoom + 0.3) { z0 = s1_[2] + 0.2 + zoom * 0.25; z1 = s1_[2]; } // pulling back to see everyone
			else if (mode < 0.85) { f1 = [s2_[0], s2_[1]]; z1 = s2_[2]; } // a pan to something else
			let trans: Trans = 'cut';
			const fresh = j === 0, h = hash(seed, 5);
			if (segs.length === 0) trans = 'intro';
			else if (!fresh) trans = ch ? (h < 0.25 ? 'rec' : 'cut') : v.shy && h < 0.12 ? 'hand' : h < 0.55 ? 'rec' : 'cut';
			else if (ch && v.joins === 'cuts') trans = 'cut';
			else if (ch) trans = h < (v.joins === 'ff' ? 0.5 : 0.3) ? 'ff' : h < 0.4 ? 'rew' : 'cut';
			else if (v.joins === 'ff') trans = h < 0.55 ? 'ff' : h < 0.75 ? 'rew' : 'cut';
			else if (v.joins === 'mixed') trans = h < 0.25 ? 'ff' : h < 0.4 ? 'rew' : h < 0.65 ? 'rec' : 'cut';
			else trans = h < 0.3 ? 'rec' : 'cut';
			segs.push({ t0, t1, b0: beatAt(t0), s0, clip, kind, chorus: ch, finale: last, first: fresh, drop: ch && fresh, trans, f0, f1, z0, z1, snap: ch && fresh, seed });
		}
	});
	let segI = 0;
	const segAt = (t: number) => {
		if (segI >= segs.length) segI = 0;
		while (segI > 0 && t < segs[segI].t0) segI--;
		while (segI < segs.length - 1 && t >= segs[segI].t1) segI++;
		return segI;
	};

	// ---- canvases ----------------------------------------------------------------------------------------------------
	const mk = () => { const cv = document.createElement('canvas'); cv.width = cv.height = 8; return [cv, cv.getContext('2d')!] as const; };
	const [soft, sc] = mk(), [blur, bc] = mk(), [bleed, lc] = mk(), [scratch, xc] = mk();
	const fit = (cv: HTMLCanvasElement, w: number, h: number) => { if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } };

	// ---- people and things ------------------------------------------------------------------------------------------
	const who = (c: CanvasRenderingContext2D, im: Img | undefined, px: number, py: number, s = 1, flip = false, a = 1) => spr(c, im, px, py, { s, flip, a, snap: false });
	/** A firework: a ring of sparks thrown out, falling and fading. */
	function burst(c: CanvasRenderingContext2D, bx: number, by: number, age: number, col: string, n: number, rad: number) {
		if (age < 0 || age > 1.8) return;
		const k = 1 - Math.pow(1 - Math.min(1, age / 0.9), 3), fall = age * age * 14, a = age < 1 ? 1 : 1 - (age - 1) / 0.8;
		if (age < 0.25) glow(c, bx, by, rad * 1.2, col, (0.25 - age) * 3);
		c.fillStyle = col; c.globalAlpha = a;
		for (let i = 0; i < n; i++) {
			const an = (i / n) * TAU + hash(i, bx) * 0.2, rr = rad * k * (0.7 + 0.3 * hash(i, by));
			const px = bx + Math.cos(an) * rr, py = by + Math.sin(an) * rr + fall;
			c.fillRect(Math.round(px), Math.round(py), 1, 1);
			if (age < 0.9) c.fillRect(Math.round(bx + Math.cos(an) * rr * 0.8), Math.round(by + Math.sin(an) * rr * 0.8 + fall), 1, 1);
		}
		c.globalAlpha = 1;
	}
	/** A sparkler's fizz at a point, and the trail it writes in the air. */
	function sparkler(c: CanvasRenderingContext2D, sx: number, sy: number, tt: number, beat: number, big: number, seed: number) {
		glow(c, sx, sy, 10 + big * 6, K.gold, 0.55 + 0.2 * hash(Math.floor(tt * 20), seed));
		c.fillStyle = K.bone; c.fillRect(Math.round(sx), Math.round(sy), 1, 1);
		particles(10 + Math.round(big * 10), seed, tt, 0.35, (i, age, r1, r2) => {
			const an = r1 * TAU, d = age * (6 + r2 * 10 * (1 + big));
			c.fillStyle = r2 < 0.5 ? K.gold : K.bone; c.globalAlpha = 1 - age;
			c.fillRect(Math.round(sx + Math.cos(an) * d), Math.round(sy + Math.sin(an) * d + age * age * 6), 1, 1);
		});
		c.globalAlpha = 1;
		if (big > 0.1) {
			// writing in the air: a loop that the slow shutter smears
			for (let k = 0; k < 14; k++) {
				const ph = beat * 0.5 - k * 0.035, an = ph * TAU;
				const px = sx + Math.cos(an) * 7 * big - 7 * big, py = sy + Math.sin(an * 2) * 4 * big;
				c.fillStyle = k < 4 ? K.bone : K.gold; c.globalAlpha = (1 - k / 14) * big;
				c.fillRect(Math.round(px), Math.round(py), 1, 1);
			}
			c.globalAlpha = 1;
		}
	}
	function splash(c: CanvasRenderingContext2D, sx: number, sy: number, age: number) {
		if (age < 0 || age > 1.6) return;
		c.fillStyle = K.bone;
		for (let i = 0; i < 18; i++) {
			const an = -Math.PI / 2 + (hash(i, 3) - 0.5) * 1.8, sp = 30 + hash(i, 4) * 50;
			const px = sx + Math.cos(an) * sp * age, py = sy + Math.sin(an) * sp * age + 90 * age * age;
			if (py < sy + 2) { c.globalAlpha = 1 - age / 1.6; c.fillRect(Math.round(px), Math.round(py), hash(i, 5) < 0.3 ? 2 : 1, 1); }
		}
		c.strokeStyle = K.sky; c.globalAlpha = Math.max(0, 1 - age / 1.6); c.lineWidth = 1;
		for (const k of [0.6, 1]) { c.beginPath(); c.ellipse(sx, sy, 4 + age * 30 * k, 1.5 + age * 7 * k, 0, 0, TAU); c.stroke(); }
		c.globalAlpha = 1;
	}
	/** A lawn sprinkler sweeping over two bars from its head at (hx, hy); turned up in the choruses. */
	function sprinkle(c: CanvasRenderingContext2D, T: T, hx: number, hy: number, sc: number) {
		const up = (1 + T.ch * 0.35) * sc, sweep = (b: number) => Math.sin((b / 8) * TAU) * 0.95;
		particles(110, 7, T.t, 1.0, (i, age, r1, r2) => {
			const born = T.beat - age / T.spb, an = sweep(born) + (r1 - 0.5) * 0.12, sp = (58 + r2 * 14) * up;
			const px = hx + Math.sin(an) * sp * age * 1.4, py = hy - Math.cos(an) * sp * age * 1.6 + 70 * age * age;
			if (py > hy + 4) return;
			c.fillStyle = r2 < 0.15 && T.ch > 0.3 ? K.gold : r2 < 0.6 ? K.bone : K.sky; c.globalAlpha = 0.85; c.fillRect(Math.round(px), Math.round(py), 1, 2);
		});
		c.globalAlpha = 1;
	}
	const crossing = (tt: number, period: number, phase: number, x0: number, x1: number) => { const k = ((tt / period + phase) % 1 + 1) % 1; return lerp(x0, x1, k); };

	// ---- what happens in each clip (backdrop pixels) -----------------------------------------------------------------
	const draws: Record<ClipId, (c: CanvasRenderingContext2D, T: T, g: WG) => void> = {
		backyard(c, T) {
			// the sprinkler sweeps across over two bars; in the choruses it is turned up
			const hx = 270, hy = 224, up = 1 + T.ch * 0.35;
			const sweep = (b: number) => Math.sin((b / 8) * TAU) * 0.95;
			particles(130, 3, T.t, 1.0, (i, age, r1, r2) => {
				const born = T.beat - (age * 1.0) / T.spb, an = sweep(born) + (r1 - 0.5) * 0.12, sp = (58 + r2 * 14) * up;
				const tt = age * 1.0, px = hx + Math.sin(an) * sp * tt * 1.4, py = hy - Math.cos(an) * sp * tt * 1.6 + 70 * tt * tt;
				if (py > hy + 4) return;
				c.fillStyle = r2 < 0.15 && T.ch > 0.3 ? K.gold : r2 < 0.6 ? K.bone : K.sky; c.globalAlpha = 0.85;
				c.fillRect(Math.round(px), Math.round(py), 1, 2);
			});
			c.globalAlpha = 1;
			// kids run through it in the choruses; the dog keeps up
			if (T.ch > 0.05) {
				const run = A('run_a'), run2 = A('run_b');
				const x1 = crossing(T.t, T.spb * 16, 0.1, -40, 560), x2 = crossing(T.t, T.spb * 16, 0.55, 560, -40);
				who(c, frameAt(run, T.beat), x1, 236, 0.9);
				who(c, frameAt(run2, T.beat + 0.3), x2, 232, 0.85, true);
				who(c, frameAt(A('dog'), T.beat), x1 - 45, 240, 0.7);
			} else {
				const dx = crossing(T.t, T.spb * 32, hash(T.seed, 1), -60, 580);
				who(c, frameAt(A('dog'), T.beat * 0.8), dx, 238, 0.7);
			}
		},
		beach(c, T) {
			// waves come in on the bar
			const ph = (T.beat / 4) % 1;
			c.fillStyle = K.bone;
			for (let k = 0; k < 3; k++) {
				const q = (ph + k / 3) % 1, y = Math.round(lerp(BEACH.sea0, BEACH.sea1, q));
				c.globalAlpha = Math.sin(q * Math.PI) * 0.8;
				for (let xx = 0; xx < BEACH.x1 - k * 30; xx += 6) { const w = 3 + Math.round(2 * Math.sin(xx * 0.3 + k + T.t)); c.fillRect(xx, y + Math.round(Math.sin(xx * 0.05 + k) * 2), w, 1); }
			}
			c.globalAlpha = 1;
			// gulls
			const G = A('gull');
			for (let i = 0; i < 3; i++) who(c, frameAt(G, T.beat * 0.5 + i * 0.3), crossing(T.t, 14 + i * 3, hash(i, T.seed), -20, 540), 50 + i * 18 + Math.sin(T.t + i) * 6, 0.8, false);
			who(c, A('digger')[T.seed % Math.max(1, A('digger').length)], BEACH.kid[0], BEACH.kid[1], 1, false);
			if (T.ch > 0.05) {
				// a beach ball bouncing on the beat; kids running to the water
				const bx = crossing(T.t, T.spb * 16, 0.2, 60, 460), by = BEACH.ball - Math.abs(Math.sin((T.beat * Math.PI) / 2)) * 40;
				c.fillStyle = K.bone; c.beginPath(); c.arc(bx, by, 5, 0, TAU); c.fill(); c.fillStyle = K.red; c.beginPath(); c.arc(bx, by, 5, -0.5, 1); c.lineTo(bx, by); c.fill(); c.fillStyle = K.blue; c.beginPath(); c.arc(bx, by, 5, 2, 3.4); c.lineTo(bx, by); c.fill();
				who(c, frameAt(A('run_a'), T.beat), crossing(T.t, T.spb * 12, 0.3, -40, 560), BEACH.run, 0.8);
				who(c, frameAt(A('run_b'), T.beat + 0.5), crossing(T.t, T.spb * 12, 0.6, 560, -40), BEACH.run + 6, 0.85, true);
			}
		},
		park(c, T) {
			// a kid on a swing, there and back every two bars (every bar in a chorus)
			const per = T.ch > 0.3 ? 4 : 8, amp = 0.5 + T.ch * 0.35, an = Math.sin((T.beat / per) * TAU) * amp;
			const S = A('swing'), kid = S[T.seed % Math.max(1, S.length)];
			const [px, py, len] = PARK.swing;
			c.strokeStyle = K.brown; c.lineWidth = 1;
			const ex = px + Math.sin(an) * len, ey = py + Math.cos(an) * len, nx = Math.cos(an) * 9, ny = -Math.sin(an) * 9;
			c.beginPath(); c.moveTo(px - 11, py); c.lineTo(ex - nx, ey - ny); c.moveTo(px + 11, py); c.lineTo(ex + nx, ey + ny); c.stroke();
			if (kid) spr(c, kid, ex, ey + 10, { rot: -an, ay: 0.85, s: 1.35, snap: false });
			const dx = crossing(T.t, T.spb * (T.ch > 0.1 ? 12 : 24), hash(T.seed, 2), -60, 580);
			who(c, frameAt(A('dog'), T.beat), dx, PARK.ground, 0.7);
			if (T.ch > 0.05) who(c, frameAt(A('run_b'), T.beat), crossing(T.t, T.spb * 16, 0.4, 560, -40), PARK.ground + 8, 0.85, true);
		},
		snow(c, T) {
			// smoke from the chimneys
			for (const [cx, cy] of [[128, 98], [298, 130], [392, 148]]) particles(6, cx, T.t, 4, (i, age, r1) => { c.fillStyle = K.cream; c.globalAlpha = (1 - age) * 0.5; const s = 2 + age * 5; c.fillRect(Math.round(cx + age * 14 + Math.sin(age * 4 + r1 * 6) * 3), Math.round(cy - age * 40), Math.round(s), Math.round(s * 0.7)); });
			c.globalAlpha = 1;
			const dx = crossing(T.t, T.spb * (T.ch > 0.1 ? 8 : 20), hash(T.seed, 2), -60, 580);
			who(c, frameAt(A('dog'), T.beat), dx, 340 - Math.abs(Math.sin(T.beat * Math.PI)) * 6, 0.85);
			if (T.ch > 0.05) {
				// a snowball fight: one thrown on every other beat
				const K2 = A('snow_kid');
				who(c, K2[T.seed % Math.max(1, K2.length)], 70, 340, 1.1);
				who(c, K2[(T.seed + 3) % Math.max(1, K2.length)], 450, 330, 1.05, true);
				const b = T.beat / 2, k = b % 1, from = Math.floor(b) % 2;
				const x0 = from ? 440 : 85, x1 = from ? 90 : 430, bx = lerp(x0, x1, k), by = 305 - Math.sin(k * Math.PI) * 50;
				c.fillStyle = K.bone; c.fillRect(Math.round(bx) - 1, Math.round(by) - 1, 3, 3);
				if (k > 0.92) particles(8, Math.floor(b), k * 3, 0.5, (i, age, r1, r2) => { c.fillRect(Math.round(x1 + (r1 - 0.5) * 16), Math.round(300 + (r2 - 0.7) * 12), 1, 1); });
				const sl = A('sledder'), sk = clamp(((T.t / (T.spb * 8)) % 1) * 1.2);
				who(c, sl[T.seed % Math.max(1, sl.length)], lerp(-30, 300, sk), lerp(262, 372, sk), 1, false);
			}
		},
		driveway(c, T) {
			const car = A('car');
			if (car.length) { const k = crossing(T.t, T.spb * 16, hash(T.seed, 3), 0, 1); if (k < 0.5) who(c, car[T.seed % car.length], lerp(-90, 600, k * 2), 362, 1.15, false); }
			const dx = crossing(T.t, T.spb * (T.ch > 0.1 ? 8 : 24), hash(T.seed, 2), 600, -60);
			who(c, frameAt(A('dog'), T.beat), dx, 268, 0.75, true);
			if (T.ch > 0.05) {
				who(c, frameAt(A('run_a'), T.beat), crossing(T.t, T.spb * 8, 0.3, -40, 560), 282, 0.9);
				who(c, frameAt(A('run_b'), T.beat + 0.4), crossing(T.t, T.spb * 12, 0.7, 560, -40), 288, 0.95, true);
			}
		},
		car(c, T, g) {
			// the road going by: the centre line, the poles, a bump now and then
			const [vx, vy] = CAR.vp, sp = 1.3 + T.energy * 0.6;
			c.fillStyle = K.cream;
			for (let k = 0; k < 6; k++) {
				const q = ((T.t * sp * 0.5 + k / 6) % 1), z = q * q;
				const x0 = lerp(vx, CAR.line[0], z), y0 = lerp(vy, CAR.line[1], z), z2 = Math.min(1, z + 0.04 + z * 0.12);
				const x1 = lerp(vx, CAR.line[0], z2), y1 = lerp(vy, CAR.line[1], z2);
				c.globalAlpha = 0.9; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineWidth = 1 + z * 3; c.strokeStyle = K.cream; c.stroke();
			}
			c.globalAlpha = 1;
			const pq = (T.t * sp * 0.6) % 1, pz = pq * pq * pq;
			const px = lerp(CAR.pole[0], 560, pz), ptop = lerp(CAR.pole[1], -40, pz), pbot = lerp(CAR.pole[2], 300, pz);
			c.fillStyle = K.ink; c.fillRect(Math.round(px), Math.round(ptop), Math.max(1, Math.round(1 + pz * 9)), Math.round(pbot - ptop));
			// the sun going down behind the windscreen
			glow(c, CAR.sun[0], CAR.sun[1], 60 + T.ch * 30, K.gold, 0.35 + T.ch * 0.2);
			if (T.ch > 0.05) {
				// a town's fireworks far off
				const b = Math.floor(T.beat / 2);
				for (let k = 0; k < 2; k++) { const bb = b - k, age = (T.beat / 2 - bb) * T.spb * 2; burst(c, 200 + hash(bb, 1) * 200, 100 + hash(bb, 2) * 50, age, [K.gold, K.salmon, K.sky, K.bone][bb & 3], 18, 16 + hash(bb, 3) * 10); }
			}
			void g;
		},
		lake(c, T) {
			// the sun glittering on the water, a sparkle on each beat
			particles(28, 9, T.t, 0.6, (i, age, r1, r2) => { const tw = Math.sin(age * Math.PI); if (tw < 0.3) return; c.fillStyle = r2 < 0.5 ? K.bone : K.gold; c.globalAlpha = tw; c.fillRect(Math.round(LAKE.glit[0] + r1 * LAKE.glit[2]), Math.round(LAKE.glit[1] + r2 * LAKE.glit[3]), r2 < 0.2 ? 2 : 1, 1); });
			c.globalAlpha = 1;
			const G = A('gull'); for (let i = 0; i < 2; i++) who(c, frameAt(G, T.beat * 0.5 + i * 0.4), crossing(T.t, 18 + i * 5, hash(i, T.seed + 1), -20, 540), 40 + i * 25, 0.7, false);
			// off the end of the dock: a run, a cannonball, a splash. On the drop, then every two bars of a chorus.
			if (T.ch > 0.05) {
				const per = T.spb * 8, k = T.dropAge < per ? T.dropAge / per : ((T.dropAge - per) % per) / per, n = Math.floor(T.dropAge / per);
				const J = A('jumper'), R = A('run_a'), kid = J[(n + T.seed) % Math.max(1, J.length)];
				const [rx, ry] = LAKE.runFrom, [ex, ey] = LAKE.edge, [wx, wy] = LAKE.water;
				if (k < 0.45) who(c, frameAt(R, T.beat), lerp(rx, ex, k / 0.45), lerp(ry, ey, k / 0.45), 0.85, true);
				else if (k < 0.7) { const q = (k - 0.45) / 0.25; spr(c, kid, lerp(ex, wx, q), lerp(ey - 10, wy, q) - Math.sin(q * Math.PI) * 40, { rot: -q * 4, ay: 0.5, snap: false }); }
				else splash(c, wx, wy, (k - 0.7) * per);
			}
		},
		birthday(c, T) {
			// the candles; blown out the moment a chorus lands, the smoke drifting off
			const out = T.chorus && T.drop >= 0 && T.dropAge > 0.15 && T.dropAge < T.len + 1 && T.age >= T.dropAge - 0.01;
			let lit = 0;
			if (out && img.birthday_out) c.drawImage(img.birthday_out, BIRTHDAY.out[0], BIRTHDAY.out[1]);
			for (let i = 0; i < BIRTHDAY.candles.length; i++) {
				const [fx, fy] = BIRTHDAY.candles[i];
				if (!out) {
					lit++;
					const fl = hash(Math.floor(T.time * 12), i) < 0.3 ? 1 : 0;
					if (fl) { c.fillStyle = K.gold; c.fillRect(fx, fy - 1, 1, 1); }
				} else if (T.dropAge < 4) particles(2, i, T.t, 1.6, (k, age, r1) => { c.fillStyle = K.sand; c.globalAlpha = (1 - age) * 0.6; c.fillRect(Math.round(fx + Math.sin(age * 5 + r1 * 6) * 2 + age * 4), Math.round(fy - 3 - age * 26), 1, 2); });
			}
			c.globalAlpha = 1;
			if (lit) glow(c, BIRTHDAY.cake[0], BIRTHDAY.cake[1] - 20, 46, K.gold, 0.45 + 0.08 * Math.sin(T.time * 9));
			glow(c, BIRTHDAY.lamp[0], BIRTHDAY.lamp[1], 40, K.gold, 0.25);
			// the balloons tied to the chairs knock about when a chorus starts
			if (T.ch > 0.05) for (let k = 0; k < 3; k++) glow(c, 70 + k * 190, 60 + k * 10, 30, [K.red, K.gold, K.sky][k], 0.08 + (T.chorus ? T.kick * 0.08 : 0));
		},
		living(c, T, g) {
			// the TV shows the tape itself, a tape inside the tape
			const [tx, ty, tw, th] = LIVING.tv;
			c.save(); c.globalAlpha = 0.85; c.imageSmoothingEnabled = true; c.drawImage(scratch, tx, ty, tw, th); c.restore();
			c.fillStyle = K.sky; c.globalAlpha = 0.25 + 0.1 * hash(Math.floor(g.time * 8), 2); c.fillRect(tx, ty, tw, th); c.globalAlpha = 1;
			glow(c, tx + tw / 2, ty + th / 2, 120, K.sky, 0.18 + 0.06 * hash(Math.floor(g.time * 6), 1) + (T.chorus ? T.kick * 0.1 : 0));
			glow(c, LIVING.lamp[0], LIVING.lamp[1], 50, K.gold, 0.35);
			// the TV's picture jumps brighter on the chorus kicks; the lamp
			if (T.chorus) glow(c, tx + tw / 2, ty + th / 2, 50, K.bone, T.kick * 0.12);
		},
		yard(c, T) {
			// the paper lanterns breathe; one after another on the beat in the choruses
			YARD.lanterns.forEach(([lx, ly], i) => glow(c, lx, ly, 16 + (T.chorus && Math.floor(T.beat) % YARD.lanterns.length === i ? 10 * T.kick : 0), i % 2 ? K.gold : K.salmon, 0.45));
			glow(c, YARD.porch[0], YARD.porch[1], 40, K.gold, 0.3);
			// fireflies
			particles(16, 4, T.t, 3, (i, age, r1, r2) => { const on = Math.sin(age * Math.PI * 3) > 0.4; if (!on) return; c.fillStyle = K.leaf; c.fillRect(Math.round(30 + r1 * 450 + Math.sin(age * 4) * 6), Math.round(200 + r2 * 150 - age * 10), 1, 1); });
			// kids with sparklers on the lawn, more of them in the choruses
			const KS = A('spark_kids'), n = T.ch > 0.05 ? YARD.kids.length : 1;
			for (let i = 0; i < n; i++) {
				const [kx, ky, flip] = YARD.kids[i], fi = (T.seed + i * 2) % Math.max(1, KS.length), im = KS[fi];
				const bob = Math.round(Math.abs(Math.sin((T.beat + i) * Math.PI)) * (T.ch > 0.05 ? 2 : 0));
				who(c, im, kx, ky - bob, 1.2, !!flip);
				const tip = TIPS[fi] ?? [44, 16], sx = flip ? kx + (32 - tip[0]) * 1.2 : kx + (tip[0] - 32) * 1.2, sy = ky - bob - (64 - tip[1]) * 1.2;
				sparkler(c, sx, sy, T.t, T.beat + i, T.ch, 11 + i);
			}
			if (T.ch > 0.05) {
				// fireworks over the roof on the downbeats; a big one when the chorus lands
				const b = Math.floor(T.beat / 2);
				for (let k = 0; k < 3; k++) { const bb = b - k, age = (T.beat / 2 - bb) * T.spb * 2; burst(c, 120 + hash(bb, 1) * 300, 70 + hash(bb, 2) * 60, age, [K.gold, K.salmon, K.leaf, K.sky, K.bone][bb % 5], 26, 24 + hash(bb, 3) * 18); }
				if (T.dropAge < 2) burst(c, 300, 90, T.dropAge, K.bone, 40, 60);
				if (T.finale) for (let k = 0; k < 4; k++) { const bb = Math.floor(T.beat) - k, age = (T.beat - bb) * T.spb; burst(c, 80 + hash(bb, 7) * 360, 60 + hash(bb, 8) * 70, age, [K.red, K.gold, K.sky, K.leaf][bb & 3], 22, 18 + hash(bb, 9) * 14); }
			}
		},
		campfire(c, T) {
			const [fx, fy] = CAMP.fire, lift = 1 + T.ch * 0.4 + (T.chorus ? T.kick * 0.25 : 0);
			glow(c, fx, fy - 10, 80 * lift, K.gold, 0.35);
			glow(c, fx, fy - 20, 30 * lift, K.bone, 0.25);
			// the fire's tongues, licking up on the beat
			for (let i = 0; i < 9; i++) {
				const ph = T.time * 3 + i * 1.7, h = (12 + 10 * hash(Math.floor(ph), i)) * lift, x0 = fx - 24 + i * 6;
				c.fillStyle = i % 3 === 0 ? K.bone : i % 2 ? K.gold : K.salmon; c.globalAlpha = 0.75;
				c.beginPath(); c.moveTo(x0 - 3, fy); c.quadraticCurveTo(x0 + Math.sin(ph) * 4, fy - h * 0.6, x0 + Math.sin(ph * 1.3) * 3, fy - h); c.quadraticCurveTo(x0 + 2, fy - h * 0.4, x0 + 3, fy); c.fill();
			}
			c.globalAlpha = 1;
			particles(18 + Math.round(T.ch * 20), 6, T.t, 1.6, (i, age, r1, r2) => { c.fillStyle = r2 < 0.5 ? K.gold : K.salmon; c.globalAlpha = 1 - age; c.fillRect(Math.round(fx + (r1 - 0.5) * 40 + Math.sin(age * 6 + r2 * 9) * 5), Math.round(fy - 20 - age * 90 * (0.6 + r2)), 1, 1); });
			c.globalAlpha = 1;
			if (T.ch > 0.05) {
				const KS = A('spark_kids'); if (KS.length) { const im = KS[(T.seed + 1) % KS.length]; who(c, im, 440, 330, 1.1, true); const tip = TIPS[(T.seed + 1) % KS.length] ?? [44, 16]; sparkler(c, 440 + (32 - tip[0]) * 1.1, 330 - (64 - tip[1]) * 1.1, T.t, T.beat, T.ch, 5); }
			}
		},
		garden(c, T) {
			// the sprinkler on the lawn, from up on the deck; kids run through it in the choruses, the dog after them
			sprinkle(c, T, 212, 238, 0.85);
			const dx = crossing(T.t, T.spb * (T.ch > 0.1 ? 10 : 28), hash(T.seed, 4), -60, 580);
			who(c, frameAt(A('dog'), T.beat), dx, 322, 0.75);
			if (T.ch > 0.05) {
				who(c, frameAt(A('run_a'), T.beat), crossing(T.t, T.spb * 12, 0.15, -40, 560), 300, 0.95);
				who(c, frameAt(A('run_b'), T.beat + 0.4), crossing(T.t, T.spb * 14, 0.6, 560, -40), 312, 1.0, true);
			}
		},
		park2(c, T) {
			// leaves coming down through the low sun; the dog off after a stick
			glow(c, 300, 120, 90, K.gold, 0.18 + T.ch * 0.12 + (T.chorus ? T.kick * 0.06 : 0));
			particles(18 + Math.round(T.ch * 14), 13, T.t, 5, (i, age, r1, r2, r3) => { const px = r1 * 520 + age * 60 + Math.sin(age * 6 + r3 * 7) * 12, py = -4 + age * 380, sp = Math.sin(age * 11 + r3 * 5); c.fillStyle = [K.gold, K.salmon, K.clay][Math.floor(r2 * 3)]; c.fillRect(Math.round(px) % 512, Math.round(py), sp > 0 ? 2 : 1, sp > 0 ? 1 : 2); });
			const dx = crossing(T.t, T.spb * (T.ch > 0.1 ? 8 : 20), hash(T.seed, 2), 580, -60);
			who(c, frameAt(A('dog'), T.beat), dx, 340, 0.85, true);
			if (T.ch > 0.05) who(c, frameAt(A('run_a'), T.beat), crossing(T.t, T.spb * 12, 0.3, -40, 560), 352, 1.0);
		},
		snowstreet(c, T) {
			// a snowball fight in the street: one thrown every other beat (every beat in a chorus)
			const K2 = A('snow_kid'), rate = T.ch > 0.3 ? 1 : 0.5;
			who(c, K2[T.seed % Math.max(1, K2.length)], 70, 362, 1.25);
			who(c, K2[(T.seed + 2) % Math.max(1, K2.length)], 440, 352, 1.2, true);
			const b = T.beat * rate, k = b % 1, from = Math.floor(b) % 2;
			const x0 = from ? 430 : 90, x1 = from ? 95 : 425, bx = lerp(x0, x1, k), by = 318 - Math.sin(k * Math.PI) * 60;
			c.fillStyle = K.bone; c.fillRect(Math.round(bx) - 1, Math.round(by) - 1, 3, 3); c.fillStyle = K.sky; c.fillRect(Math.round(bx), Math.round(by) + 1, 2, 1);
			if (k > 0.9) particles(10, Math.floor(b), k * 3, 0.5, (i, age, r1, r2) => { c.fillStyle = K.bone; c.fillRect(Math.round(x1 + (r1 - 0.5) * 18), Math.round(312 + (r2 - 0.7) * 14), 1, 1); });
			const dx = crossing(T.t, T.spb * 16, hash(T.seed, 2), -60, 580);
			who(c, frameAt(A('dog'), T.beat), dx, 330 - Math.abs(Math.sin(T.beat * Math.PI)) * 5, 0.8);
		},
		cabin(c, T) {
			// the low sun on the water, a light on in the cabin, fish rising on the kicks
			particles(26, 19, T.t, 0.6, (i, age, r1, r2) => { const tw = Math.sin(age * Math.PI); if (tw < 0.3) return; c.fillStyle = r2 < 0.5 ? K.bone : K.gold; c.globalAlpha = tw; c.fillRect(Math.round(230 + r1 * 160), Math.round(160 + r2 * 70), r2 < 0.2 ? 2 : 1, 1); });
			c.globalAlpha = 1;
			glow(c, 145, 160, 18, K.gold, 0.35 + 0.08 * Math.sin(T.time * 5));
			const rb = Math.floor(T.beat), age = (T.beat - rb) * T.spb;
			for (let k = 0; k < (T.ch > 0.3 ? 2 : 1); k++) { const bb = rb - k, rx = 250 + hash(bb, 4) * 200, ry = 190 + hash(bb, 5) * 50, ag = age + k * T.spb; if (hash(bb, 6) < 0.6) { c.strokeStyle = K.bone; c.globalAlpha = Math.max(0, 1 - ag / 1.4); c.beginPath(); c.ellipse(rx, ry, 2 + ag * 10, 1 + ag * 2.5, 0, 0, TAU); c.stroke(); c.globalAlpha = 1; } }
			const G = A('gull'); for (let i = 0; i < 2; i++) who(c, frameAt(G, T.beat * 0.5 + i * 0.4), crossing(T.t, 18 + i * 5, hash(i, T.seed + 3), -20, 540), 50 + i * 22, 0.7, false);
			particles(12, 8, T.t, 3, (i, age, r1, r2) => { if (Math.sin(age * Math.PI * 3) < 0.4) return; c.fillStyle = K.leaf; c.fillRect(Math.round(10 + r1 * 150), Math.round(220 + r2 * 60 - age * 8), 1, 1); });
		},
		bbq(c, T) {
			// smoke off the grill, thicker in a chorus; sparks on the kicks; the low sun
			glow(c, 470, 20, 90, K.gold, 0.2);
			particles(16 + Math.round(T.ch * 16), 5, T.t, 3, (i, age, r1, r2) => { c.fillStyle = r2 < 0.5 ? K.cream : K.sand; c.globalAlpha = (1 - age) * 0.45; const sz = 2 + age * 8; c.fillRect(Math.round(150 + r1 * 30 - age * 40 + Math.sin(age * 4 + r2 * 6) * 6), Math.round(170 - age * 120), Math.round(sz), Math.round(sz * 0.7)); });
			c.globalAlpha = 1;
			if (T.kick > 0.3) particles(6 + Math.round(T.ch * 8), 23, T.t, 0.6, (i, age, r1, r2) => { c.fillStyle = r2 < 0.5 ? K.gold : K.salmon; c.globalAlpha = T.kick * (1 - age); c.fillRect(Math.round(140 + r1 * 50), Math.round(176 - age * 30 * (0.5 + r2)), 1, 1); });
			c.globalAlpha = 1;
			glow(c, 165, 178, 24, K.salmon, 0.15 + (T.chorus ? T.kick * 0.12 : 0));
			const dx = crossing(T.t, T.spb * (T.ch > 0.1 ? 10 : 24), hash(T.seed, 2), -60, 580);
			who(c, frameAt(A('dog'), T.beat), dx, 282, 0.7);
		},
		fair(c, T) {
			// the big wheel turning, its bulbs chasing on the beat; the carousel's bulbs; the stall's; fireworks in a chorus
			const [wx, wy, wr] = FAIR.wheel, rot = T.t * 0.12, beat = Math.floor(T.beat), cols = [K.gold, K.salmon, K.bone, K.sky];
			for (let k = 0; k < 16; k++) { const an = rot + (k * TAU) / 16, on = T.ch > 0.3 ? (k + beat) % 4 === 0 : (k + beat) % 2 === 0; const px = wx + Math.cos(an) * wr, py = wy + Math.sin(an) * wr; glow(c, px, py, on ? 7 : 4, cols[k % 4], on ? 0.6 : 0.25); c.fillStyle = on ? K.bone : cols[k % 4]; c.fillRect(Math.round(px), Math.round(py), 1, 1); }
			for (let k = 0; k < 18; k++) { const px = 6 + k * 9.5, py = 96 + Math.sin((k / 17) * Math.PI) * -4, on = (k + Math.floor(T.beat * 2)) % 3 === 0; glow(c, px, py, on ? 6 : 3, K.gold, on ? 0.55 : 0.2); }
			for (let k = 0; k < 12; k++) { const px = 372 + k * 11, on = (k + beat) % 2 === 0; glow(c, px, 54, on ? 5 : 3, k % 2 ? K.gold : K.salmon, on ? 0.5 : 0.2); }
			glow(c, 90, 170, 70, K.gold, 0.15 + (T.chorus ? T.kick * 0.1 : 0));
			if (T.ch > 0.05) { const b = Math.floor(T.beat / 2); for (let k = 0; k < 2; k++) { const bb = b - k, age = (T.beat / 2 - bb) * T.spb * 2; burst(c, 300 + hash(bb, 1) * 190, 18 + hash(bb, 2) * 30, age, [K.gold, K.salmon, K.sky, K.bone][bb & 3], 22, 14 + hash(bb, 3) * 10); } }
		},
		hall(c, T) {
			// daylight through the front door's glass, dust in it; the dog comes trotting up the hall now and then
			glow(c, 265, 45, 50 + (T.chorus ? T.kick * 14 : 0), K.bone, 0.3 + T.ch * 0.15);
			c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.08 + T.ch * 0.05; c.fillStyle = K.cream; c.beginPath(); c.moveTo(240, 60); c.lineTo(292, 60); c.lineTo(330, 288); c.lineTo(205, 288); c.closePath(); c.fill(); c.restore();
			particles(14, 17, T.t, 6, (i, age, r1, r2) => { c.fillStyle = K.bone; c.globalAlpha = Math.sin(age * Math.PI) * 0.7; c.fillRect(Math.round(235 + r1 * 70 + Math.sin(age * 3 + r2 * 9) * 5), Math.round(70 + r2 * 190 - age * 14), 1, 1); });
			c.globalAlpha = 1;
			const per = T.spb * 8, k = (T.age % per) / per;
			if (hash(Math.floor(T.age / per), T.seed) < 0.6 || T.ch > 0.3) who(c, frameAt(A('dog'), T.beat), 265 + Math.sin(k * 3) * 6, lerp(205, 300, k), lerp(0.45, 1.3, k * k), hash(T.seed, 1) < 0.5);
		},
		sink(c, T) {
			// the washing-up: suds and bubbles rising off the bowl, the tap dripping on the beat, the window black and shiny
			particles(10 + Math.round(T.ch * 14), 27, T.t, 2.6, (i, age, r1, r2, r3) => { const px = 212 + r1 * 50 + Math.sin(age * 5 + r3 * 9) * 4, py = 196 - age * 90 * (0.5 + r2 * 0.6), rr = 1 + r2 * 2.5; if (age > 0.9) return; c.strokeStyle = r3 < 0.5 ? K.sky : K.bone; c.globalAlpha = 0.8; c.beginPath(); c.arc(Math.round(px), Math.round(py), rr, 0, TAU); c.stroke(); c.fillStyle = K.bone; c.fillRect(Math.round(px - rr * 0.4), Math.round(py - rr * 0.5), 1, 1); });
			c.globalAlpha = 1;
			const dq = T.beat % 1; c.fillStyle = K.sky; c.fillRect(214, Math.round(172 + dq * 22), 1, 2);
			particles(8, 9, T.t, 3, (i, age, r1) => { c.fillStyle = K.bone; c.globalAlpha = (1 - age) * 0.3; c.fillRect(Math.round(215 + r1 * 40 + Math.sin(age * 4) * 4), Math.round(190 - age * 50), 2, 2); });
			c.globalAlpha = 1;
			glow(c, 256, 30, 80, K.gold, 0.15 + (T.chorus ? T.kick * 0.08 : 0));
		},
		presents(c, T) {
			// the tree's lights twinkling, chasing on the beat in a chorus; paper flying when the presents are torn open
			const beat = Math.floor(T.beat), cols = [K.red, K.gold, K.sky, K.leaf, K.salmon];
			for (let k = 0; k < 30; k++) {
				const yy = 12 + hash(k, 1) * 130, half = 8 + (yy / 145) * 70, xx = 195 + (hash(k, 2) * 2 - 1) * half;
				const on = T.ch > 0.3 ? (k + beat) % 3 === 0 : Math.sin(T.time * (1 + hash(k, 3)) + k) > 0;
				glow(c, xx, yy, on ? 6 : 3, cols[k % 5], on ? 0.55 : 0.2); if (on) { c.fillStyle = K.bone; c.fillRect(Math.round(xx), Math.round(yy), 1, 1); }
			}
			if (T.ch > 0.05 || hash(Math.floor(T.beat / 4), 3) < 0.4) particles(10 + Math.round(T.ch * 10), 33, T.t, 1.2, (i, age, r1, r2, r3) => { const from = i % 2 ? 175 : 255, px = from + (r1 - 0.5) * 60 * age, py = 210 - Math.sin(age * Math.PI) * 50 * (0.5 + r2); c.fillStyle = cols[i % 5]; c.fillRect(Math.round(px), Math.round(py), r3 < 0.5 ? 3 : 2, 2); });
			particles(6, 12, T.t, 3, (i, age, r1) => { c.fillStyle = K.bone; c.globalAlpha = (1 - age) * 0.35; c.fillRect(Math.round(410 + r1 * 6 + Math.sin(age * 5) * 3), Math.round(134 - age * 30), 1, 2); });
			c.globalAlpha = 1;
			glow(c, 350, 40, 90, K.bone, 0.12);
		},
		gran(c, T) {
			// the gas fire flickering, gran's needles clicking on the beat, steam off the teapot, the afternoon in the nets
			glow(c, 256, 186, 40 + (T.chorus ? T.kick * 12 : 0), K.salmon, 0.3 + 0.08 * hash(Math.floor(T.time * 8), 2) + T.ch * 0.1);
			glow(c, 380, 50, 80, K.bone, 0.15);
			const nk = Math.floor(T.beat * (T.ch > 0.3 ? 2 : 1)) % 2;
			c.fillStyle = K.bone; c.fillRect(150 + nk, 158 - nk * 2, 1, 6); c.fillRect(158 - nk, 158 - (1 - nk) * 2, 1, 6);
			particles(6, 14, T.t, 3, (i, age, r1) => { c.fillStyle = K.bone; c.globalAlpha = (1 - age) * 0.4; c.fillRect(Math.round(180 + r1 * 4 + Math.sin(age * 5) * 3), Math.round(160 - age * 30), 1, 2); });
			c.globalAlpha = 1;
			// the carriage clock catches the fire's light on each bar
			glow(c, 256, 75, 10, K.gold, 0.15 + (T.beat % 4 < 0.3 ? 0.25 : 0));
		},
		cake(c, T) {
			// juice poured into a cup, the window's light, the balloons swaying; crumbs off the table on the kicks
			const [jx, jy] = CAKE.spout; c.fillStyle = K.gold;
			for (let y = 0; y < 12; y++) if ((y + Math.floor(T.t * 30)) % 3) c.fillRect(jx + Math.round(Math.sin(y * 0.6) * 0.5), jy + y, 1, 1);
			glow(c, 420, 60, 100, K.bone, 0.18 + (T.chorus ? T.kick * 0.06 : 0));
			CAKE.balloons.forEach(([bx, by], i) => glow(c, bx + Math.sin(T.time * 0.9 + i) * 4, by + Math.sin(T.time * 1.3 + i * 2) * 3, 20, [K.red, K.leaf, K.sky, K.blue][i % 4], 0.12 + (T.chorus && (Math.floor(T.beat) + i) % 2 ? T.kick * 0.12 : 0)));
		},
		stage(c, T) {
			// before the play: the stage lights warming the empty set, changing on the bars; in a chorus a follow-spot
			// wanders the empty boards and the colours change on the beat
			const bar = Math.floor(T.beat / 4), beat = Math.floor(T.beat), cols = [K.salmon, K.gold, K.sky, K.leaf, K.red];
			const cl = cols[(bar + (T.ch > 0.3 ? beat : 0)) % cols.length], cr = cols[(bar + 2 + (T.ch > 0.3 ? beat : 0)) % cols.length];
			beam(c, 160, 40, -0.55, 150, 90, cl, 0.12 + T.ch * 0.08); beam(c, 365, 40, 0.55, 150, 90, cr, 0.12 + T.ch * 0.08);
			glow(c, 160, 40, 10, cl, 0.6); glow(c, 365, 40, 10, cr, 0.6);
			glow(c, 283, 90, 18, K.bone, 0.25 + (T.chorus ? T.kick * 0.15 : 0));
			if (T.ch > 0.05) { const sx = 270 + Math.sin(T.beat * 0.4) * 80; glow(c, sx, 150, 34, K.bone, 0.25 + T.kick * 0.15); beam(c, sx, 0, 0, 150, 60, K.bone, 0.06); }
			glow(c, 60, 140, 60, cl, 0.08); glow(c, 460, 140, 60, cr, 0.08);
		},
	};

	// ---- the season in the air --------------------------------------------------------------------------------------
	function seasonAir(g: WG, clip: ClipId, T: T) {
		const { c, W, H } = g; if (!CLIPS[clip].out) return;
		const night = CLIPS[clip].light >= 3;
		if (v.season === 'winter' || clip === 'snow') {
			particles(clip === 'snow' ? 90 : 50, 23, T.t, 8, (i, age, r1, r2, r3) => { const px = r1 * W + Math.sin(age * 1.3 + r3 * 9) * 8, py = -4 + age * (H + 8); c.fillStyle = r2 < 0.2 ? K.sky : K.bone; c.fillRect(((Math.round(px) % W) + W) % W, Math.round(py), r2 < 0.12 ? 2 : 1, r2 < 0.12 ? 2 : 1); });
		} else if (v.season === 'autumn') {
			particles(14, 31, T.t, 6, (i, age, r1, r2, r3) => { const px = r1 * W + age * 40 + Math.sin(age * 5 + r3 * 7) * 10, py = -4 + age * (H + 8), spin = Math.sin(age * 9 + r3 * 5); c.fillStyle = [K.gold, K.salmon, K.clay][Math.floor(r2 * 3)]; c.fillRect(Math.round(px) % W, Math.round(py), spin > 0 ? 2 : 1, spin > 0 ? 1 : 2); });
		} else if (v.season === 'spring') {
			particles(12, 37, T.t, 7, (i, age, r1, r2, r3) => { const px = r1 * W + age * 30 + Math.sin(age * 4 + r3 * 7) * 8, py = -4 + age * (H + 8); c.fillStyle = r2 < 0.5 ? K.salmon : K.bone; c.fillRect(Math.round(px) % W, Math.round(py), 1, 1); });
		} else if (!night) {
			// summer: seeds and midges drifting in the light
			particles(10, 41, T.t, 9, (i, age, r1, r2) => { c.fillStyle = K.bone; c.globalAlpha = Math.sin(age * Math.PI) * 0.7; c.fillRect(Math.round(r1 * W + Math.sin(age * 3 + r2 * 9) * 12), Math.round(H * (0.2 + r2 * 0.6) - age * 30), 1, 1); });
			c.globalAlpha = 1;
		}
	}

	// ---- the chorus's celebration, thrown at the camera --------------------------------------------------------------
	function celebrate(g: WG, T: T) {
		const { c, W, H } = g; const k = T.ch * (T.finale ? 1.6 : 1); if (k < 0.05) return;
		const n = Math.round((T.finale ? 50 : 26) * k + (T.drop > 0 ? 40 * T.drop : 0));
		const cols = [K.red, K.gold, K.leaf, K.sky, K.salmon, K.bone];
		if (v.party === 'confetti') {
			particles(n, 51, T.t, 3.2, (i, age, r1, r2, r3) => { const px = r1 * W + Math.sin(age * 6 + r3 * 9) * 6, py = -6 + age * (H + 12) * (0.7 + r2 * 0.4), f = Math.sin(age * 14 + r3 * 20) > 0; c.fillStyle = cols[i % cols.length]; c.fillRect(Math.round(px), Math.round(py), f ? 2 : 1, 2); });
		} else if (v.party === 'streamers') {
			particles(Math.round(n * 0.4), 53, T.t, 3.5, (i, age, r1, r2, r3) => { const px = r1 * W, py = -20 + age * (H + 30); c.fillStyle = cols[i % cols.length]; for (let j = 0; j < 9; j++) c.fillRect(Math.round(px + Math.sin(age * 7 + j * 0.8 + r3 * 6) * 3), Math.round(py - j * 2), 1, 2); });
		} else if (v.party === 'bubbles') {
			particles(Math.round(n * 0.5), 57, T.t, 5, (i, age, r1, r2, r3) => { const px = r1 * W + Math.sin(age * 3 + r3 * 9) * 10, py = H + 6 - age * (H * 0.9) * (0.6 + r2 * 0.5), rr = 2 + r2 * 4; if (age > 0.92) return; c.strokeStyle = r3 < 0.5 ? K.sky : K.bone; c.globalAlpha = 0.8; c.lineWidth = 1; c.beginPath(); c.arc(Math.round(px), Math.round(py), rr, 0, TAU); c.stroke(); c.fillStyle = K.bone; c.fillRect(Math.round(px - rr * 0.4), Math.round(py - rr * 0.5), 1, 1); c.globalAlpha = 1; });
		} else {
			particles(Math.round(n * 0.6), 59, T.t, 1.2, (i, age, r1, r2) => { const s = Math.sin(age * Math.PI); if (s < 0.3) return; const px = Math.round(r1 * W), py = Math.round(r2 * H * 0.8); c.fillStyle = i % 3 ? K.gold : K.bone; c.fillRect(px, py, 1, 1); if (s > 0.8) { c.fillRect(px - 1, py, 3, 1); c.fillRect(px, py - 1, 1, 3); } });
		}
	}

	// ---- the viewfinder's words ---------------------------------------------------------------------------------------
	const label = (c: CanvasRenderingContext2D, s: string, px: number, py: number, al = 0) => { text(c, s, px + 1, py + 1, K.ink, 1, al); text(c, s, px, py, K.bone, 1, al); };
	function battery(c: CanvasRenderingContext2D, px: number, py: number, lvl: number, time: number) {
		const low = lvl < 0.2; if (low && Math.floor(time * 2) % 2) return;
		c.fillStyle = K.ink; c.fillRect(px + 1, py + 1, 12, 6);
		c.fillStyle = K.bone; c.fillRect(px, py, 11, 1); c.fillRect(px, py + 5, 11, 1); c.fillRect(px, py, 1, 6); c.fillRect(px + 10, py, 1, 6); c.fillRect(px + 11, py + 2, 1, 2);
		const bars = Math.max(low ? 1 : 0, Math.ceil(lvl * 3));
		for (let i = 0; i < bars; i++) c.fillRect(px + 2 + i * 3, py + 2, 2, 2);
	}
	function counter(t: number) {
		const s = Math.floor(v.counter0 + t), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
		return `${h}:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
	}
	let lastZ = 1, zoomShow = 0, osdShow = 3;
	function osd(g: WG, state: { mode: string; z: number; seg: Seg }) {
		const { c, W, H, f } = g, top = 5, side = 6;
		const dz = Math.abs(state.z - lastZ) / Math.max(0.001, f.dt || 0.016); lastZ = state.z;
		if (dz > 0.04) zoomShow = 1.2; zoomShow = Math.max(0, zoomShow - (f.dt || 0.016));
		if (state.mode !== 'PLAY') osdShow = 2.5; else osdShow = Math.max(0, osdShow - (f.dt || 0.016));
		const blink = Math.floor(g.time * 1.4) % 2 === 0;
		if (v.intro === 'tracking' && f.t < 5.5 && state.seg.trans === 'intro') {
			// someone finding the tracking: the marker settles into the middle
			const bw = 41, bx = Math.round(W / 2 - bw / 2), by = Math.round(H * 0.62), k = smooth(1, 5, f.t);
			label(c, 'TRACKING', W / 2, by - 11, 0.5);
			for (let i = 0; i < 9; i++) { c.fillStyle = K.ink; c.fillRect(bx + i * 5 + 1, by + 1, 3, 4); c.fillStyle = K.bone; c.fillRect(bx + i * 5, by, 3, 4); }
			const m = Math.round(lerp(1 + Math.round(Math.sin(f.t * 3) * 3 + 3), 4, k));
			c.fillStyle = K.red; c.fillRect(bx + m * 5, by - 1, 3, 6);
		}
		if (v.osd === 'cam') {
			if (state.mode === 'PLAY') { label(c, 'PLAY', side, top); if (blink) label(c, '>', side + textWidth('PLAY ') , top); }
			else label(c, state.mode, side, top);
			battery(c, side, H - 19, 1 - f.progress * 0.88, g.time);
			label(c, 'SP', side + 17, H - 20);
			if (v.counter) label(c, counter(f.t), W - side, H - 20, 1);
			if (zoomShow > 0) {
				const bw = Math.min(46, Math.round(W * 0.3)), bx = Math.round(W / 2 - bw / 2), by = H - 32;
				label(c, 'W', bx - 8, by - 2); label(c, 'T', bx + bw + 3, by - 2);
				c.fillStyle = K.bone; c.fillRect(bx, by + 2, bw, 1);
				const m = Math.round(bx + clamp((state.z - 1) / 1.2) * (bw - 2)); c.fillRect(m, by, 2, 5);
			}
		} else if (v.osd === 'vcr') {
			if (osdShow > 0 || f.t < 3) { label(c, state.mode === 'PLAY' ? 'PLAY >' : state.mode, side, top); label(c, 'SP', side, top + 10); }
			if (v.counter) label(c, counter(f.t), W - side, H - 20, 1);
		} else if (state.mode !== 'PLAY') label(c, state.mode, side, top);
	}

	// ---- the tape itself: soft picture, colour that bleeds, the tracking, the head switch ----------------------------
	function tape(g: WG, s: { af: number; noise: number; band: number; roll: number; ff: number; rew: boolean }) {
		const { c, W, H } = g, cv = c.canvas;
		c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true;
		// VHS smears along the line: the picture is laid over a copy of itself kept at half its width
		const sw = Math.max(16, Math.round(W * 0.42)); fit(soft, sw, H);
		sc.imageSmoothingEnabled = true; sc.clearRect(0, 0, sw, H); sc.drawImage(cv, 0, 0, W, H, 0, 0, sw, H);
		c.globalAlpha = 0.5; c.drawImage(soft, 0, 0, sw, H, 0, 0, W, H);
		// the colour lags the picture, a little to the right
		const lw = Math.max(8, Math.round(W * 0.18)); fit(bleed, lw, H);
		lc.globalCompositeOperation = 'source-over'; lc.imageSmoothingEnabled = true; lc.drawImage(soft, 0, 0, sw, H, 0, 0, lw, H);
		lc.globalCompositeOperation = 'multiply'; lc.fillStyle = v.cast === 'green' ? K.green : K.red; lc.fillRect(0, 0, lw, H); lc.globalCompositeOperation = 'source-over';
		c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.22; c.drawImage(bleed, 0, 0, lw, H, 2, 0, W, H);
		c.globalCompositeOperation = 'source-over';
		// autofocus hunting: the whole picture swims out and back
		if (s.af > 0.02) {
			const bw = Math.max(8, Math.round(W / 5)), bh = Math.max(8, Math.round(H / 5)); fit(blur, bw, bh);
			bc.imageSmoothingEnabled = true; bc.drawImage(cv, 0, 0, W, H, 0, 0, bw, bh);
			c.globalAlpha = clamp(s.af); c.drawImage(blur, 0, 0, bw, bh, 0, 0, W, H);
		}
		c.globalAlpha = 1;
		fit(scratch, W, H); xc.clearRect(0, 0, W, H); xc.drawImage(cv, 0, 0);
		c.imageSmoothingEnabled = false;
		// rolling in: the picture slides down with the black bar between frames
		if (s.roll > 0.001) {
			const dy = Math.round(s.roll * H);
			c.fillStyle = K.ink; c.fillRect(0, 0, W, H);
			c.drawImage(scratch, 0, dy - H); c.drawImage(scratch, 0, dy);
			c.fillStyle = K.ink; c.fillRect(0, dy - 6, W, 6);
		}
		const tick = Math.floor(g.time * 30);
		// the tracking band: a strip of the picture slipping sideways, salted with dropouts
		const band = (by: number, bh: number, amt: number, seed: number) => {
			if (amt <= 0.01) return;
			for (let y = by; y < by + bh; y += 2) {
				const dx = Math.round((hash(y, tick + seed) - 0.3) * 12 * amt);
				c.drawImage(scratch, 0, ((y % H) + H) % H, W, 2, dx, ((y % H) + H) % H, W, 2);
			}
			c.fillStyle = K.bone;
			const n = Math.round(W * 0.25 * amt);
			for (let i = 0; i < n; i++) {
				const y = by + Math.floor(hash(i, tick + seed) * bh), x0 = Math.floor(hash(i + 50, tick - seed) * W);
				c.globalAlpha = 0.5 + hash(i, 7) * 0.5; c.fillStyle = hash(i, tick) < 0.8 ? K.bone : K.ink;
				c.fillRect(x0, ((y % H) + H) % H, 2 + Math.floor(hash(i, tick + 3) * 10 * amt), 1);
			}
			c.globalAlpha = 1;
		};
		band(Math.round(s.band * (H + 20)) - 10, 4 + Math.round(s.noise * 10), s.noise, 1);
		// fast forward or rewind: bars of noise racing up or down the picture
		if (s.ff > 0) {
			for (let k = 0; k < 3; k++) {
				const q = ((g.time * 1.6 * (s.rew ? -1 : 1) + k / 3) % 1 + 1) % 1;
				band(Math.round(q * (H + 24)) - 12, 8 + k * 3, s.ff, 9 + k);
			}
		}
		// the head switch: the bottom lines torn sideways
		const hs = 3 + Math.round(v.wear * 4), dx = 2 + Math.round(hash(tick, 5) * (3 + v.wear * 6));
		c.fillStyle = K.ink; c.fillRect(0, H - hs, W, hs);
		c.drawImage(scratch, 0, H - hs, W, hs, dx, H - hs, W, hs);
		c.fillStyle = K.bone; c.globalAlpha = 0.6; c.fillRect(dx, H - hs, Math.round(W * hash(tick, 9)), 1); c.globalAlpha = 1;
		// a dark edge down the left where the signal starts
		c.fillStyle = K.ink; c.globalAlpha = 0.5; c.fillRect(0, 0, 1, H); c.globalAlpha = 1;
		c.restore();
	}

	// the camera's own memory, kept from frame to frame
	let shakeT = 0;
	const isOut = (cl: ClipId) => CLIPS[cl].out;
	void isOut;

	return {
		pal: tapeColours(v, era),
		draw(g: WG) {
			const { c, W, H, f, post } = g;
			const si = segAt(f.t), seg = segs[si], next = segs[si + 1];
			post.shot = seg.clip;
			const age = f.t - seg.t0, len = seg.t1 - seg.t0, left = seg.t1 - f.t;
			// how the tape is being played: forward, fast-forwarding to the next clip, slowly through the bridge, paused
			const ffLen = Math.min(0.9, f.spb * 2, len * 0.4);
			const ffNext = next && (next.trans === 'ff' || next.trans === 'rew') && left < ffLen;
			let tt = f.t, bb = f.beat, mode = 'PLAY';
			const slowBridge = seg.kind === 'bridge' && v.bridge !== 'plain';
			if (slowBridge) {
				const still = v.bridge === 'pause' && age < f.spb * 8;
				const k = still ? 0 : 0.45, from = v.bridge === 'pause' ? Math.min(age, f.spb * 8) : 0;
				tt = seg.t0 + (still ? 0 : (age - from) * k); bb = seg.b0 + (still ? 0 : (f.beat - seg.b0 - from / f.spb) * k);
				mode = still ? 'PAUSE' : 'SLOW';
			}
			if (ffNext) { const k = ffLen - left; tt += k * 7; bb += (k * 7) / f.spb; mode = next.trans === 'rew' ? '<<' : '>>'; }
			if (!f.playing) mode = 'PAUSE';
			// chorus: how much of the party is on, eased in on the drop
			const ch = seg.chorus ? smooth(0, 0.25, age) : 0;
			const T: T = { t: tt, beat: bb, kick: f.kick, ch, drop: f.drop, dropAge: seg.chorus ? f.t - seg.s0 : 99, age, len, finale: seg.finale, seed: seg.seed, spb: f.spb, energy: f.energy, runup: f.runup, left, time: g.time, chorus: f.chorus, live: f.playing };

			// ---- the camera: framing, the slow zoom, the hands -------------------------------------------------------
			const clip = CLIPS[seg.clip], im = img[clip.bg];
			const ease = smooth(0, 1, age / Math.max(1, len));
			let z = lerp(seg.z0, seg.z1, ease);
			if (seg.snap) z += 0.45 * (1 - smooth(0, 0.7, age)); // the crash zoom when a chorus lands
			if (f.runup > 0) z += f.runup * 0.3 * (0.5 + v.zoomy);
			if (seg.kind === 'outro') z = lerp(z, 1, smooth(0, 1, age / Math.max(1, len)));
			const BGW = im?.width ?? 512, BGH = im?.height ?? 384, portrait = H > W, fill = Math.max(W / BGW, H / BGH) * 1.03;
			const s = fill * (1 + (z - 1) * (portrait ? 0.3 : 1));
			shakeT += (f.dt || 0.016) * (1 + (f.chorus ? 0.6 : 0));
			const sh = v.shake * (1 + ch * 0.8 + (seg.finale ? 0.4 : 0)) * (slowBridge ? 0.5 : 1);
			const jx = (Math.sin(shakeT * 1.3 + 1) * 2.2 + Math.sin(shakeT * 2.9 + 4) * 1.2 + Math.sin(shakeT * 6.7) * 0.4) * sh;
			const jy = (Math.sin(shakeT * 1.1 + 2) * 1.8 + Math.sin(shakeT * 3.7 + 1) * 1 + Math.sin(shakeT * 7.9 + 3) * 0.3) * sh + (seg.chorus ? Math.abs(Math.sin(f.beat * Math.PI)) * 1.6 * sh : 0);
			const roll = (Math.sin(shakeT * 0.7) * 0.006 + Math.sin(shakeT * 1.9) * 0.003) * sh;
			const fx = lerp(seg.f0[0], seg.f1[0], ease), fy = lerp(seg.f0[1], seg.f1[1], ease);
			const vw = W / s, vh = H / s;
			const cx = clamp(fx - vw / 2 + jx / s, 0, Math.max(0, BGW - vw)), cy = clamp(fy - vh / 2 + jy / s, 0, Math.max(0, BGH - vh));

			c.fillStyle = K.ink; c.fillRect(0, 0, W, H);
			c.save();
			c.translate(W / 2, H / 2); c.rotate(roll); c.translate(-W / 2, -H / 2);
			c.scale(s, s); c.translate(-cx, -cy);
			c.imageSmoothingEnabled = true;
			if (im) c.drawImage(im, 0, 0);
			draws[seg.clip](c, T, g);
			// someone steps up to wave hello (the intro), or goodbye (the outro)
			c.restore();
			c.save();
			const waveIn = (seg.trans === 'intro' && v.intro === 'waver') ? 1 - smooth(f.spb * 10, f.spb * 13, age) : seg.kind === 'outro' && v.bye ? smooth(len - f.spb * 12, len - f.spb * 10, age) : 0;
			if (waveIn > 0.01) {
				const Wv = A(seg.seed % 2 ? 'wave_b' : 'wave_a'), fr = frameAt(Wv, f.beat / 2);
				if (fr) { const ss = (H * 0.75) / fr.height, side = seg.seed % 3 === 0 ? 0.28 : 0.72; c.imageSmoothingEnabled = true; spr(c, fr, W * side, H + (1 - waveIn) * H * 0.8, { s: ss, snap: false, flip: side > 0.5 }); }
			}
			c.restore();
			c.save(); c.imageSmoothingEnabled = false;
			seasonAir(g, seg.clip, T);
			celebrate(g, T);
			c.restore();

			// ---- exposure and colour: choruses brighter and warmer, the auto-iris catching up after a cut -----------
			const iris = Math.exp(-age * 3) * (clip.light < 2 ? 0.35 : -0.25) * (seg.trans === 'intro' ? 0 : 1);
			const warm = ch * (0.1 + (seg.finale ? 0.08 : 0)) + (clip.light === 0 && v.day === 'allday' ? smooth(0.4, 0.9, f.progress) * 0.12 : 0);
			c.save();
			if (warm > 0.005) { c.globalCompositeOperation = 'screen'; c.fillStyle = K.gold; c.globalAlpha = warm; c.fillRect(0, 0, W, H); }
			if (iris > 0.005) { c.globalCompositeOperation = 'screen'; c.fillStyle = K.bone; c.globalAlpha = iris; c.fillRect(0, 0, W, H); }
			else if (iris < -0.005) { c.globalCompositeOperation = 'source-over'; c.fillStyle = K.ink; c.globalAlpha = -iris; c.fillRect(0, 0, W, H); }
			if (!seg.chorus && seg.kind !== 'intro') { c.globalCompositeOperation = 'multiply'; c.fillStyle = K.cream; c.globalAlpha = 0.25; c.fillRect(0, 0, W, H); }
			c.restore();

			// a hand over the lens just before an in-camera cut ("stop filming me")
			if (next && next.trans === 'hand' && left < f.spb * 2) {
				const Hd = A('hand')[next.seed % Math.max(1, A('hand').length)], k = 1 - left / (f.spb * 2);
				if (Hd) { c.save(); c.imageSmoothingEnabled = true; spr(c, Hd, W * 0.5 + (1 - k) * W * 0.4, H * 0.5 + (1 - k) * H * 0.3, { s: lerp(0.4, 3.2, k * k) * (Math.max(W, H) / 128), ax: 0.5, ay: 0.5, snap: false }); c.restore(); }
			}

			// ---- the tape --------------------------------------------------------------------------------------------
			let af = Math.exp(-age * 2.2) * (0.55 + 0.45 * Math.cos(age * 8)) * 0.9;
			if (seg.trans === 'intro' && v.intro === 'lens') af = Math.max(af, 1 - smooth(0.5, 3, f.t));
			if (f.runup > 0) af = Math.max(af, f.runup * 0.35 * (0.5 + 0.5 * Math.sin(f.t * 9)));
			if (seg.snap) af = Math.max(af, 0.7 * (1 - smooth(0.1, 0.8, age)));
			const startNoise = Math.max(0, 1 - age / 0.4) * (seg.trans === 'rec' || seg.trans === 'hand' ? 0.9 : seg.trans === 'cut' ? 0.3 : 0.5);
			let noise = v.wear * (0.25 + 0.35 * Math.max(0, Math.sin(g.time * 0.31 + v.seed))) + startNoise + f.runup * 0.25;
			if (seg.trans === 'intro' && v.intro === 'tracking') noise += 1.2 * (1 - smooth(1, 5, f.t));
			if (mode === 'PAUSE') noise = Math.max(noise, 0.6);
			const bandY = mode === 'PAUSE' || mode === 'SLOW' ? 0.82 : ((g.time * 0.045 + v.seed * 0.001) % 1);
			const rollK = seg.trans === 'rec' || seg.trans === 'intro' && v.intro === 'blue' ? Math.max(0, 1 - age / 0.35) : 0;
			const ff = ffNext ? 1 : 0;
			// the end of the tape: the picture breaks up into snow, then the blue screen
			const toEnd = f.d - f.t;
			if (toEnd < 3.2) noise += smooth(3.2, 1.6, toEnd) * 2;
			tape(g, { af, noise: clamp(noise, 0, 2), band: bandY, roll: rollK, ff, rew: ffNext && next?.trans === 'rew' });
			if (mode === 'PAUSE' && f.playing) { /* a still frame judders by a line */ c.drawImage(scratch, 0, Math.floor(g.time * 12) % 2); }

			// the blue screen before the tape starts (and after it runs out); snow where there is no picture
			const blueIn = seg.trans === 'intro' && v.intro === 'blue' && f.t < 1.1, snowEnd = toEnd < 1.5 && toEnd > 0.7, blueEnd = toEnd <= 0.7;
			if (snowEnd) {
				c.fillStyle = K.deep; c.fillRect(0, 0, W, H);
				const tick = Math.floor(g.time * 30);
				for (let i = 0; i < (W * H) / 20; i++) { c.fillStyle = hash(i, tick) < 0.5 ? K.bone : K.tan; c.fillRect(Math.floor(hash(i + 1, tick) * W), Math.floor(hash(i + 2, tick) * H), 1 + Math.floor(hash(i, tick + 1) * 3), 1); }
			}
			if (blueIn || blueEnd) {
				c.fillStyle = K.blue; c.fillRect(0, 0, W, H);
				if (blueIn) label(c, 'PLAY >', 8, 8); else label(c, 'STOP', 8, 8);
			}
			else if (!snowEnd) osd(g, { mode, z, seg });

			// ---- post ------------------------------------------------------------------------------------------------
			post.dither = 0.12; post.crt = 0.6;
			post.wobble = [v.wob + (ffNext ? 1.2 : 0) + (mode === 'PAUSE' ? 0.6 : 0), 1.3, 1.1];
			if (f.drop > 0 && seg.chorus) post.flash = [K.bone, Math.pow(f.drop, 4) * 0.3];
			post.fade = Math.max(f.t < 0.4 ? 1 - f.t / 0.4 : 0, smooth(f.d - 0.25, f.d, f.t));
			if (seg.trans === 'intro' && v.intro === 'lens') post.fade = Math.max(post.fade, 1 - smooth(0.2, 1.6, f.t));
		},
	};
}

// where things are in each backdrop (backdrop pixels; measured on the prepared pictures)
const BEACH = { sea0: 136, sea1: 206, x1: 430, kid: [330, 336] as [number, number], ball: 268, run: 262 };
const PARK = { swing: [226, 112, 106] as [number, number, number], ground: 296 };
const CAR = { vp: [252, 194] as [number, number], line: [318, 258] as [number, number], pole: [392, 176, 205] as [number, number, number], sun: [200, 178] as [number, number] };
const LAKE = { glit: [190, 150, 150, 50] as [number, number, number, number], runFrom: [330, 300] as [number, number], edge: [95, 262] as [number, number], water: [40, 318] as [number, number] };
const BIRTHDAY = { candles: [[235, 196], [240, 193], [246, 190], [249, 199], [252, 189], [256, 196], [259, 188], [262, 198], [266, 189], [271, 191], [276, 192], [280, 198], [283, 194]] as [number, number][], out: [232, 178] as [number, number], cake: [262, 215] as [number, number], lamp: [378, 128] as [number, number] };
const LIVING = { tv: [62, 126, 92, 82] as [number, number, number, number], lamp: [312, 165] as [number, number] };
const YARD = { lanterns: [[132, 181], [167, 188], [200, 191], [230, 187], [260, 174]] as [number, number][], porch: [360, 176] as [number, number], kids: [[150, 330, 0], [330, 320, 1], [250, 352, 0]] as [number, number, number][] };
const CAMP = { fire: [256, 262] as [number, number] };
const FAIR = { wheel: [202, 78, 72] as [number, number, number] };
const CAKE = { spout: [167, 177] as [number, number], balloons: [[31, 77], [56, 42], [252, 20], [466, 95]] as [number, number][] };
// where each sparkler kid's sparkler burns (sprite pixels)
const TIPS: [number, number][] = [[56, 16], [49, 4], [50, 15], [53, 4], [54, 4]];

const world: WorldDef = {
	id: 'homevideo', pal: PAL, short: 180,
	img: {
		backyard: 'backyard.png', garden: 'garden.png', car: 'car.png', beach: 'beach.png', snow: 'snow.png', snowstreet: 'snowstreet.png', birthday: 'birthday.png', birthday_out: 'birthday_out.png',
		park: 'park.png', park2: 'park2.png', yard: 'yard.png', living: 'living.png', lake: 'lake.png', cabin: 'cabin.png', campfire: 'campfire.png', driveway: 'driveway.png',
		stage: 'stage.png', bbq: 'bbq.png', fair: 'fair.png', hall: 'hall.png', sink: 'sink.png', presents: 'presents.png', gran: 'gran.png', cake: 'cake.png',
	},
	anim: {
		dog: ['dog.png', -64], run_a: ['run_a.png', -64], run_b: ['run_b.png', -64], wave_a: ['wave_a.png', -64], wave_b: ['wave_b.png', -64],
		spark_kids: ['spark_kids.png', -64], swing: ['swing.png', -48], jumper: ['jumper.png', -48], car: ['cars.png', -128], gull: ['gull.png', -32],
		snow_kid: ['snow_kid.png', -64], sledder: ['sledder.png', -64], digger: ['digger.png', -64], hand: ['hand2.png', -128],
	},
	create,
};
export default world;
