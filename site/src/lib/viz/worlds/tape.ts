// DEMOS: the bedroom four-track. Late at night in a small bedroom where the demos get made: the boombox's reels turn
// at the song's tempo, its needles kick, the desk lamp glows, fairy lights hang round the window and the night goes on
// outside it while the clock on the sill counts the hour away. Lo-fi on purpose: worn tape, a tracking band that
// rolls, the deck's counter in the corner, like a home recording played back on an old VCR.
//
// Shots, chosen by the song's sections: the room (slow pans over the wall, the bed, the window), the view out of the
// window, the desk under the lamp, the boombox close up, the cassette's reels very close, and the shelf of
// knick-knacks. Choruses bring the room alive: the needles peg, the lamp flares, things on the desk and shelf hop on
// the kicks, posters swing, the fairy lights chase, and the drop zooms into the turning reels.
//
// Demos come from every era of the band, so each song is coloured by its era (meta.g picks the record's palette),
// then given its own version (see `version`): the hour, the weather, the lamp, the cassette in the deck, the cat,
// the shots, how the lights chase, the deck's overlay.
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
const DESK_SPOTS: [number, number][] = [[150, 150], [330, 180], [520, 200], [400, 300], [230, 260], [600, 120]];
// the boombox: VU faces, tape windows and their spindles, speakers, keys
const DECK = { vu: [[102, 45, 22, 10], [131, 45, 22, 10]], win: [[72, 63, 55, 34], [130, 63, 55, 34]], hubs: [[86, 79], [110, 79], [145, 79], [170, 79]], spk: [[37, 87, 26], [219, 87, 26], [37, 46, 9], [219, 46, 9]], band: [60, 34, 134, 7], keys: [72, 131] };
const CASS_HUBS: [number, number][] = [[32, 31], [66, 31]];

type Shot = 'room' | 'window' | 'desk' | 'deck' | 'reels' | 'shelf' | 'four';

function version(n: number, era: string, sessions: boolean) {
	const r = rng(n * 7919 + 29), pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
	const hour = pick(['dusk', 'late', 'late', 'small', 'small', 'dawn', 'storm'] as const);
	const weather = hour === 'storm' ? 'rain' : pick(hour === 'dusk' || hour === 'late' ? (['clear', 'clear', 'rain', 'snow', 'fog', 'fireflies'] as const) : (['clear', 'clear', 'rain', 'snow', 'fog'] as const));
	const shuffle = <T,>(xs: T[]) => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
	return {
		era, hour, weather,
		grade: sessions ? pick(['faded', 'faded', 'warm', 'plain']) : pick(['plain', 'plain', 'warm', 'cool', 'faded']),
		lamp: pick(['amber', 'amber', 'amber', 'red', 'dim', 'tv'] as const),
		fairy: pick(['chase', 'blink', 'breathe', 'rainbow'] as const),
		tape: Math.floor(r() * 9),
		mode: pick(['play', 'rec', 'rec', 'dub'] as const),
		cat: r() < 0.25 ? -1 : Math.floor(r() * 3),
		osd: pick(['counter', 'counter', 'date', 'play', 'none'] as const),
		verses: shuffle(['room', 'desk', 'deck', 'four', 'room'] as Shot[]),
		chorus: pick([['four', 'deck', 'room'], ['deck', 'four', 'desk'], ['room', 'four', 'shelf'], ['four', 'shelf', 'deck', 'room'], ['shelf', 'room', 'four']] as Shot[][]),
		intro: pick(['window', 'room', 'desk', 'window', 'four'] as Shot[]),
		bridge: pick(['window', 'shelf', 'window', 'room'] as Shot[]),
		counter0: Math.floor(r() * 700),
		clockSpan: 35 + Math.floor(r() * 60),
		tracking: 0.4 + r() * 0.6,
		props: shuffle([0, 1, 2, 3, 4, 5, 6]),
		date: [Math.floor(r() * 12), 1 + Math.floor(r() * 28)],
		spots: shuffle(Object.keys(ROOM_SPOTS)),
		tour: shuffle(['room', 'desk', 'deck', 'four', 'shelf', 'window'] as Shot[]),
	};
}
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function create(x: Ctx) {
	const { img, anim, a, meta } = x, g0 = meta?.g ?? null;
	const era = g0 ? (eraOf(g0) ?? 'tape') : 'tape', sessions = !!g0 && /sessions/i.test(g0);
	const v = version(x.variant, era, sessions);
	const tone = grade(TONES[era] ?? PAL, v.grade);
	const isCh = (k: string) => k === 'chorus' || k === 'peak';
	const chs = a.s.filter((s) => isCh(s[2]));
	// which shot each section starts on
	let verseN = 0;
	const base: Shot[] = a.s.map(([s0, s1, kind], i) => {
		if (isCh(kind)) return v.chorus[0];
		if (kind === 'intro' || (i === 0 && s1 - s0 < 30)) return v.intro;
		if (kind === 'outro' || (i === a.s.length - 1 && !isCh(kind))) return v.intro === 'window' ? 'room' : 'window';
		if (kind === 'bridge') return v.bridge;
		return v.verses[verseN++ % v.verses.length];
	});
	const hourStart = { dusk: 20 * 60 + 40, late: 23 * 60 + 10, small: 2 * 60 + 15, dawn: 4 * 60 + 35, storm: 30 }[v.hour];
	let lastShot = '', shotAt = -9, lastSec = -1, secAt = -9, catUp = -9;
	const flashBars = new Set<number>();

	/** The shot at this moment: verses hold theirs and look elsewhere every 8 bars; choruses cut on every second bar. */
	function shotOf(f: WG['f']): Shot {
		const b = base[f.secI] ?? 'room', barIn = Math.floor(f.secT / (f.spb * 4));
		if (f.chorus) {
			if (f.dropAge < f.spb * 8) return 'reels';
			const k = Math.floor((barIn - 2) / 2);
			return v.chorus[((k % v.chorus.length) + f.chorusN) % v.chorus.length];
		}
		// long verses look round the room: every 8 bars the next thing along
		const step = f.kind === 'outro' ? 0 : Math.floor(barIn / 8) % 3;
		if (step === 0) return b;
		const i = v.tour.indexOf(b);
		return v.tour[(Math.max(0, i) + step + (f.secI % 2)) % v.tour.length];
	}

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
		const spots = v.spots, k = f.chorus ? Math.floor(f.bar / 2) : f.secI + Math.floor(f.secT / (f.spb * 16));
		const from = ROOM_SPOTS[spots[k % spots.length]], to = ROOM_SPOTS[spots[(k + 1) % spots.length]];
		const along = f.chorus ? 0.2 : smooth(0, 1, (f.secT % (f.spb * 16)) / (f.spb * 16)) * 0.6;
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
		const cx = Math.round(maxX * (0.5 + 0.5 * Math.sin(f.t * 0.05 + f.secI))), cy = Math.round(clamp((150 + 30 * Math.sin(f.t * 0.04)) * s - (f.kind === 'outro' ? smooth(0, 20, f.secT) * 40 : 0), 0, maxY));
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
		const k = f.chorus ? Math.floor(f.bar) : Math.floor(f.secT / (f.spb * 8)) + f.secI;
		const p0 = DESK_SPOTS[k % DESK_SPOTS.length], p1 = DESK_SPOTS[(k + 1) % DESK_SPOTS.length];
		const along = f.chorus ? 0.1 : smooth(0, 1, (f.secT % (f.spb * 8)) / (f.spb * 8)) * 0.5;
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
		c.drawImage(C[v.tape], 0, 0);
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
		const k = f.chorus ? Math.floor(f.bar / 2) : Math.floor(f.secT / (f.spb * 8));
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
		const since = f.t - secAt, show = f.t < 4 || since < 2.5;
		const mode = v.mode === 'play' ? 'PLAY' : 'REC';
		const stopping = f.t > f.d - 3;
		if (v.osd !== 'none' && !stopping) {
			if (show || v.osd === 'counter') {
				if (mode === 'REC' && (Math.floor(g.time * 1.5) % 2 === 0 || !show)) { c.fillStyle = K.red; c.beginPath(); c.arc(9, 9, 2.5, 0, TAU); c.fill(); }
				if (show) text(c, mode === 'REC' ? 'REC' : 'PLAY >', mode === 'REC' ? 14 : 6, 6, K.bone);
			}
			if (v.osd === 'counter') { const n = Math.floor(v.counter0 + f.t * 1.3) % 10000; text(c, String(n).padStart(4, '0'), W - 6, H - 13, K.bone, 1, 1); }
			// a tape counter where a date would be: a date would read as when the demo was made
			if (v.osd === 'date') text(c, `0:${String(Math.floor(f.t / 60)).padStart(2, '0')}:${String(Math.floor(f.t) % 60).padStart(2, '0')}`, 6, H - 13, K.bone);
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
			if (f.secI !== lastSec) { lastSec = f.secI; secAt = f.t; }
			const shot = shotOf(f);
			if (shot !== lastShot) { if (lastShot) shotAt = f.t; lastShot = shot; }
			c.fillStyle = K.ink; c.fillRect(0, 0, W, H);
			if (shot === 'room') room(g, 1);
			else if (shot === 'window') windowView(g);
			else if (shot === 'desk') desk(g);
			else if (shot === 'deck') deck(g);
			else if (shot === 'reels') reels(g);
			else if (shot === 'four') four(g);
			else shelf(g);
			// the run-up: the picture leans in and the light comes up
			if (f.runup > 0 && !f.chorus) { post.zoom = Math.max(post.zoom, 1 + f.runup * 0.05); glow(c, W / 2, H / 2, Math.max(W, H) * 0.6, K.amber, f.runup * 0.1); }
			// the drop: a warm flash; the last chorus a brighter one; every bar of the finale a small one
			if (f.drop > 0) post.flash = [f.finale ? K.bone : K.cream, f.drop * f.drop * f.drop * (f.finale ? 0.45 : 0.3)];
			else if (f.finale && f.barKick > 0.6 && !flashBars.has(Math.floor(f.bar))) { flashBars.add(Math.floor(f.bar)); }
			if (f.finale && f.drop <= 0) post.flash = [K.amber, f.barKick * 0.12];
			if (f.chorus) post.zoom = Math.max(post.zoom, 1 + f.barKick * 0.012);
			vhs(g, shot);
			if (f.t - shotAt < 0.05 && f.t > 0.5) post.fade = 0.8;
			post.fade = Math.max(post.fade, f.t < 1.2 ? 1 - f.t / 1.2 : 0, smooth(f.d - 3, f.d, f.t));
			post.crt = 0.7; post.dither = 0.12;
		},
	};
}

const world: WorldDef = {
	id: 'tape', pal: PAL, short: 180,
	img: { room: 'room.png', swing: 'swing.png', window: 'window.png', desk: 'desk.png', dswing: 'dswing.png', deck: 'deck.png', four: 'fourtrack.png' },
	anim: {
		cassettes: ['cassettes.png', 9], cat_sleep: ['cat_sleep.png', 3], cat_sit: ['cat_sit.png', 3], lava: ['lava.png', 8], globe: ['globe.png', 3],
		walkman: ['walkman.png', 4], toy: ['toy.png', 3], plant: ['plant.png', 3], tv: ['tv.png', 3], moth: ['moth.png', 2],
	},
	create,
};
export default world;
