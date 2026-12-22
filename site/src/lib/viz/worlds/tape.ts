// DEMOS: the bedroom four-track, and the night round it. Late at night in a small bedroom where the demos get made:
// the boombox's reels turn at the song's tempo, its needles kick, the desk lamp glows, fairy lights hang round the
// window. And then out of the room with the tape still playing: the drawer of cassettes, the cat asleep on the bed,
// headphones on the chair, the kettle in the dark kitchen, the street from the window, a car radio, the night bus,
// the laundrette. Lo-fi on purpose: worn tape, a tracking band that rolls, the deck's counter in the corner.
//
// The edit: a new place every 2-4 bars in the verses and every 1-2 bars in the choruses, each song walking its own
// order through the places (no place again within ~40 s); the drop of every chorus lands on the cassette's reels
// very close, a new tape each time. The music shows in light and machines only: lamps and screens on the beats,
// needles, faders, spinning drums and reels, rain harder in the choruses, headlights sweeping on the bars.
//
// Demos come from every era of the band, so each song is coloured by its era (meta.g picks the record's palette),
// then given its own version (see `version`): the hour, the weather, the lamp, the cassette in the deck, the cat,
// the order of the places, how the lights chase, the deck's overlay. No dates anywhere: counters only.
import type { WorldDef, WG, Ctx } from '../world.ts';
import { clamp, glow, hash, lerp, smooth, spr, frameAt, morph, TAU, beam, particles, rng, type Img } from '../kit.ts';
import { text } from '../font.ts';

const PAL = ['#0a0a0c', '#17181d', '#262a31', '#39414a', '#4f6670', '#6e8e94', '#a9c2bd', '#e6e0c8', '#fbf5e1', '#c2382e', '#e86a4a', '#f0b23c', '#3a6ea8', '#7aa6d6', '#6a3d7a'];
const K = { ink: PAL[0], night: PAL[1], dark: PAL[2], slate: PAL[3], steel: PAL[4], sea: PAL[5], pale: PAL[6], cream: PAL[7], bone: PAL[8], red: PAL[9], orange: PAL[10], amber: PAL[11], blue: PAL[12], sky: PAL[13], purple: PAL[14] };

// ---- the era's colours: the record's palette laid onto this room's slots (dark to light, then red, orange, amber, blue, sky, purple)
const ERA: Record<string, string> = { 'MERIDIAN': 'windows', 'MERIDIAN sessions': 'windows', 'Your Lacuna': 'lacuna', 'Your Lacuna sessions': 'lacuna', 'Waylaid in Aspic': 'aspic', 'Post Meridian': 'sketch', 'DEADTOOTH': 'warp', 'Call Me Annabel': 'annabel' };
// a record whose name is also a song's is looked up by a hash of its name, so the name stays out of the code
const fnv = (str: string) => { let h = 2166136261; for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
const ERA_HASHED: Record<number, string> = { 2813490597: 'warp' };
const eraOf = (g: string) => ERA[g] ?? ERA_HASHED[fnv(g)];
const TONES: Record<string, string[]> = {
	tape: PAL,
	windows: ['#07100f', '#0f2120', '#16302e', '#1f4440', '#2b5c55', '#3d7a6e', '#86b9a0', '#c2dcc0', '#eef3e0', '#c8342c', '#e0508a', '#f2c94c', '#0d6f8a', '#19c3d0', '#f39ab8'],
	lacuna: ['#0b0a0a', '#1a1817', '#2a2726', '#4f4a46', '#7d7671', '#aaa39b', '#d3cdc3', '#efeae0', '#fbf8f1', '#7a1f1b', '#b8322a', '#d9c9a8', '#3b5266', '#6f8fa6', '#7a1f1b'],
	aspic: ['#0a0807', '#1d1713', '#352a22', '#574536', '#806650', '#ad9175', '#d8c3a3', '#f3e9d2', '#fbf4e6', '#7a1c1a', '#b33a24', '#e0a040', '#3f5a4c', '#6f8c6a', '#7a1c1a'],
	sketch: ['#1a1a1f', '#26262c', '#3a3a40', '#5c5c63', '#84848a', '#ababaf', '#d0cfc8', '#e9e5d6', '#f6f2e4', '#c8463a', '#e05a7a', '#d8c25a', '#0d8fa0', '#19c3d0', '#f2a3b5'],
	warp: ['#050505', '#161616', '#2b2b2b', '#444444', '#5f5f5f', '#7c7c7c', '#bdbdbd', '#dedede', '#f4f4f2', '#c43b2e', '#c43b2e', '#e8e2c8', '#444444', '#9c9c9c', '#7c7c7c'],
	annabel: ['#0b0705', '#1e120b', '#3a2214', '#5e3a1f', '#8c5a2c', '#b8823e', '#e0b060', '#f6dc98', '#fbf1d8', '#9a2a2a', '#b8823e', '#e0b060', '#2d4a22', '#8fbf5a', '#1fa05a'],
};
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (c: number[]) => '#' + c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
const mix = (a: string, b: string, k: number) => { const A = rgb(a), B = rgb(b); return toHex(A.map((v, i) => v + (B[i] - v) * clamp(k))); };
/** A grade over a tone: warmer, cooler, or faded like a tape played too often. */
function grade(t: string[], g: string) {
	const lum = (h: string) => { const [r, gg, b] = rgb(h); return (r * 0.3 + gg * 0.59 + b * 0.11) / 255; };
	return t.map((c, i) => {
		const L = lum(c), mid = 1 - Math.abs(L - 0.5) * 2;
		if (g === 'warm') return mix(c, '#f0a040', 0.1 * mid + 0.03);
		if (g === 'cool') return mix(c, '#3a6ea8', 0.1 * mid + 0.03);
		if (g === 'faded') { const grey = toHex([L * 255, L * 255, L * 255]); return mix(mix(c, grey, i >= 9 ? 0.3 : 0.15), t[4], L < 0.2 ? 0.22 : L > 0.85 ? 0.1 : 0.05); }
		return c;
	});
}

// ---- where things are in the pictures (found by tools/worlds/tape_prep.py)
const BULBS: [number, number][] = [[185, 93], [186, 167], [187, 80], [187, 154], [188, 107], [196, 64], [205, 74], [220, 71], [238, 85], [255, 87], [270, 86], [287, 85], [303, 81], [316, 76], [335, 61], [337, 110], [341, 138], [343, 79], [343, 217], [346, 168], [347, 120], [347, 202]];
const WIN_BULBS: [number, number][] = [[17, 83], [33, 52], [55, 42], [119, 60], [174, 58], [221, 48], [285, 47], [328, 58], [376, 62], [444, 44], [493, 58], [477, 80], [490, 117], [472, 134], [490, 162], [492, 212], [481, 242], [504, 273], [472, 184], [43, 118], [42, 158], [21, 186], [32, 222], [10, 258], [12, 295]];
const SWING: [number, number, number, number][] = [[131, 94, 48, 59], [119, 157, 17, 19], [144, 157, 15, 19], [166, 161, 17, 18], [33, 186, 37, 67], [57, 188, 17, 18], [57, 211, 17, 18], [387, 161, 34, 45], [361, 164, 20, 19], [361, 192, 20, 21], [361, 211, 18, 20], [386, 212, 19, 19], [406, 212, 19, 19], [449, 178, 30, 60]];
const DSWING: [number, number, number, number][] = [[275, 148, 98, 48], [381, 153, 104, 58], [76, 243, 118, 68], [318, 305, 115, 56], [486, 146, 99, 67], [541, 273, 107, 74], [452, 84, 50, 54], [472, 28, 48, 59], [517, 66, 50, 61], [28, 175, 70, 73]];
const ROOM_SKY = [208, 84, 118, 128] as const; // the glass in the room picture
const ROOM_SPOTS: Record<string, [number, number]> = { window: [266, 150], desk: [140, 250], bed: [410, 300], wallL: [90, 160], wallR: [420, 175], sill: [300, 200], lamp: [170, 215] };
const DESK_SPOTS: [number, number][] = [[430, 170], [560, 200], [150, 120], [500, 300], [620, 130], [340, 110]];
// the boombox: VU faces, tape windows and their spindles, speakers, keys
const DECK = { vu: [[102, 45, 22, 10], [131, 45, 22, 10]], win: [[72, 63, 55, 34], [130, 63, 55, 34]], hubs: [[86, 79], [110, 79], [145, 79], [170, 79]], spk: [[37, 87, 26], [219, 87, 26], [37, 46, 9], [219, 46, 9]], band: [60, 34, 134, 7], keys: [72, 131] };
const CASS_HUBS: [number, number][] = [[32, 31], [66, 31]];

type Shot = 'room' | 'window' | 'desk' | 'deck' | 'reels' | 'shelf' | 'four' | 'drawer' | 'cat' | 'chair' | 'kitchen' | 'street' | 'carradio' | 'bus' | 'laundrette';
/** every place the edit walks through (the reels are the chorus's home shot, kept for the drops) */
const PLACES: Shot[] = ['room', 'window', 'desk', 'deck', 'shelf', 'four', 'drawer', 'cat', 'chair', 'kitchen', 'street', 'carradio', 'bus', 'laundrette'];

function version(n: number, era: string, sessions: boolean) {
	const r = rng(n * 7919 + 29), pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
	const hour = pick(['dusk', 'late', 'late', 'small', 'small', 'dawn', 'storm'] as const);
	const weather = hour === 'storm' ? 'rain' : pick(hour === 'dusk' || hour === 'late' ? (['clear', 'clear', 'rain', 'snow', 'fog', 'fireflies'] as const) : (['clear', 'clear', 'rain', 'snow', 'fog'] as const));
	const shuffle = <T,>(xs: T[]) => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
	const intro = pick(['street', 'window', 'drawer', 'kitchen', 'bus', 'room'] as Shot[]);
	const outro = pick(['room', 'window', 'cat', 'street', 'deck'].filter((q) => q !== intro) as Shot[]);
	return {
		era, hour, weather,
		grade: sessions ? pick(['faded', 'faded', 'warm', 'plain']) : pick(['plain', 'plain', 'warm', 'cool', 'faded']),
		lamp: pick(['amber', 'amber', 'amber', 'red', 'dim', 'tv'] as const),
		fairy: pick(['chase', 'blink', 'breathe', 'rainbow'] as const),
		tape: Math.floor(r() * 9),
		mode: pick(['play', 'rec', 'rec', 'dub'] as const),
		cat: r() < 0.25 ? -1 : Math.floor(r() * 3),
		osd: pick(['counter', 'counter', 'clock', 'play', 'none'] as const),
		/** the song's own walk through the places */
		cycle: shuffle(PLACES.filter((q) => q !== intro && q !== outro)),
		intro, outro,
		counter0: Math.floor(r() * 700),
		clockSpan: 35 + Math.floor(r() * 60),
		tracking: 0.4 + r() * 0.6,
		props: shuffle([0, 1, 2, 3, 4, 5, 6]),
		spots: shuffle(Object.keys(ROOM_SPOTS)),
		/** the washing in the drums, the lights going past the bus, the car outside */
		wash: shuffle([K.red, K.blue, K.amber, K.cream, K.sky, K.orange, K.purple]),
		seed: Math.floor(r() * 1e6),
	};
}

interface Seg { t0: number; t1: number; shot: Shot; n: number; ch: boolean; first: boolean; kind: string }
/** The edit, made once: cuts on bar lines (every 2-4 bars in a verse, every 1-2 in a chorus) and a place for each piece. */
function plan(a: Ctx['a'], v: ReturnType<typeof version>, isCh: (k: string) => boolean): Seg[] {
	const beats = a.b.length > 8 ? a.b : Array.from({ length: Math.ceil(a.d / 0.5) }, (_, i) => i * 0.5);
	const bars: number[] = []; for (let i = Math.max(0, a.bar | 0); i < beats.length; i += 4) bars.push(beats[i]);
	const secs = a.s.length ? a.s : [[0, a.d, 'verse', 50] as [number, number, string, number]];
	const pieces: Omit<Seg, 'shot' | 'n'>[] = [];
	secs.forEach(([s0, s1, kind]) => {
		const ch = isCh(kind), inner = bars.filter((b) => b > s0 + 0.3 && b < s1 - 0.3);
		const barLen = inner.length > 1 ? (inner[inner.length - 1] - inner[0]) / (inner.length - 1) : 2;
		const nb = ch ? clamp(Math.round(4 / barLen), 1, 3) : clamp(Math.round((kind === 'bridge' ? 8 : 6.5) / barLen), 2, 4);
		const edges = [s0];
		if (inner.length) inner.forEach((b, i) => { if ((i + 1) % nb === 0 && s1 - b > barLen * 0.9) edges.push(b); });
		else for (let t = s0 + 6; t < s1 - 3; t += 6) edges.push(t);
		edges.push(s1);
		// where no beats were found (a free intro, a held chord) the camera still moves on: no piece longer than ~8 s
		for (let j = edges.length - 1; j > 0; j--) { const len = edges[j] - edges[j - 1], n = Math.ceil(len / 8); for (let q = n - 1; q > 0; q--) edges.splice(j, 0, edges[j - 1] + (len * q) / n); }
		for (let j = 0; j < edges.length - 1; j++) pieces.push({ t0: edges[j], t1: edges[j + 1], ch, first: j === 0, kind });
	});
	const used = new Map<Shot, number>(); let p = 0, prev: Shot | '' = '';
	const take = (t0: number): Shot => {
		const L = v.cycle.length;
		for (let k = 0; k < L; k++) { const q = v.cycle[(p + k) % L]; if (q !== prev && t0 - (used.get(q) ?? -99) >= 40) { p += k + 1; return q; } }
		let best = v.cycle[0], bt = 1e9; for (const q of v.cycle) { const u = used.get(q) ?? -99; if (q !== prev && u < bt) { bt = u; best = q; } }
		return best;
	};
	return pieces.map((q, i) => {
		let shot: Shot;
		if (i === 0) shot = v.intro;
		else if (i === pieces.length - 1 && !q.ch) shot = v.outro;
		else if (q.ch && q.first) shot = 'reels';
		else shot = take(q.t0);
		used.set(shot, q.t0); prev = shot;
		return { ...q, shot, n: Math.floor(hash(i, v.seed) * 1000) };
	});
}

function create(x: Ctx) {
	const { img, anim, a, meta } = x, g0 = meta?.g ?? null;
	const era = g0 ? (eraOf(g0) ?? 'tape') : 'tape', sessions = !!g0 && /sessions/i.test(g0);
	const v = version(x.variant, era, sessions);
	const tone = grade(TONES[era] ?? PAL, v.grade);
	const isCh = (k: string) => k === 'chorus' || k === 'peak';
	const segs = plan(a, v, isCh);
	let segI = 0;
	const segAt = (t: number) => {
		if (segI >= segs.length) segI = 0;
		while (segI > 0 && t < segs[segI].t0) segI--;
		while (segI < segs.length - 1 && t >= segs[segI].t1) segI++;
		return segs[segI];
	};
	/** the piece of the edit now on screen, and how far through it (0..1) */
	let seg: Seg = segs[0], segK = 0;
	const hourStart = { dusk: 20 * 60 + 40, late: 23 * 60 + 10, small: 2 * 60 + 15, dawn: 4 * 60 + 35, storm: 30 }[v.hour];
	let lastShot = '', shotAt = -9, catUp = -9, homeN = 0;

	// ---- the night outside
	/** How far the night has got: 0 deepest night, 1 daylight; the hour's own course over the song. */
	function light(f: WG['f']) {
		const p = f.progress;
		switch (v.hour) {
			case 'dusk': return 0.55 * (1 - smooth(0, 0.8, p));
			case 'late': return 0.05;
			case 'small': return smooth(0.7, 1, p) * 0.25;
			case 'dawn': return smooth(0.05, 1, p) * 0.85;
			default: return 0.1;
		}
	}
	function skyCols(f: WG['f']): [string, string, string] {
		const L = light(f);
		if (v.hour === 'storm') return [K.night, K.dark, K.slate];
		if (v.hour === 'dusk') return [mix(K.ink, K.purple, L * 1.2), mix(K.night, K.orange, L), mix(K.blue, K.amber, L * 1.3)];
		if (v.hour === 'dawn') return [mix(K.ink, K.blue, L * 1.1), mix(K.night, K.sky, L), mix(K.dark, K.amber, L)];
		return [K.ink, mix(K.night, K.dark, L * 3), mix(K.dark, K.blue, 0.5 + L * 2)];
	}
	const stars = Array.from({ length: 70 }, (_, i) => [hash(i, 1), hash(i, 2), hash(i, 3)]);
	let bolt = -9;
	/** The sky in a rectangle: its hour, the stars, the moon, cloud, and what falls from it. */
	function sky(g: WG, x0: number, y0: number, w: number, h: number, s: number) {
		const { c, f } = g, [top, mid, low] = skyCols(f), L = light(f);
		const gr = c.createLinearGradient(0, y0, 0, y0 + h); gr.addColorStop(0, top); gr.addColorStop(0.55, mid); gr.addColorStop(1, low);
		c.fillStyle = gr; c.fillRect(x0, y0, w, h);
		if (L < 0.35 && v.hour !== 'storm') for (const [sx, sy, tw] of stars) {
			const on = Math.sin(g.time * (0.6 + tw) + tw * 20) > -0.3 - (f.chorus ? f.kick * 0.6 : 0);
			if (on && sy < 0.75) { c.fillStyle = tw < 0.15 ? K.sky : K.pale; c.fillRect(Math.round(x0 + sx * w), Math.round(y0 + sy * h * 0.8), s > 1 && tw < 0.1 ? 2 : 1, 1); }
		}
		// the moon crosses over the song (not at dusk or in a storm)
		if (v.hour === 'late' || v.hour === 'small' || (v.hour === 'dawn' && L < 0.5)) {
			const mx = x0 + w * lerp(0.15, 0.85, f.progress), my = y0 + h * (0.28 - Math.sin(f.progress * Math.PI) * 0.12), r = 4 * s;
			glow(c, mx, my, r * 4, K.pale, 0.18);
			c.fillStyle = K.cream; c.beginPath(); c.arc(mx, my, r, 0, TAU); c.fill();
			c.fillStyle = K.pale; c.fillRect(Math.round(mx - r * 0.3), Math.round(my - r * 0.2), Math.max(1, s), Math.max(1, s));
		}
		if (v.hour === 'dusk' && L > 0.2) glow(c, x0 + w * 0.7, y0 + h * (0.8 + (1 - L) * 0.4), 30 * s, K.amber, L * 0.6);
		// cloud banks for storm, fog and rain
		if (v.hour === 'storm' || v.weather === 'rain' || v.weather === 'fog') for (let i = 0; i < 5; i++) {
			const cw = w * (0.4 + hash(i, 4) * 0.4), cy = y0 + h * (0.1 + hash(i, 5) * 0.45), cx = x0 + ((hash(i, 6) * (w + cw) + f.t * (1.5 + hash(i, 7)) * s) % (w + cw)) - cw / 2;
			c.fillStyle = i % 2 ? K.night : mix(K.dark, top, 0.3);
			for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(cx + (k - 1.5) * cw * 0.22, cy + Math.abs(k - 1.5) * 2 * s, cw * 0.17, 0, TAU); c.fill(); }
		}
		if (v.hour === 'storm') {
			if (f.hit > 0.92 && f.t - bolt > 3) bolt = f.t;
			const age = f.t - bolt;
			if (age >= 0 && age < 0.2) { c.fillStyle = K.pale; c.globalAlpha = (0.2 - age) * 3; c.fillRect(x0, y0, w, h); c.globalAlpha = 1; }
		}
	}
	/** Weather in front of the far view (rain, snow, fireflies, fog), inside a rectangle. */
	function weather(g: WG, x0: number, y0: number, w: number, h: number, s: number) {
		const { c, f } = g, heavy = f.chorus ? 1 : 0.6;
		c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip();
		if (v.weather === 'rain') {
			c.fillStyle = K.sky; c.globalAlpha = 0.5;
			particles(Math.round(70 * heavy * (w / 200)), 31, f.t, 0.5, (i, age, r1) => { const px = x0 + r1 * w + age * 6, py = y0 + age / 0.5 * h; c.fillRect(Math.round(px), Math.round(py), 1, 2 + s); });
			c.globalAlpha = 1;
		} else if (v.weather === 'snow') {
			particles(Math.round(60 * heavy * (w / 200)) + 10, 33, f.t, 8, (i, age, r1, r2, r3) => { const px = x0 + ((r1 * w + Math.sin(age * 2 + r3 * 9) * 4 * s) % w), py = y0 + age * h; c.fillStyle = r2 < 0.2 ? K.pale : K.bone; c.fillRect(Math.round(px), Math.round(py), r2 < 0.15 ? 2 : 1, r2 < 0.15 ? 2 : 1); });
		} else if (v.weather === 'fireflies') {
			particles(18, 35, f.t, 6, (i, age, r1, r2, r3) => { const on = Math.sin(age * 9 + r3 * 7) > 0.3 || (f.chorus && f.kick > 0.6); if (!on) return; const px = x0 + r1 * w + Math.sin(age * 3 + r2 * 5) * 6 * s, py = y0 + h * (0.55 + r2 * 0.4) + Math.cos(age * 2 + r1 * 5) * 4 * s; glow(c, px, py, 3 * s, K.amber, 0.5); c.fillStyle = K.amber; c.fillRect(Math.round(px), Math.round(py), 1, 1); });
		} else if (v.weather === 'fog') {
			for (let i = 0; i < 3; i++) { const fy = y0 + h * (0.45 + i * 0.18) + Math.sin(f.t * 0.2 + i) * 3 * s; c.globalAlpha = 0.22; c.fillStyle = K.steel; c.fillRect(x0, Math.round(fy), w, Math.round(6 * s)); }
			c.globalAlpha = 1;
		}
		c.restore();
	}

	// ---- small pieces
	function clockText(f: WG['f']) {
		const m = Math.floor(hourStart + f.progress * v.clockSpan) % (24 * 60), hh = Math.floor(m / 60) % 12 || 12, mm = m % 60;
		return `${hh}:${String(mm).padStart(2, '0')}`;
	}
	function bulbs(g: WG, list: [number, number][], ox: number, oy: number, s: number, dim: number) {
		const { c, f } = g, beat = Math.floor(f.beat), cols = [K.amber, K.orange, K.red, K.sky, K.purple, K.cream];
		list.forEach(([bx, by], i) => {
			let k = 0.55 + 0.15 * Math.sin(g.time * 1.3 + i * 1.7), col = K.amber;
			if (f.chorus || f.runup > 0) {
				const sp = f.runup > 0 && !f.chorus ? 1 + f.runup * 3 : 1;
				if (v.fairy === 'chase') k = ((i - Math.floor(f.beat * 2 * sp)) % 4 + 4) % 4 === 0 ? 1.2 : 0.4;
				else if (v.fairy === 'blink') k = (i + beat) % 2 === 0 ? 0.3 + f.kick : 0.5;
				else if (v.fairy === 'breathe') k = 0.5 + f.kick * 0.8;
				else { k = 0.7 + f.kick * 0.5; col = cols[(i + beat) % cols.length]; }
				if (f.finale) col = cols[(i + Math.floor(f.beat * 2)) % cols.length];
			}
			k *= dim;
			glow(c, ox + bx * s, oy + by * s, 5 * s + k * 3 * s, col, 0.35 * k);
			c.fillStyle = k > 0.8 ? K.bone : col; c.fillRect(Math.round(ox + bx * s - (s > 1 ? 1 : 0)), Math.round(oy + by * s - (s > 1 ? 1 : 0)), s > 1 ? 2 : 1, s > 1 ? 2 : 1);
		});
	}
	function lampGlow(g: WG, lx: number, ly: number, r: number) {
		const { c, f } = g, flare = f.chorus ? 0.12 + f.barKick * 0.35 + f.drop * 0.5 : f.runup * 0.2;
		if (v.lamp === 'tv') {
			const fl = 0.18 + 0.12 * hash(Math.floor(g.time * 12)) + (f.chorus ? f.kick * 0.2 : 0);
			glow(c, lx - r * 0.8, ly + r * 0.9, r * 2.4, K.sky, fl); glow(c, lx - r * 0.8, ly + r * 0.9, r, K.bone, fl * 0.4);
			return;
		}
		const col = v.lamp === 'red' ? K.red : K.amber, base = v.lamp === 'dim' ? 0.12 : 0.22;
		glow(c, lx, ly, r * (1 + flare * 0.6), col, base + flare);
		glow(c, lx, ly, r * 0.35, K.bone, (base + flare) * 0.8);
	}
	/** One piece of a picture lifted and drawn tipped or hopped about its top or bottom centre. */
	function lifted(c: CanvasRenderingContext2D, im: Img, sx: number, sy: number, w: number, h: number, dx: number, dy: number, rot: number, hop: number, behind: string | null) {
		if (Math.abs(rot) < 0.004 && hop < 0.5) return;
		if (behind) { c.fillStyle = behind; c.fillRect(dx, dy, w, h); }
		c.save(); c.translate(dx + w / 2, dy + (hop > 0 ? h : 0) - Math.round(hop)); c.rotate(rot);
		c.drawImage(im, sx, sy, w, h, -w / 2, hop > 0 ? -h : 0, w, h); c.restore();
	}
	const stripPos = (rects: number[][]) => { let xx = 0; const mh = Math.max(...rects.map((q) => q[3])); return rects.map((q) => { const p = [xx, mh - q[3]]; xx += q[2]; return p; }); };
	const swingAt = stripPos(SWING), dswingAt = stripPos(DSWING);

	// ---- the shots
	function room(g: WG, s: number) {
		const { c, W, H, f } = g, R = img.room; if (!R) return;
		const spots = v.spots, k = seg.n;
		const from = ROOM_SPOTS[spots[k % spots.length]], to = ROOM_SPOTS[spots[(k + 1) % spots.length]];
		const along = smooth(0, 1, segK) * (seg.ch ? 0.3 : 0.6);
		const px = lerp(from[0], to[0], along), py = lerp(from[1], to[1], along);
		const cx = Math.round(clamp(px - W / 2 / s, 0, 512 - W / s)), cy = Math.round(clamp(py - H / 2 / s - (f.chorus ? f.barKick * 2 : 0), 0, 512 - H / s));
		c.save(); c.scale(s, s); c.translate(-cx, -cy);
		const [sx0, sy0, skw, skh] = ROOM_SKY;
		sky(g, sx0, sy0, skw, skh, 1); weather(g, sx0, sy0, skw, skh, 1);
		c.drawImage(R, 0, 0);
		// a car goes by: its headlights cross the ceiling and the wall
		const carBar = Math.floor(f.bar / 2);
		if (hash(carBar, 11) < 0.35) {
			const kk = (f.bar / 2) % 1, hx = lerp(560, -160, kk);
			c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.09 * Math.sin(kk * Math.PI);
			c.fillStyle = K.pale; c.beginPath(); c.moveTo(hx, 0); c.lineTo(hx + 50, 0); c.lineTo(hx + 120, 260); c.lineTo(hx + 70, 260); c.closePath(); c.fill(); c.restore();
		}
		// the night in the room; the lamp and the fairy lights against it
		const dark = (v.lamp === 'dim' || v.lamp === 'tv' ? 0.22 : 0.1) + (f.alt ? 0.12 : 0) + (f.kind === 'outro' ? smooth(f.d - 12, f.d - 2, f.t) * 0.3 : 0);
		c.fillStyle = K.ink; c.globalAlpha = dark; c.fillRect(0, 0, 512, 512); c.globalAlpha = 1;
		lampGlow(g, 150, 203, 70);
		bulbs(g, BULBS, 0, 0, 1, 1);
		// the posters and polaroids swing on the kicks of a chorus, and when the song hits hard
		const sw = img.swing;
		if (sw && (f.chorus || f.hit > 0.8)) SWING.forEach(([px2, py2, w, h], i) => {
			const ph = (Math.floor(f.beat) + i) % 2 ? 1 : -1, amp = (f.chorus ? 0.05 + f.drop * 0.1 : 0.02) * (f.finale ? 1.6 : 1);
			lifted(c, sw, swingAt[i][0], swingAt[i][1], w, h, px2, py2, ph * f.kick * amp, 0, K.night);
		});
		// the clock on the sill
		c.fillStyle = K.ink; c.fillRect(268, 212, 27, 11); c.fillStyle = K.dark; c.fillRect(269, 213, 25, 9);
		text(c, clockText(f), 281, 214, v.lamp === 'tv' ? K.sky : K.red, 1, 0.5);
		glow(c, 281, 217, 14, K.red, 0.12);
		// the cat on the bed
		cat(g, 392, 322, 1);
		c.restore();
	}
	function cat(g: WG, x0: number, y0: number, s: number) {
		if (v.cat < 0) return;
		const { c, f } = g, sl = anim.cat_sleep, si = anim.cat_sit;
		if (f.drop > 0.95) catUp = f.t;
		const awake = f.chorus || f.t - catUp < 6;
		if (awake && si) {
			const hop = f.finale ? Math.round(f.kick * 4) : f.chorus && Math.floor(f.beat) % 4 === 0 ? Math.round(f.kick * 2) : 0;
			spr(c, si[v.cat % si.length], x0, y0 - hop, { s, flip: true });
		} else if (sl) {
			const br = 1 + Math.sin(f.t * 1.6) * 0.03;
			spr(c, sl[v.cat % sl.length], x0, y0, { s, sy: s * br, sx: s });
		}
	}
	function windowView(g: WG) {
		const { c, W, H, f } = g, Wn = img.window; if (!Wn) return room(g, 1);
		// close at the window; on a wide screen the whole window, on a phone a slow look from one pane to the other
		const s = Math.max(W / 512, H / 512) > 1 ? Math.max(W / 512, H / 512) : 1;
		const maxX = 512 * s - W, maxY = 512 * s - H;
		const e = smooth(0, 1, segK), from = hash(seg.n, 1), to = hash(seg.n, 2);
		const cx = Math.round(maxX * lerp(from, to, e * 0.8)), cy = Math.round(clamp(lerp(240 + hash(seg.n, 3) * 100, 240 + hash(seg.n, 4) * 100, e * 0.8) * s - H / 2, 0, maxY));
		c.save(); c.translate(-cx, -cy); c.scale(s, s);
		for (const [x0, x1] of [[66, 247], [266, 446]]) { sky(g, x0, 59, x1 - x0, 380, 2); weather(g, x0, 59, x1 - x0, 380, 2); }
		c.drawImage(Wn, 0, 0);
		// the street lamp outside
		const flick = f.hit > 0.9 && hash(Math.floor(f.t * 9)) < 0.3 ? 0.4 : 1;
		glow(c, 398, 232, 26, K.amber, 0.3 * flick); beam(c, 398, 236, 0, 120, 70, K.amber, 0.1 * flick);
		// a light goes on and off in the house over the road
		if (hash(Math.floor(f.bar / 4), 7) < 0.6) glow(c, 320, 292, 12, K.amber, 0.25);
		// rain on the glass
		if (v.weather === 'rain') particles(26, 41, f.t, 5, (i, age, r1, r2) => { const px = (r1 < 0.5 ? 70 + r1 * 2 * 170 : 270 + (r1 - 0.5) * 2 * 170), py = 70 + r2 * 300 + (age > 0.7 ? (age - 0.7) * 300 : 0); c.fillStyle = K.pale; c.globalAlpha = 0.6; c.fillRect(Math.round(px), Math.round(py), 2, 2); c.fillStyle = K.ink; c.fillRect(Math.round(px), Math.round(py) + 2, 2, 1); c.globalAlpha = 1; });
		c.fillStyle = K.ink; c.globalAlpha = f.alt ? 0.2 : 0.05; c.fillRect(0, 0, 512, 512); c.globalAlpha = 1;
		bulbs(g, WIN_BULBS, 0, 0, 1, 1.1);
		// a moth at the glass in the quiet parts
		const M = anim.moth;
		if (M && !f.chorus) { const mx = 250 + Math.sin(f.t * 1.7) * 60 + Math.sin(f.t * 4.1) * 10, my = 200 + Math.cos(f.t * 1.3) * 50; spr(c, frameAt(M, f.t * 6), mx, my, { ax: 0.5, ay: 0.5 }); }
		c.restore();
	}
	function desk(g: WG) {
		const { c, W, H, f } = g, D = img.desk; if (!D) return room(g, 1);
		const s = Math.max(1, W / D.width, H / D.height);
		const k = seg.n;
		const p0 = DESK_SPOTS[k % DESK_SPOTS.length], p1 = DESK_SPOTS[(k + 1) % DESK_SPOTS.length];
		const along = smooth(0, 1, segK) * 0.6;
		const px = lerp(p0[0], p1[0], along), py = lerp(p0[1], p1[1], along);
		const cx = Math.round(clamp(px * s - W / 2, 0, D.width * s - W)), cy = Math.round(clamp(py * s - H / 2, 0, D.height * s - H));
		c.save(); c.translate(-cx, -cy); c.scale(s, s);
		c.drawImage(D, 0, 0);
		c.fillStyle = K.ink; c.globalAlpha = v.lamp === 'dim' || v.lamp === 'tv' ? 0.3 : 0.08; c.fillRect(0, 0, D.width, D.height); c.globalAlpha = 1;
		lampGlow(g, 118, 30, 120);
		if (v.lamp !== 'tv') beam(c, 118, 40, -0.35, 260, 220, v.lamp === 'red' ? K.red : K.amber, 0.06 + (f.chorus ? f.barKick * 0.08 : 0));
		// the clock radio's digits
		c.fillStyle = K.ink; c.fillRect(196, 151, 54, 17);
		const t2 = clockText(f), colon = Math.floor(g.time) % 2 === 0;
		text(c, colon ? t2 : t2.replace(':', ' '), 223, 154, K.red, 2 / 2, 0.5);
		glow(c, 223, 158, 22, K.red, 0.18);
		// steam off the mug
		particles(7, 51, f.t, 3, (i, age, r1) => { const sx = 62 + Math.sin(age * 5 + r1 * 6) * 3 + r1 * 4 - 2, sy = 182 - age * 34; c.fillStyle = K.pale; c.globalAlpha = 0.35 * (1 - age); c.fillRect(Math.round(sx), Math.round(sy), 1, 2); });
		c.globalAlpha = 1;
		// the cassettes, the mug and the polaroids hop on the kicks of a chorus
		const ds = img.dswing;
		if (ds && (f.chorus || f.runup > 0.5)) DSWING.forEach(([qx, qy, w, h], i) => {
			const on = (Math.floor(f.beat) + i) % 2 === 0, hop = on ? f.kick * (f.chorus ? 3 + f.drop * 5 : 1) * (f.finale ? 1.5 : 1) : 0;
			if (i >= 6 && i < 9) lifted(c, ds, dswingAt[i][0], dswingAt[i][1], w, h, qx, qy, (on ? 1 : -1) * f.kick * 0.06, 0, K.ink);
			else if (hop >= 0.5) { c.fillStyle = K.ink; c.globalAlpha = 0.5; c.fillRect(qx + 4, qy + h - 4, w - 8, 3); c.globalAlpha = 1; lifted(c, ds, dswingAt[i][0], dswingAt[i][1], w, h, qx, qy, 0, hop, null); }
		});
		c.restore();
	}
	/** The boombox close up: reels turning, needles, speakers pumping. */
	function deck(g: WG) {
		const { c, W, H, f } = g, Dk = img.deck; if (!Dk) return room(g, 1);
		// the wall behind, out of focus, with the fairy lights as soft discs
		const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, K.night); gr.addColorStop(0.7, K.dark); gr.addColorStop(1, K.ink);
		c.fillStyle = gr; c.fillRect(0, 0, W, H);
		for (let i = 0; i < 9; i++) { const bx = hash(i, 61) * W, by = H * (0.05 + hash(i, 62) * 0.35), on = f.chorus ? (i + Math.floor(f.beat)) % 3 !== 0 : true; glow(c, bx, by, 10 + hash(i, 63) * 8, i % 4 === 0 ? K.orange : K.amber, on ? 0.25 + (f.chorus ? f.kick * 0.2 : 0) : 0.08); }
		lampGlow(g, W * 0.1, H * 0.15, H * 0.5);
		// the desk top
		const deskY = Math.round(H * (H > W ? 0.6 : 0.8));
		c.fillStyle = K.ink; c.fillRect(0, deskY, W, H - deskY); c.fillStyle = K.slate; c.fillRect(0, deskY, W, 1);
		glow(c, W * 0.3, deskY + 4, W * 0.4, v.lamp === 'red' ? K.red : K.amber, 0.12);
		// a cassette case lying in front on a phone
		if (H > W && anim.cassettes) spr(c, anim.cassettes[(v.tape + 3) % 9], W / 2, H * 0.86, { ax: 0.5, ay: 0.5 });
		// the deck: whole on a wide screen; on a phone, a slow look from one side to the other, moving on the bar in a chorus
		const s = W >= 300 ? 1 : 1, over = Math.max(0, 256 - W + 8);
		const look = f.chorus ? (Math.floor(f.bar) % 2 ? 1 : 0) : 0.5 + 0.5 * Math.sin(f.t * 0.12);
		const dx = Math.round(over > 0 ? 4 - over * look : (W - 256) / 2), dy = deskY - 124 - (f.chorus ? Math.round(f.barKick * 1) : 0);
		c.save(); c.translate(dx, dy); c.scale(s, s);
		spr(c, Dk, 0, 0, { ax: 0, ay: 0 });
		const playing = f.playing !== false;
		// speakers pump with the kick
		const pumpK = (f.chorus ? 0.08 : 0.03) * f.kick * (f.finale ? 1.4 : 1);
		DECK.spk.forEach(([sx, sy, r]) => { if (pumpK < 0.004) return; c.save(); c.beginPath(); c.arc(sx, sy, r, 0, TAU); c.clip(); const k2 = 1 + pumpK; c.drawImage(Dk, sx - r, sy - r, r * 2, r * 2, sx - r * k2, sy - r * k2, r * 2 * k2, r * 2 * k2); c.restore(); });
		// the tuning band's pointer
		const [bx, by, bw] = DECK.band, pos = f.chorus ? hash(Math.floor(f.bar), 3) : 0.3 + 0.1 * Math.sin(f.t * 0.2);
		c.fillStyle = K.red; c.fillRect(Math.round(bx + pos * bw), by, 1, 7);
		// the needles
		const lvl = clamp(f.energy * 0.7 + f.kick * (f.chorus ? 0.5 : 0.25) + f.runup * 0.2 + (f.chorus && f.kick > 0.7 ? 0.4 : 0));
		DECK.vu.forEach(([vx, vy, vw, vh], i) => vu(c, vx, vy, vw, vh, clamp(lvl * (i ? 0.95 : 1) + (hash(Math.floor(f.t * 12), i) - 0.5) * 0.08)));
		// the tape in the left window (and the right, when dubbing)
		const turn = f.beat * 0.25 * TAU;
		DECK.win.forEach(([wx, wy, ww, wh], wi) => {
			if (wi === 1 && v.mode !== 'dub') return;
			c.save(); c.beginPath(); c.rect(wx + 4, wy + 6, ww - 8, wh - 14); c.clip();
			const [h1, h2] = [DECK.hubs[wi * 2], DECK.hubs[wi * 2 + 1]], pr = f.progress;
			c.fillStyle = K.night; c.beginPath(); c.arc(h1[0], h1[1], lerp(13, 7, pr), 0, TAU); c.fill(); c.beginPath(); c.arc(h2[0], h2[1], lerp(7, 13, pr), 0, TAU); c.fill();
			c.restore();
			hubDraw(c, h1[0], h1[1], 4, playing ? turn * 0.8 : 0); hubDraw(c, h2[0], h2[1], 4, playing ? turn : 0);
		});
		// the keys held down, and the record light
		const kx = DECK.keys[0];
		c.fillStyle = K.ink; c.globalAlpha = 0.45; c.fillRect(kx + 27, 105, 8, 12); if (v.mode !== 'play') c.fillRect(kx, 105, 8, 12); c.globalAlpha = 1;
		if (v.mode !== 'play') { c.fillStyle = Math.floor(g.time * 2) % 2 || f.chorus ? K.red : K.dark; c.fillRect(127, 48, 2, 2); if (f.chorus) glow(c, 128, 49, 5, K.red, 0.4); }
		c.restore();
		cat(g, over > 0 ? W - 30 : Math.max(26, dx - 28), deskY + 1, 1);
	}
	function vu(c: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number, lvl: number) {
		c.fillStyle = K.amber; c.fillRect(x0 + 1, y0 + 1, w - 2, h - 2);
		c.fillStyle = K.cream; c.fillRect(x0 + 2, y0 + 1, w - 4, 2);
		for (let i = 0; i < 6; i++) { c.fillStyle = i >= 4 ? K.red : K.dark; c.fillRect(x0 + 2 + Math.round(i * (w - 5) / 5), y0 + 2, 1, 1); }
		const px = x0 + w / 2, py = y0 + h + 2, ang = lerp(-0.95, 0.95, lvl), len = h + 1;
		c.fillStyle = K.ink;
		for (let k = 2; k < len; k++) { const qx = Math.round(px + Math.sin(ang) * k), qy = Math.round(py - Math.cos(ang) * k); if (qy >= y0 + 1 && qy < y0 + h - 1) c.fillRect(qx, qy, 1, 1); }
		if (lvl > 0.92) { c.fillStyle = K.red; c.fillRect(x0 + w - 3, y0 + h - 3, 2, 1); }
	}
	function hubDraw(c: CanvasRenderingContext2D, x0: number, y0: number, r: number, ang: number) {
		c.fillStyle = K.cream; c.beginPath(); c.arc(x0, y0, r, 0, TAU); c.fill();
		c.fillStyle = K.ink; c.beginPath(); c.arc(x0, y0, r * 0.55, 0, TAU); c.fill();
		c.fillStyle = K.cream;
		for (let k = 0; k < 6; k++) { const a2 = ang + (k * TAU) / 6; c.fillRect(Math.round(x0 + Math.cos(a2) * r * 0.5 - 0.5), Math.round(y0 + Math.sin(a2) * r * 0.5 - 0.5), Math.max(1, Math.round(r * 0.2)), Math.max(1, Math.round(r * 0.2))); }
	}
	/** The cassette very close: the hubs turning at the tempo, the tape winding from one side to the other over the song. */
	function reels(g: WG) {
		const { c, W, H, f, post } = g, C = anim.cassettes; if (!C) return deck(g);
		const gr = c.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, Math.max(W, H) * 0.7); gr.addColorStop(0, K.dark); gr.addColorStop(1, K.ink);
		c.fillStyle = gr; c.fillRect(0, 0, W, H);
		const zoomIn = f.chorus ? smooth(0, f.spb * 4, f.dropAge) : 0;
		const s = Math.max(2, Math.floor(Math.min(W / 92, H / 62))) + (zoomIn > 0.5 && W > H ? 1 : 0);
		const tilt = f.chorus ? Math.sin(f.bar * Math.PI) * 0.03 : 0.02 * Math.sin(f.t * 0.3);
		const cx = W / 2, cy = H / 2 + (H > W ? -H * 0.08 : 0);
		c.save(); c.translate(cx, cy); c.rotate(tilt); c.scale(s, s); c.translate(-48, -32);
		// the tape packs behind the window, then the shell over them, then the hubs
		const pr = f.progress, turn = f.beat * 0.25 * TAU;
		c.drawImage(C[(v.tape + homeN) % C.length], 0, 0);
		c.save(); c.beginPath(); c.rect(38, 24, 22, 14); c.clip();
		c.fillStyle = K.night; c.fillRect(38, 24, 22, 14);
		c.fillStyle = mix(K.dark, K.orange, 0.25); c.beginPath(); c.arc(CASS_HUBS[0][0], CASS_HUBS[0][1], lerp(17, 7, pr), 0, TAU); c.fill(); c.beginPath(); c.arc(CASS_HUBS[1][0], CASS_HUBS[1][1], lerp(7, 17, pr), 0, TAU); c.fill();
		c.fillStyle = K.slate; c.fillRect(38, 24, 22, 1);
		c.restore();
		CASS_HUBS.forEach(([hx, hy], i) => { c.fillStyle = K.ink; c.beginPath(); c.arc(hx, hy, 4.5, 0, TAU); c.fill(); hubDraw(c, hx, hy, 3.5, turn * (i ? 1 : lerp(0.5, 1.6, pr))); });
		c.restore();
		// light catching the shell on the kicks
		glow(c, cx - 20 * s, cy - 14 * s, 18 * s, K.pale, 0.05 + (f.chorus ? f.kick * 0.1 : 0));
		// the counter under it
		const n = Math.floor(v.counter0 + f.t * 1.3) % 1000;
		const ty = Math.round(cy + 36 * s + 4);
		if (ty < H - 10) { c.fillStyle = K.ink; c.fillRect(Math.round(cx - 22), ty - 2, 44, 13); text(c, String(n).padStart(3, '0'), cx, ty + 1, K.cream, 1, 0.5); }
		if (f.chorus) post.zoom = Math.max(post.zoom, 1 + 0.08 * (1 - zoomIn) * (f.dropAge < f.spb * 8 ? 1 : 0) + f.barKick * 0.02);
	}
	/** The shelf of knick-knacks, built here and seen close (two pixels to the pixel): planks, cassette spines, the lava
	 * lamp, the snow globe, a robot, a little TV, the plant, the walkman, the cat. In a chorus they hop on the kicks. */
	function shelf(g: WG) {
		const { c, W, H, f } = g, S = 2, w = Math.ceil(W / S), h = Math.ceil(H / S);
		c.save(); c.scale(S, S);
		const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, K.dark); gr.addColorStop(1, K.night);
		c.fillStyle = gr; c.fillRect(0, 0, w, h);
		for (let x0 = (Math.round(f.t * 0.6) % 9); x0 < w; x0 += 9) { c.fillStyle = K.night; c.fillRect(x0, 0, 1, h); }
		lampGlow(g, -6, h * 0.25, h * 0.8);
		const rows = h > w ? 2 : 1, gap = Math.floor(h / rows), beat = Math.floor(f.beat);
		// a string of fairy lights sagging across the wall, and polaroids taped under it
		for (let k = 0; k * 10 < w + 10; k++) {
			const bx = k * 10 + 4, by = 5 + Math.sin((bx / w) * Math.PI) * 7 + (k % 2);
			c.fillStyle = K.ink; c.fillRect(bx - 5, Math.round(by - 1), 10, 1);
			const on = f.chorus ? ((k + beat) % (v.fairy === 'chase' ? 3 : 2) === 0 ? 1 : 0.35) : 0.6 + 0.2 * Math.sin(g.time + k);
			const col = v.fairy === 'rainbow' && f.chorus ? [K.amber, K.red, K.sky, K.purple][(k + beat) % 4] : K.amber;
			glow(c, bx, by + 1, 5, col, 0.4 * on); c.fillStyle = on > 0.8 ? K.bone : col; c.fillRect(bx, Math.round(by), 1, 2);
		}
		if (rows === 1) for (let k = 0; k < 3; k++) {
			const px2 = Math.round(w * (0.18 + k * 0.3) + hash(k, 21) * 10), py2 = 16 + Math.round(hash(k, 22) * 6), sw2 = f.chorus ? Math.round(((beat + k) % 2 ? 1 : -1) * f.kick) : 0;
			c.fillStyle = K.cream; c.fillRect(px2 + sw2, py2, 14, 16); c.fillStyle = [K.dark, K.steel, K.slate][k]; c.fillRect(px2 + 2 + sw2, py2 + 2, 10, 10);
			c.fillStyle = [K.sky, K.orange, K.pale][k]; c.fillRect(px2 + 4 + sw2, py2 + 7, 6, 3); c.fillStyle = K.pale; c.fillRect(px2 + 4, py2 - 2, 6, 3);
		}
		const jump = (i: number) => { if (!(f.chorus || f.runup > 0.6)) return 0; const on = (beat + i) % (f.finale ? 1 : 2) === 0; return on ? Math.round(f.kick * (f.chorus ? 3 + f.drop * 4 : 1.5)) : 0; };
		// a slow drift along the shelf; a new stretch of it on every bar of a chorus
		const drift = f.chorus ? (hash(Math.floor(f.bar), 5) * 60) : (f.t * 2) % 120;
		const fr = (name: string, i: number) => { const A = anim[name]; return A ? A[((i % A.length) + A.length) % A.length] : undefined; };
		for (let rI = 0; rI < rows; rI++) {
			const py = gap * (rI + 1) - 8;
			c.fillStyle = K.slate; c.fillRect(0, py, w, 4); c.fillStyle = K.steel; c.fillRect(0, py, w, 1); c.fillStyle = K.ink; c.fillRect(0, py + 4, w, 3);
			glow(c, w * 0.3, py - 10, 40, v.lamp === 'red' ? K.red : K.amber, 0.08);
			let xx = 4 - Math.round(drift) - rI * 37, n = 0;
			while (xx < w + 4) {
				const th = (v.props[(n + rI * 3) % 7] + Math.floor(n / 7)) % 8, hop = jump(n + rI * 3); n++;
				if (th === 7 || n % 3 === 0) {
					// a run of cassette spines, each its own colour, hopping one by one in a chorus
					const k0 = 5 + ((n + rI) % 4) * 2;
					for (let k = 0; k < k0; k++) {
						const col = [K.cream, K.red, K.blue, K.amber, K.pale, K.purple, K.orange, K.sea][(k * 3 + n + rI) % 8], hh = 20 + ((k * 7 + n) % 3) * 2, h2 = jump(k + n);
						c.fillStyle = K.ink; c.fillRect(xx, py - hh - h2, 5, hh); c.fillStyle = col; c.fillRect(xx + 1, py - hh + 1 - h2, 3, hh - 2);
						c.fillStyle = K.ink; c.fillRect(xx + 1, py - hh + 4 - h2, 3, 1); c.fillStyle = K.dark; c.fillRect(xx + 2, py - hh + 7 - h2, 1, 9);
						xx += 5;
					}
					xx += 5; if (th === 7) continue;
				}
				let im: Img | undefined;
				switch (th) {
					case 0: { const L = anim.lava; if (L) { morph(c, L, f.t / 14, xx + 16, py - hop); glow(c, xx + 16, py - 26 - hop, 22, K.orange, 0.22 + (f.chorus ? f.kick * 0.15 : 0)); } xx += 34; continue; }
					case 1: im = fr('globe', v.tape); if (im) { spr(c, im, xx + 16, py - hop); if (hop > 0 || f.chorus) particles(10, 71 + n, f.t, 2, (i, age, r1, r2) => { c.fillStyle = K.bone; c.fillRect(Math.round(xx + 9 + r1 * 14), Math.round(py - 26 + age * 12 + Math.sin(age * 9 + r2 * 9) * 2 - hop), 1, 1); }); } xx += 34; continue;
					case 2: im = fr('walkman', v.tape + n); break;
					case 3: im = fr('toy', v.tape + n); break;
					case 4: im = fr('plant', v.tape + n); break;
					case 5: {
						im = fr('tv', v.tape);
						if (im) { spr(c, im, xx + 24, py - hop); const sc = f.chorus ? [K.sky, K.pale, K.amber, K.purple][beat % 4] : K.sea; glow(c, xx + 22, py - 20 - hop, 16, sc, 0.25 + (f.chorus ? f.kick * 0.2 : 0)); }
						xx += 52; continue;
					}
					case 6: if (v.cat >= 0 && rI === rows - 1) { cat(g, xx + 30, py, 1); xx += 62; continue; } im = fr('walkman', v.tape + 2); break;
				}
				if (im) { spr(c, im, xx + im.width / 2, py - hop); xx += im.width + 3; }
			}
		}
		c.restore();
	}
	/** The four-track itself, from above: faders riding the song, needles kicking, the cassette's hubs turning. */
	function four(g: WG) {
		const { c, W, H, f } = g, F = img.four; if (!F) return deck(g);
		const s = H > W ? Math.max(2, H / 192) : Math.max(1, W / 320, H / 192);
		const spots: [number, number][] = H > W ? [[236, 60], [70, 140], [236, 115], [130, 80]] : [[160, 96]];
		const k = seg.n;
		const [px, py] = spots[k % spots.length];
		const cx = Math.round(clamp(px * s - W / 2, 0, 320 * s - W)), cy = Math.round(clamp(py * s - H / 2 + (f.chorus ? f.barKick * 2 : 0), 0, Math.max(0, 192 * s - H)));
		c.save(); c.translate(-cx, -cy); c.scale(s, s);
		c.drawImage(F, 0, 0);
		// the faders: each channel rides its own way, all of them pushed up for the chorus
		const beat = Math.floor(f.beat);
		[33.5, 70, 107, 144].forEach((fx, i) => {
			let lvl = 0.35 + f.energy * 0.3 + 0.12 * Math.sin(f.bar * 0.3 + i * 1.7) + hash(Math.floor(f.bar / 4), i) * 0.15;
			if (f.chorus) lvl = 0.75 + f.energy * 0.2 + ((beat + i) % 4 === 0 ? f.kick * 0.08 : 0) - (i === 3 && !f.finale ? 0.3 : 0);
			lvl += f.runup * 0.25; if (f.alt) lvl -= 0.15;
			const x0 = Math.round(fx - 6), y = Math.round(lerp(150, 120, clamp(lvl)));
			c.fillStyle = K.night; c.fillRect(x0 + 1, 119, 10, 53); c.fillStyle = K.ink; c.fillRect(x0 + 4, 121, 4, 49);
			c.fillStyle = K.ink; c.fillRect(x0, y - 1, 12, 23); c.fillStyle = K.cream; c.fillRect(x0 + 1, y, 10, 20); c.fillStyle = K.bone; c.fillRect(x0 + 1, y, 10, 8);
			c.fillStyle = K.dark; c.fillRect(x0 + 1, y + 9, 10, 1); c.fillStyle = K.pale; c.fillRect(x0 + 1, y + 18, 10, 2);
		});
		// the needles
		const lvl = clamp(f.energy * 0.65 + f.kick * (f.chorus ? 0.45 : 0.2) + f.runup * 0.2 + (f.chorus && f.kick > 0.75 ? 0.35 : 0));
		[[209, 46], [264, 46]].forEach(([nx, ny], i) => {
			c.fillStyle = K.bone; c.fillRect(nx - 22, ny - 21, 44, 20);
			for (let t2 = 0; t2 < 9; t2++) { const an = lerp(-0.85, 0.85, t2 / 8); c.fillStyle = t2 >= 7 ? K.red : K.dark; c.fillRect(Math.round(nx + Math.sin(an) * 15), Math.round(ny - Math.cos(an) * 15), 1, t2 % 2 ? 1 : 2); }
			const an = lerp(-0.9, 0.9, clamp(lvl * (i ? 0.95 : 1) + (hash(Math.floor(f.t * 12), i + 4) - 0.5) * 0.08));
			c.fillStyle = K.ink; for (let r2 = 3; r2 < 17; r2++) c.fillRect(Math.round(nx + Math.sin(an) * r2), Math.round(ny - Math.cos(an) * r2), 1, 1);
			c.fillStyle = K.dark; c.beginPath(); c.arc(nx, ny, 3, Math.PI, TAU); c.fill();
			if (lvl > 0.9) { c.fillStyle = K.red; c.fillRect(nx + 17, ny - 6, 2, 2); }
		});
		// the hubs turning
		const turn = f.beat * 0.25 * TAU;
		[[215.5, 91], [260, 91]].forEach(([hx, hy], i) => {
			c.fillStyle = K.ink; c.beginPath(); c.arc(hx, hy, 5.5, 0, TAU); c.fill();
			for (let q = 0; q < 6; q++) { const an = turn * (i ? 1 : lerp(0.6, 1.5, f.progress)) + (q * TAU) / 6; c.fillStyle = K.cream; c.fillRect(Math.round(hx + Math.cos(an) * 4 - 0.5), Math.round(hy + Math.sin(an) * 4 - 0.5), 2, 2); }
		});
		// the counter, the record button and the play key
		c.fillStyle = K.ink; c.fillRect(266, 132, 20, 10); text(c, String(Math.floor(v.counter0 + f.t * 1.3) % 1000).padStart(3, '0'), 276, 133, K.bone, 1, 0.5);
		if (v.mode !== 'play' && (f.chorus || Math.floor(g.time * 2) % 2 === 0)) glow(c, 190, 166, 16, K.red, 0.45 + (f.chorus ? f.kick * 0.3 : 0));
		c.fillStyle = K.ink; c.globalAlpha = 0.4; c.fillRect(200, 154, 16, 24); c.globalAlpha = 1;
		// the lamp's light over the machine
		glow(c, 40, -20, 160, v.lamp === 'red' ? K.red : v.lamp === 'tv' ? K.sky : K.amber, v.lamp === 'dim' ? 0.08 : 0.14 + (f.chorus ? f.barKick * 0.1 : 0));
		c.restore();
	}
	// ---- the places round the room and out in the night: whole pictures (tools/worlds/tape_prep.py), a slow camera
	// move across each, and what moves in them drawn on top in the picture's own pixels
	/** The picture through the camera: from one spot to another over the piece of the edit, pushing in or pulling back.
	 * Leaves the canvas in picture pixels (call c.restore() after drawing on it). */
	function view(g: WG, im: Img, spots: [number, number][], sway = 0) {
		const { c, W, H, f } = g, n = seg.n, L = spots.length;
		const p0 = spots[n % L], p1 = spots[(n + 1 + ((n >> 2) % Math.max(1, L - 1))) % L];
		const e = smooth(0, 1, segK) * (seg.ch ? 0.4 : 0.75);
		const mv = n % 3, zz = (mv === 0 ? 1 + segK * 0.14 : mv === 1 ? 1.14 - segK * 0.12 : 1.04) + (f.chorus ? f.barKick * 0.02 : 0);
		const s = Math.max(1, W / im.width, H / im.height) * zz;
		const px = lerp(p0[0], p1[0], e), py = lerp(p0[1], p1[1], e);
		const vw = W / s, vh = H / s;
		const cx = clamp(px - vw / 2 + Math.sin(f.t * 0.9) * sway, 0, im.width - vw), cy = clamp(py - vh / 2 + Math.sin(f.t * 1.3) * sway * 0.6 - (sway ? f.barKick * sway * 0.8 : 0), 0, im.height - vh);
		c.save(); c.imageSmoothingEnabled = false; c.scale(s, s); c.translate(-Math.round(cx * s) / s, -Math.round(cy * s) / s);
		c.drawImage(im, 0, 0);
		return s;
	}
	/** Headlights from the road crossing a room: a pale slanted band, every other bar on some bars. */
	function headlights(c: CanvasRenderingContext2D, f: WG['f'], w: number, h: number, a = 0.1) {
		const bar = Math.floor(f.bar / 2); if (hash(bar, 11 + v.seed % 7) > 0.45) return;
		const kk = (f.bar / 2) % 1, hx = lerp(w + 60, -160, kk);
		c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a * Math.sin(kk * Math.PI);
		c.fillStyle = K.pale; c.beginPath(); c.moveTo(hx, 0); c.lineTo(hx + 50, 0); c.lineTo(hx + 130, h); c.lineTo(hx + 70, h); c.closePath(); c.fill(); c.restore();
	}
	/** Dust turning in a beam of light. */
	function motes(c: CanvasRenderingContext2D, f: WG['f'], x0: number, y0: number, w: number, h: number, col: string, n = 14) {
		particles(n, 61, f.t, 7, (i, age, r1, r2, r3) => { const tw = Math.sin(age * Math.PI); c.fillStyle = col; c.globalAlpha = tw * (0.5 + (f.chorus ? f.kick * 0.4 : 0)); c.fillRect(Math.round(x0 + r1 * w + Math.sin(age * 3 + r3 * 7) * 6), Math.round(y0 + r2 * h - age * 12), 1, 1); });
		c.globalAlpha = 1;
	}
	/** Rain running down glass inside a rectangle: drops that sit, then slide; heavier in a chorus. */
	function glassRain(c: CanvasRenderingContext2D, f: WG['f'], x0: number, y0: number, w: number, h: number, n: number) {
		const heavy = v.weather === 'rain' || v.hour === 'storm' ? 1 : 0.45;
		particles(Math.round(n * heavy * (f.chorus ? 1.5 : 1)), 43, f.t, 4, (i, age, r1, r2) => {
			const px = x0 + r1 * w, py = y0 + r2 * h * 0.7 + (age > 0.6 ? (age - 0.6) * h * 1.6 : 0);
			if (py > y0 + h) return;
			c.fillStyle = K.pale; c.globalAlpha = 0.55; c.fillRect(Math.round(px), Math.round(py), 1, 2); c.fillStyle = K.ink; c.globalAlpha = 0.4; c.fillRect(Math.round(px), Math.round(py) + 2, 1, 1);
		});
		c.globalAlpha = 1;
	}
	const lampCol = () => (v.lamp === 'red' ? K.red : v.lamp === 'tv' ? K.sky : K.amber);
	/** The drawer of cassettes under the lamp: the light breathes, a glint runs along the spines on the beat. */
	function drawer(g: WG) {
		const { c, f } = g, D = img.drawer; if (!D) return desk(g);
		view(g, D, [[150, 110], [300, 150], [410, 210], [230, 80], [90, 200]]);
		const flare = f.chorus ? 0.1 + f.barKick * 0.25 : f.runup * 0.15;
		glow(c, 20, 20, 220, lampCol(), 0.12 + flare); glow(c, 60, 140, 70, K.cream, 0.05 + flare * 0.5);
		// a glint along one row of spines, a step on every beat
		const rows: [number, number, number, number][] = [[118, 40, 240, 68], [215, 92, 330, 128], [305, 118, 440, 232]], b = Math.floor(f.beat);
		const [x0, y0, x1, y1] = rows[Math.floor(f.beat / 8) % 3], q = (f.beat % 8) / 8;
		glow(c, lerp(x0, x1, q), lerp(y0, y1, q), 16 + f.kick * 10, K.bone, 0.15 + f.kick * (f.chorus ? 0.3 : 0.12));
		if (f.chorus) for (let k = 0; k < 3; k++) { const [a0, b0, a1, b1] = rows[k], qq = ((b + k * 3) % 8) / 8; glow(c, lerp(a0, a1, qq), lerp(b0, b1, qq), 10, K.amber, f.kick * 0.25); }
		motes(c, f, 0, 0, 260, 200, K.cream, 16);
		c.restore();
	}
	/** The cat asleep on the bed: breathing, the walkman's light keeping time beside it, the lamp and the moon. */
	function catBed(g: WG) {
		const { c, f } = g, C = img.cat; if (!C) return room(g, 1);
		view(g, C, [[258, 135], [200, 170], [330, 120], [400, 165], [300, 60]]);
		// breathing: the cat's body rises and falls (its patch of picture stretched a pixel or two)
		const br = Math.sin(f.t * 1.7) * 0.5 + 0.5, CX = 201, CY = 104, CW = 116, CH = 56;
		c.drawImage(C, CX, CY, CW, CH, CX, CY - Math.round(br * 2), CW, CH + Math.round(br * 2));
		if (f.drop > 0.9) catUp = f.t;
		const ear = f.t - catUp < 1.2 ? 1 : 0; // an ear twitch when the chorus lands
		if (ear) { c.fillStyle = K.ink; c.fillRect(240, 100, 3, 3); }
		// the walkman's light on the beat, the moon through the window, the lamp
		glow(c, 236, 194, 6 + f.kick * 8, K.red, 0.3 + f.kick * 0.5); c.fillStyle = f.kick > 0.4 ? K.bone : K.red; c.fillRect(235, 193, 2, 2);
		glow(c, 335, 20, 90, K.sky, 0.12 + (f.chorus ? f.barKick * 0.1 : 0));
		glow(c, 474, 150, 70 + (f.chorus ? f.barKick * 30 : 0), lampCol(), 0.2 + (f.chorus ? f.barKick * 0.2 : 0));
		headlights(c, f, C.width, C.height, 0.07);
		c.restore();
	}
	/** Headphones on the chair: the stereo's display dancing green with the song. */
	function chair(g: WG) {
		const { c, f } = g, C = img.chair; if (!C) return desk(g);
		view(g, C, [[215, 110], [300, 95], [170, 190], [420, 140], [320, 150]]);
		// the display: eight bars of the song's loudness, peaking on the kicks
		const dx = 304, dy = 87;
		c.fillStyle = K.ink; c.fillRect(dx, dy, 26, 9);
		for (let i = 0; i < 8; i++) {
			const h = clamp(0.25 + f.energy * 0.5 + (hash(Math.floor(f.t * 10), i) - 0.5) * 0.35 + (f.chorus && (i + Math.floor(f.beat)) % 3 === 0 ? f.kick * 0.4 : f.kick * 0.15)) * 7;
			c.fillStyle = h > 6 ? K.amber : K.sea; c.fillRect(dx + 1 + i * 3, dy + 8 - Math.round(h), 2, Math.round(h));
		}
		glow(c, dx + 13, dy + 4, 40 + f.kick * 12, K.sea, 0.16 + f.energy * 0.12 + (f.chorus ? f.kick * 0.1 : 0));
		glow(c, 330, 30, 130, lampCol(), 0.06 + (f.chorus ? f.barKick * 0.12 : 0));
		motes(c, f, 200, 40, 220, 160, K.pale, 12);
		headlights(c, f, C.width, C.height, 0.08);
		c.restore();
	}
	/** The kettle in the dark kitchen: it comes to the boil over the song, steam on the beats, the switch's little light. */
	function kitchen(g: WG) {
		const { c, f } = g, Kt = img.kitchen; if (!Kt) return room(g, 1);
		view(g, Kt, [[300, 95], [372, 150], [210, 140], [120, 150], [330, 200]]);
		// the moon in the window, a cloud going over it every so often
		const cloud = 0.5 + 0.5 * Math.sin(f.t * 0.3 + v.seed);
		glow(c, 300, 70, 60, K.sky, 0.16 + cloud * 0.12);
		const boil = clamp(0.25 + f.progress * 0.6 + (f.chorus ? 0.35 : 0) + f.runup * 0.3);
		particles(Math.round(6 + boil * 22), 71, f.t, 2.4, (i, age, r1, r2) => {
			const sx = 382 + age * 18 + Math.sin(age * 6 + r1 * 9) * 4 * age, sy = 128 - age * 70 * (0.6 + r2 * 0.6);
			c.fillStyle = r2 < 0.5 ? K.pale : K.cream; c.globalAlpha = (1 - age) * 0.5 * boil; c.fillRect(Math.round(sx), Math.round(sy), 1 + (age > 0.5 ? 1 : 0), 2);
		});
		c.globalAlpha = 1;
		// the switch's light, brighter on the beat
		glow(c, 361, 165, 8 + f.kick * 8, K.orange, 0.35 + f.kick * 0.35); c.fillStyle = K.amber; c.fillRect(360, 164, 2, 2);
		// a puff on the chorus kicks
		if (f.chorus && f.kick > 0.6) glow(c, 386, 118, 14, K.bone, f.kick * 0.2);
		glow(c, 120, 90, 80, K.blue, 0.06);
		c.restore();
	}
	/** The street from the window: the lamp, the rain, a car going by on the bars, the lit window across the road. */
	function street(g: WG) {
		const { c, f } = g, S = img.street; if (!S) return windowView(g);
		view(g, S, [[260, 110], [380, 95], [180, 170], [330, 215], [440, 150]]);
		const flick = f.hit > 0.9 && hash(Math.floor(f.t * 9), 2) < 0.3 ? 0.35 : 1;
		glow(c, 262, 70, 30 + (f.chorus ? f.kick * 10 : 0), K.orange, 0.3 * flick); beam(c, 262, 72, 0, 70, 60, K.orange, 0.1 * flick);
		// the window across the road: on, off, a TV's flicker in it
		const on = hash(Math.floor(f.bar / 4), v.seed % 13) < 0.7 || f.chorus;
		if (on) glow(c, 375, 83, 14, f.chorus && Math.floor(f.beat) % 2 ? K.sky : K.amber, 0.25 + (f.chorus ? f.kick * 0.2 : 0)); else { c.fillStyle = K.dark; c.fillRect(363, 74, 25, 19); }
		// a car along the road on some bars: headlights first, the light running over the wet road
		const cb = Math.floor(f.bar / 2), kk = (f.bar / 2) % 1;
		if (hash(cb, 5) < (f.chorus ? 0.8 : 0.5)) {
			const dir = hash(cb, 6) < 0.5, k2 = dir ? kk : 1 - kk, x = lerp(40, 540, k2), y = lerp(140, 245, k2);
			c.fillStyle = K.ink; c.fillRect(Math.round(x - 14), Math.round(y - 6), 28, 8); c.fillStyle = K.dark; c.fillRect(Math.round(x - 9), Math.round(y - 10), 16, 5);
			const hx = dir ? x + 14 : x - 14;
			glow(c, hx, y - 2, 18, K.cream, 0.45); beam(c, hx, y - 2, dir ? -1.9 : 1.9, 60, 30, K.cream, 0.12);
			glow(c, dir ? x - 14 : x + 14, y - 2, 6, K.red, 0.5);
			glow(c, hx + (dir ? 30 : -30), y + 14, 26, K.cream, 0.12);
		}
		weather(g, 0, 0, S.width, S.height, 1);
		glassRain(c, f, 0, 0, S.width, S.height, 30);
		c.restore();
	}
	/** The car radio at night: its display riding the song, the tape turning, wipers on the bars, streetlights going by. */
	function carRadio(g: WG) {
		const { c, f } = g, R = img.carradio; if (!R) return deck(g);
		view(g, R, [[360, 150], [210, 140], [380, 210], [300, 70], [440, 120]], 1.5);
		// the windscreen: rain gathering, wiped every two bars (every bar in a chorus)
		const per = f.chorus ? 1 : 2, wk = (f.bar / per) % 1, sweep = wk < 0.35 ? Math.sin((wk / 0.35) * Math.PI) : 0;
		glassRain(c, f, 0, 0, 512, 92, Math.round(20 + (1 - wk) * 30));
		const ang = lerp(-2.9, -0.25, sweep);
		c.strokeStyle = K.ink; c.lineWidth = 4; c.beginPath(); c.moveTo(250, 112); c.lineTo(250 + Math.cos(ang) * 230, 112 + Math.sin(ang) * 230); c.stroke(); c.lineWidth = 1;
		// streetlights passing over the dash, one a beat
		const q = f.beat % 1; glow(c, lerp(560, -60, q), 70, 50, K.orange, 0.18 + (f.chorus ? f.kick * 0.15 : 0));
		glow(c, 425, 16, 26, K.orange, 0.3);
		// the display: a level for each band, the tape's counter
		const dx = 312, dy = 125;
		c.fillStyle = K.pale; c.fillRect(dx, dy, 98, 28);
		for (let i = 0; i < 14; i++) {
			const h = clamp(0.2 + f.energy * 0.55 + (hash(Math.floor(f.t * 9), i + 3) - 0.5) * 0.4 + (i < 4 ? f.kick * 0.4 : f.kick * 0.1)) * 14;
			c.fillStyle = K.dark; for (let y = 0; y < Math.round(h); y += 2) c.fillRect(dx + 4 + i * 5, dy + 24 - y, 3, 1);
		}
		const n = Math.floor(v.counter0 + f.t * 1.3) % 1000;
		text(c, String(n).padStart(3, '0'), dx + 90, dy + 2, K.dark, 1, 1);
		glow(c, dx + 49, dy + 14, 60, K.sea, 0.12 + f.energy * 0.08);
		// the cassette's hubs turning
		const turn = f.beat * 0.25 * TAU; hubDraw(c, 340, 220, 3.5, turn); hubDraw(c, 380, 220, 3.5, turn * 1.1);
		c.restore();
	}
	/** The night bus: lights going past the windows, faster with the song; the tubes flickering; the stop light on the drop. */
	function bus(g: WG) {
		const { c, f } = g, B = img.bus; if (!B) return street(g);
		view(g, B, [[250, 120], [400, 120], [130, 180], [330, 200], [460, 100]], 2);
		const wins: [number, number, number, number][] = [[228, 52, 122, 110], [360, 44, 70, 150], [446, 40, 66, 190], [60, 90, 70, 60]];
		const sp = 60 + f.energy * 80 + (f.chorus ? 60 : 0), cols = [K.orange, K.red, K.amber, K.sky, K.cream, v.wash[0]];
		for (const [x0, y0, w, h] of wins) {
			c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip();
			particles(10, 29 + x0, f.t * sp / 100, 1, (i, age, r1, r2, r3) => {
				const px = x0 + w + 20 - age * (w + 40), py = y0 + h * (0.2 + r2 * 0.6);
				glow(c, px, py, 8 + r3 * 14, cols[i % cols.length], 0.35 + (f.chorus && i % 2 === Math.floor(f.beat) % 2 ? f.kick * 0.3 : 0));
			});
			c.restore();
			glassRain(c, f, x0, y0, w, h, 10);
		}
		// the strip lights: steady, a stutter when the song hits hard
		const stut = f.hit > 0.85 && hash(Math.floor(f.t * 14), 3) < 0.4 ? 0.3 : 1;
		glow(c, 92, 40, 40, K.pale, 0.15 * stut); glow(c, 200, 20, 50, K.pale, 0.12 * stut);
		if (stut < 1) { c.fillStyle = K.ink; c.globalAlpha = 0.25; c.fillRect(0, 0, B.width, B.height); c.globalAlpha = 1; }
		// the stop light, on for a chorus's first bar
		if (f.chorus && f.dropAge < f.spb * 4) glow(c, 433, 145, 14, K.red, 0.5 + f.kick * 0.3);
		c.restore();
	}
	/** The laundrette: the drums turning a bar a turn, the washing in them; the tubes; the vending machine; rain outside. */
	function laundrette(g: WG) {
		const { c, f } = g, Ld = img.laundrette; if (!Ld) return room(g, 1);
		view(g, Ld, [[200, 150], [100, 120], [300, 140], [420, 150], [150, 220]]);
		const drums: [number, number, number][] = [[46, 95, 26], [106, 106, 19], [152, 113, 14], [184, 124, 10], [32, 238, 26], [110, 224, 22], [155, 198, 15], [186, 190, 10]];
		drums.forEach(([dx, dy, r], i) => {
			const spin = (f.beat / 4) * TAU * (i % 2 ? 1 : -1) * (f.chorus ? 2 : 1) + i;
			c.save(); c.beginPath(); c.arc(dx, dy, r * 0.78, 0, TAU); c.clip();
			c.fillStyle = K.night; c.globalAlpha = 0.5; c.fillRect(dx - r, dy - r, r * 2, r * 2); c.globalAlpha = 1;
			for (let k = 0; k < 5; k++) {
				const an = spin + (k * TAU) / 5 + Math.sin(f.t * 2 + k) * 0.3, rr = r * (0.35 + 0.25 * hash(k, i));
				c.fillStyle = v.wash[(k + i) % v.wash.length]; c.beginPath(); c.arc(dx + Math.cos(an) * rr, dy + Math.sin(an) * rr + r * 0.2, r * 0.26, 0, TAU); c.fill();
			}
			c.fillStyle = K.sky; c.globalAlpha = 0.25; c.fillRect(dx - r, Math.round(dy + r * 0.25 + Math.sin(spin * 2) * 2), r * 2, r); c.globalAlpha = 1;
			c.restore();
			c.fillStyle = K.pale; c.globalAlpha = 0.6; c.fillRect(Math.round(dx - r * 0.45), Math.round(dy - r * 0.55), Math.max(1, Math.round(r * 0.3)), 1); c.globalAlpha = 1;
		});
		// the tubes (one of them failing on the hits), the vending machine's glow, the rain on the big window
		const fail = f.hit > 0.8 && hash(Math.floor(f.t * 12), 7) < 0.5;
		glow(c, 175, 25, 40, K.pale, 0.14); glow(c, 345, 25, 40, K.pale, fail ? 0.02 : 0.14); glow(c, 210, 70, 24, K.pale, 0.1); glow(c, 310, 72, 24, K.pale, 0.1);
		glow(c, 287, 160, 50 + (f.chorus ? f.kick * 16 : 0), K.sky, 0.18 + (f.chorus ? f.kick * 0.12 : 0));
		// the lights on the machines' panels, chasing on the beat
		for (let k = 0; k < 6; k++) { const on = (k + Math.floor(f.beat)) % 3 === 0; c.fillStyle = on ? K.orange : K.dark; c.fillRect(28 + k * 22, 172 - k * 3, 2, 2); if (on) glow(c, 29 + k * 22, 173 - k * 3, 5, K.orange, 0.4); }
		glassRain(c, f, 335, 75, 177, 120, 30);
		c.restore();
	}

	// ---- the tape itself: tracking band, head-switching noise, grain, the deck's words
	function vhs(g: WG, shot: Shot) {
		const { c, W, H, f, post } = g;
		const roll = ((g.time * 9 * v.tracking) % (H + 40)) - 20, bandY = Math.round(H - roll), bh = 5;
		const self = c.canvas;
		if (bandY > -bh && bandY < H) {
			for (let y = Math.max(0, bandY); y < Math.min(H, bandY + bh); y++) { const off = Math.round((hash(y, Math.floor(g.time * 30)) - 0.5) * 4 * v.tracking); c.drawImage(self, 0, y, W, 1, off, y, W, 1); }
			c.fillStyle = K.pale; c.globalAlpha = 0.12 * v.tracking; c.fillRect(0, bandY, W, 1); c.globalAlpha = 1;
		}
		// the bottom rows where the heads switch
		for (let y = H - 3; y < H; y++) c.drawImage(self, 0, y, W, 1, Math.round(3 + hash(y, Math.floor(g.time * 20)) * 4), y, W, 1);
		c.fillStyle = K.ink; c.globalAlpha = 0.5; c.fillRect(0, H - 2, W, 2); c.globalAlpha = 1;
		// grain
		particles(26, 81, g.time * 6, 1, (i, age, r1, r2, r3) => { c.fillStyle = r3 < 0.5 ? K.pale : K.dark; c.globalAlpha = 0.35; c.fillRect(Math.round(r1 * W), Math.round(r2 * H), 1 + Math.round(r3 * 2), 1); });
		c.globalAlpha = 1;
		// the overlay: what the deck says, when the picture first comes up and when the section turns
		const since = f.t - shotAt, show = f.t < 4 || (seg.first && since < 2.5);
		const mode = v.mode === 'play' ? 'PLAY' : 'REC';
		const stopping = f.t > f.d - 3;
		if (v.osd !== 'none' && !stopping) {
			if (show || v.osd === 'counter') {
				if (mode === 'REC' && (Math.floor(g.time * 1.5) % 2 === 0 || !show)) { c.fillStyle = K.red; c.beginPath(); c.arc(9, 9, 2.5, 0, TAU); c.fill(); }
				if (show) text(c, mode === 'REC' ? 'REC' : 'PLAY >', mode === 'REC' ? 14 : 6, 6, K.bone);
			}
			if (v.osd === 'counter') { const n = Math.floor(v.counter0 + f.t * 1.3) % 10000; text(c, String(n).padStart(4, '0'), W - 6, H - 13, K.bone, 1, 1); }
			// a tape counter where a date would be: a date would read as when the demo was made
			if (v.osd === 'clock') text(c, `0:${String(Math.floor(f.t / 60)).padStart(2, '0')}:${String(Math.floor(f.t) % 60).padStart(2, '0')}`, 6, H - 13, K.bone);
			if (v.osd === 'play' && show) text(c, 'SP', W - 6, 6, K.bone, 1, 1);
		}
		if (stopping) text(c, 'STOP', 6, 6, K.bone);
		// a cut warbles the tape for a moment
		if (since < 0.3 && f.t > 1) post.wobble = [2 * (1 - since / 0.3), 2, 6];
		void shot;
	}

	return {
		pal: tone,
		draw(g: WG) {
			const { c, W, H, f, post } = g;
			seg = segAt(f.t); segK = clamp((f.t - seg.t0) / Math.max(0.5, seg.t1 - seg.t0));
			const shot = seg.shot;
			if (shot !== lastShot) { if (lastShot) shotAt = f.t; if (shot === 'reels') homeN++; lastShot = shot; }
			post.shot = shot;
			c.fillStyle = K.ink; c.fillRect(0, 0, W, H);
			switch (shot) {
				case 'room': room(g, 1); break;
				case 'window': windowView(g); break;
				case 'desk': desk(g); break;
				case 'deck': deck(g); break;
				case 'reels': reels(g); break;
				case 'four': four(g); break;
				case 'shelf': shelf(g); break;
				case 'drawer': drawer(g); break;
				case 'cat': catBed(g); break;
				case 'chair': chair(g); break;
				case 'kitchen': kitchen(g); break;
				case 'street': street(g); break;
				case 'carradio': carRadio(g); break;
				case 'bus': bus(g); break;
				case 'laundrette': laundrette(g); break;
			}
			// the run-up: the picture leans in and the light comes up
			if (f.runup > 0 && !f.chorus) { post.zoom = Math.max(post.zoom, 1 + f.runup * 0.05); glow(c, W / 2, H / 2, Math.max(W, H) * 0.6, K.amber, f.runup * 0.1); }
			// the drop: a warm flash; the last chorus a brighter one; every bar of the finale a small one
			if (f.drop > 0) post.flash = [f.finale ? K.bone : K.cream, f.drop * f.drop * f.drop * (f.finale ? 0.45 : 0.3)];
			if (f.finale && f.drop <= 0) post.flash = [K.amber, f.barKick * 0.12];
			if (f.chorus) post.zoom = Math.max(post.zoom, 1 + f.barKick * 0.012);
			vhs(g, shot);
			// a cut: the tape skips (a burst of tracking noise and the picture slipping) rather than going dark
			const cutAge = f.t - shotAt;
			if (cutAge < 0.22 && f.t > 1) {
				const k = 1 - cutAge / 0.22, cv = c.canvas;
				for (let y = 0; y < H; y += 3) if (hash(y, Math.floor(g.time * 40)) < 0.35 * k) c.drawImage(cv, 0, y, W, 2, Math.round((hash(y, 9) - 0.5) * 16 * k), y, W, 2);
				c.fillStyle = K.pale; c.globalAlpha = 0.5 * k; for (let i = 0; i < 12; i++) c.fillRect(Math.round(hash(i, Math.floor(g.time * 30)) * W), Math.round(hash(i + 9, Math.floor(g.time * 30)) * H), 4 + Math.round(hash(i, 3) * 20), 1); c.globalAlpha = 1;
			}
			post.fade = Math.max(post.fade, f.t < 1.2 ? 1 - f.t / 1.2 : 0, smooth(f.d - 3, f.d, f.t));
			post.crt = 0.7; post.dither = 0.12;
		},
	};
}

const world: WorldDef = {
	id: 'tape', pal: PAL, short: 180,
	img: { room: 'room.png', swing: 'swing.png', window: 'window.png', desk: 'desk.png', dswing: 'dswing.png', deck: 'deck.png', four: 'fourtrack.png',
		drawer: 'drawer.png', cat: 'cat.png', chair: 'chair.png', kitchen: 'kitchen.png', street: 'street.png', carradio: 'carradio.png', bus: 'bus.png', laundrette: 'laundrette.png' },
	anim: {
		cassettes: ['cassettes.png', 9], cat_sleep: ['cat_sleep.png', 3], cat_sit: ['cat_sit.png', 3], lava: ['lava.png', 8], globe: ['globe.png', 3],
		walkman: ['walkman.png', 4], toy: ['toy.png', 3], plant: ['plant.png', 3], tv: ['tv.png', 3], moth: ['moth.png', 2],
	},
	create,
};
export default world;
