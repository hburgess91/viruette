// WARP: a 90s punk-zine video for TEMPER TEMPER and DEADTOOTH, cut on a photocopier. A string of places that have to
// do with teeth, temper and decay (a dentist's chair under its lamp, a corridor of tubes, a copy shop, a cracked
// bathroom mirror, a skate park at night, a vending machine of teeth, a smashed kitchen, a boiling kettle, a pavement
// of chewing gum, a funhouse mouth, a bowling alley, a payphone, a waiting room, a denture lab, lockers, an underpass,
// a wall of televisions, an x-ray, a molar on a thread, a zine page) cut together on the bar lines. Nobody dances:
// the music is in the lights (lamps, tubes, bulbs, screens on the beats), the camera (pushes, drifts, punches and
// shakes), toner flashes on the kicks, and things breaking when a chorus lands. The song's own name, in ransom-note
// letters, is only the punctuation: it lands with the first chorus and closes the song.
//
// Every song gets its own version (see `version`): the ink and paper (xerox grey, blueprint, acid, riso pink, bruise,
// newsprint, heat, vhs), the order of the places (DEADTOOTH leans on the dentistry and the decay, TEMPER TEMPER on the
// smashed kitchens and the rage), how fast the chorus cuts, the camera's habits, the rain, the toner flash, the
// letterforms and how they break. The demos and early takes are shot as home movies: a camcorder, PLAY in the corner,
// a tape counter, tracking noise, a hand holding it.
import type { WorldDef, WG, Ctx } from '../world.ts';
import { clamp, glow, hash, lerp, smooth, spr, TAU, particles, rng, flat, beam, type Img } from '../kit.ts';
import { text, glyph } from '../font.ts';

const PAL = ['#050505', '#161616', '#2b2b2b', '#444444', '#5f5f5f', '#7c7c7c', '#9c9c9c', '#bdbdbd', '#dedede', '#f4f4f2', '#c43b2e', '#e8e2c8'];
const K = { ink: PAL[0], coal: PAL[1], char: PAL[2], dk: PAL[3], mid: PAL[4], grey: PAL[5], lt: PAL[6], pale: PAL[7], paper: PAL[8], white: PAL[9], red: PAL[10], cream: PAL[11] };
// the song's ink: the same copies run on other paper (ten-step ramp dark to light, then the accent and the cream)
const TONES: Record<string, string[] | null> = {
	xerox: null,
	blueprint: ['#03081a', '#071431', '#0c2150', '#13316f', '#1d4690', '#3462ad', '#5a86c6', '#8daedb', '#c4d6ee', '#eef4fb', '#f0a020', '#f4ecd8'],
	acid: ['#040703', '#0b1408', '#16240f', '#233617', '#344d20', '#4a682b', '#6a8c3a', '#97b552', '#c9e07a', '#effabd', '#e8327a', '#f2f0d0'],
	riso: ['#120a10', '#261521', '#3d2135', '#57304b', '#764263', '#97587e', '#bb779c', '#db9fbd', '#f2cbdc', '#fdf0f5', '#2f5fd0', '#f7ead8'],
	bruise: ['#07050c', '#141022', '#221a38', '#32264f', '#46356a', '#5f4a88', '#7d68a6', '#a491c4', '#cfc3e2', '#f3effa', '#d6c228', '#ede6d8'],
	news: ['#0d0b08', '#1d1a14', '#2e2a21', '#433d30', '#5b5342', '#776d58', '#978c74', '#b8ad94', '#d8cfb8', '#f2ecdc', '#b0302a', '#efe4c4'],
	heat: ['#0c0302', '#220806', '#3c0d09', '#5a130c', '#7c1d0f', '#a02c14', '#c4471c', '#e0702c', '#f2a64a', '#fde3a0', '#2a2a2a', '#fff4d8'],
	vhs: ['#0a0908', '#1a1815', '#2c2824', '#423c35', '#5b534a', '#786e62', '#998d7e', '#bcb09f', '#ddd3c2', '#f5efe4', '#d0483a', '#f0e2c0'],
};
// the television wall (tvs.png): the screens, found by tools/worlds/warp_prep.py
const SCREENS: [number, number, number, number][] = [[299, 51, 344, 87], [56, 105, 122, 159], [169, 83, 251, 149], [297, 114, 355, 163], [395, 116, 416, 159], [58, 188, 109, 232], [210, 186, 251, 218], [421, 190, 459, 223], [132, 202, 175, 239], [342, 205, 386, 240], [48, 260, 101, 311], [133, 268, 173, 311], [209, 244, 287, 308], [334, 265, 389, 312], [428, 259, 477, 303], [51, 343, 135, 409], [193, 344, 288, 421], [348, 345, 443, 422]];
const JAW = { w: 234, bite: 77 };

// --- the places: 512x288 pictures (sc_<name>.png), each with what lights up on the beat --------------------------------
// focus: the point the camera keeps in view (a phone held upright sees about a quarter of the width);
// hit: where it breaks when a chorus lands; lights: [x, y, radius] lamps and glows that pulse on the beats
interface Place { focus: [number, number]; hit: [number, number]; lights: [number, number, number][]; out?: boolean; calm?: boolean }
const PLACES: Record<string, Place> = {
	dentist: { focus: [250, 150], hit: [232, 170], lights: [[269, 67, 46], [115, 93, 34], [205, 138, 12], [271, 191, 10]] },
	corridor: { focus: [256, 140], hit: [256, 150], lights: [[255, 25, 30], [255, 79, 20], [255, 103, 13], [254, 115, 7], [177, 38, 12], [338, 25, 12]], calm: true },
	copyshop: { focus: [262, 140], hit: [262, 120], lights: [[266, 19, 36], [262, 118, 40], [251, 174, 16]] },
	mirror: { focus: [256, 130], hit: [255, 112], lights: [[255, 54, 40], [284, 197, 14], [204, 196, 12]] },
	skatepark: { focus: [256, 175], hit: [256, 196], lights: [[48, 20, 30], [473, 18, 30], [167, 128, 5], [381, 127, 5], [442, 25, 4]], out: true },
	vending: { focus: [248, 140], hit: [246, 120], lights: [[243, 116, 56], [323, 111, 6], [257, 274, 30]] },
	kitchen: { focus: [292, 160], hit: [290, 150], lights: [[357, 198, 40], [258, 37, 30], [165, 245, 14]] },
	funhouse: { focus: [256, 150], hit: [256, 150], lights: [[256, 150, 40]], out: true },
	bowling: { focus: [256, 150], hit: [256, 152], lights: [[254, 10, 22], [255, 50, 18], [254, 73, 14], [255, 85, 10], [118, 200, 12], [390, 200, 12]] },
	payphone: { focus: [256, 150], hit: [256, 128], lights: [[255, 62, 40], [258, 251, 8], [212, 235, 6]], out: true, calm: true },
	waiting: { focus: [300, 150], hit: [300, 150], lights: [[75, 130, 24], [435, 100, 30]], calm: true },
	lab: { focus: [256, 150], hit: [230, 180], lights: [[287, 89, 30], [230, 190, 36]], calm: true },
	kettle: { focus: [290, 150], hit: [300, 140], lights: [[300, 232, 40], [230, 227, 20], [373, 226, 20]] },
	pavement: { focus: [150, 175], hit: [200, 150], lights: [], out: true, calm: true },
	lockers: { focus: [230, 150], hit: [205, 130], lights: [[355, 20, 34], [301, 91, 30]] },
	underpass: { focus: [256, 144], hit: [256, 140], lights: [[256, 20, 24], [256, 72, 14], [256, 93, 9], [256, 150, 34]], calm: true },
};
// the places drawn in code from the older pictures
const DRAWN = ['tvs', 'xray', 'tooth', 'zine'] as const;
// the funhouse's bulbs run round its lips: an ellipse
const LIPS = { cx: 255, cy: 141, rx: 146, ry: 88, n: 30 };
// what each record leans on
const CORE: Record<'dead' | 'temper', string[]> = {
	dead: ['dentist', 'waiting', 'lab', 'vending', 'xray', 'tooth', 'mirror', 'pavement', 'funhouse', 'corridor'],
	temper: ['kitchen', 'kettle', 'lockers', 'tvs', 'payphone', 'skatepark', 'bowling', 'copyshop', 'zine', 'underpass'],
};
// and what it leaves to the other: no smashed kitchen in DEADTOOTH, no denture lab or waiting room in TEMPER TEMPER
const NOT: Record<'dead' | 'temper', string[]> = { dead: ['kitchen', 'kettle', 'lockers'], temper: ['waiting', 'lab'] };

/** The song's own copy run, chosen once from its number. */
function version(n: number, demo: boolean, fam: 'dead' | 'temper') {
	const r = rng(n * 7919 + 61), pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
	const shuffle = <T,>(xs: T[]) => { const o = xs.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
	const all: string[] = [...Object.keys(PLACES), ...DRAWN].filter((p) => !NOT[fam].includes(p));
	const core = shuffle(CORE[fam].filter((p) => all.includes(p)));
	// the record's own places come first and most; the rest are mixed in after the first few
	const rest = shuffle(all.filter((p) => !core.includes(p)));
	const order: string[] = [];
	while (core.length || rest.length) { if (core.length) order.push(core.shift()!); if (core.length) order.push(core.shift()!); if (rest.length) order.push(rest.shift()!); }
	const calm = order.filter((p) => PLACES[p]?.calm);
	const intro = pick(calm.length ? calm : order);
	return {
		tone: fam === 'dead' ? pick(['bruise', 'acid', 'news', 'vhs', 'xerox', 'blueprint']) : pick(['xerox', 'xerox', 'heat', 'riso', 'blueprint', 'news']),
		letter: demo ? pick(['ransom', 'ransom', 'block', 'hollow'] as const) : pick(['block', 'bold', 'stencil', 'hollow', 'ransom'] as const),
		warp: pick(['bend', 'shear', 'melt', 'squash', 'ripple'] as const),
		shatter: pick(['burst', 'fall', 'slice', 'implode'] as const),
		paper: pick(['copier', 'copier', 'black', 'red', 'rays'] as const),
		layout: pick(['stack', 'stack', 'line'] as const),
		order: [intro, ...order.filter((p) => p !== intro)], intro,
		// how the chorus cuts (bars a shot), how long a verse shot lasts
		chorusCut: pick([[2], [2, 1, 1], [2, 2, 1], [1, 2]] as const) as readonly number[],
		verseCut: pick([3, 4, 4]),
		// the camera's habit: pushing in, drifting along, or a jittery hand
		cam: fam === 'dead' ? pick(['push', 'drift', 'push'] as const) : pick(['push', 'drift', 'jitter'] as const),
		rain: r() < 0.45, misreg: r() < 0.7, negative: r() < 0.5,
		// the toner flash on the kick: the picture photocopied hard for an instant, or its negative
		xer: pick(['copy', 'copy', 'neg'] as const),
		stock: demo ? 'vhs' : pick(['xerox', 'xerox', 'film'] as const),
		screens: pick(['letters', 'mixed', 'tooth'] as const),
	};
}

interface Piece { cv: HTMLCanvasElement; x: number; y: number; vx: number; vy: number; vr: number; d: number }
interface Title { cv: HTMLCanvasElement; dark: HTMLCanvasElement; red: HTMLCanvasElement; w: number; h: number; pieces: Piece[]; key: string }
interface Seg { t0: number; t1: number; shot: string; kind: string; i: number; drop: boolean }

function create(x: Ctx) {
	const { img, anim, a, meta } = x;
	const title = (meta.t || '').toUpperCase().trim();
	const fam: 'dead' | 'temper' = /DEAD/.test(title) ? 'dead' : 'temper';
	const letters = title.replace(/\s+/g, '') || '?';
	// is this a demo or an early take? The song with the latest year in its group is the record; the rest are home movies
	let v = version(x.variant, false, fam), demo = false;
	const pal = TONES[v.tone] ?? undefined;
	const SPIN = anim.spin ?? [], CRACK = anim.crack ?? [], SHARD = anim.shards ?? [], PLIERS = anim.pliers ?? [], TEETH = anim.teeth ?? [];
	const R = x.rand;
	// toner: a tile of specks, boiled by moving it a little twelve times a second
	const noise = document.createElement('canvas'); noise.width = noise.height = 128;
	{ const q = noise.getContext('2d')!; for (let i = 0; i < 1400; i++) { q.fillStyle = R() < 0.6 ? 'rgba(0,0,0,0.9)' : 'rgba(255,255,255,0.7)'; q.fillRect(Math.floor(R() * 128), Math.floor(R() * 128), R() < 0.15 ? 2 : 1, 1); } for (let i = 0; i < 8; i++) { q.fillStyle = 'rgba(0,0,0,0.5)'; q.fillRect(Math.floor(R() * 128), 0, 1, 128); } }
	let noisePat: CanvasPattern | null = null;
	let T: Title | null = null;
	let inkDark = false;
	let lastShot = '', shotAt = 0;

	// --- the cut list: made once from the song's bars and sections, so any moment of the song has its shot -------------
	const SEGS: Seg[] = [];
	function plan() {
		SEGS.length = 0;
		const spb = 60 / (a.bpm || 120), barLen = spb * 4;
		const bars: number[] = [];
		for (let k = Math.max(0, a.bar); k < a.b.length; k += 4) bars.push(a.b[k]);
		// where the beats run out before the end, the bars go on at the song's tempo
		for (let t = (bars[bars.length - 1] ?? 0) + barLen; t < a.d; t += barLen) bars.push(t);
		const cuts: { t: number; kind: string; drop: boolean }[] = [];
		const secs = a.s.length ? a.s : [[0, a.d, 'verse', 50] as [number, number, string, number]];
		let chorusSeen = 0;
		secs.forEach(([s0, s1, kind]) => {
			const ch = kind === 'chorus' || kind === 'peak';
			const cap = ch ? 8 : kind === 'bridge' ? 11 : 13.5;
			const pat = ch ? v.chorusCut : [kind === 'bridge' ? 2 : kind === 'intro' || kind === 'outro' ? 4 : v.verseCut];
			let start = s0, cnt = 0, pi = 0, need = pat[0], least = barLen * 0.9;
			cuts.push({ t: s0, kind, drop: ch });
			// the first chorus opens on the title: a few seconds of it, then the places
			if (ch && chorusSeen++ === 0) { need = 2; least = Math.max(least, 3.6); }
			const inside = bars.filter((b) => b > s0 + barLen * 0.4 && b < s1 - barLen * 0.6);
			if (!inside.length) for (let t = s0 + cap; t < s1 - 3; t += cap) cuts.push({ t, kind, drop: false });
			for (const b of inside) {
				cnt++;
				if ((cnt >= need && b - start >= least) || b - start >= cap - barLen * 0.5) { cuts.push({ t: b, kind, drop: false }); start = b; cnt = 0; pi++; need = pat[pi % pat.length]; least = barLen * 0.9; }
			}
		});
		// the end: the title, for the last few seconds
		const endT = Math.max(a.d - 6, 0);
		while (cuts.length > 1 && cuts[cuts.length - 1].t > endT - 1.5) cuts.pop();
		cuts.push({ t: endT, kind: 'end', drop: false });
		let deck = 1, firstChorus = true;
		cuts.forEach((c, i) => {
			let shot: string;
			if (i === 0) shot = v.intro;
			else if (c.kind === 'end') shot = 'title';
			else if (c.drop && firstChorus) { shot = 'title'; firstChorus = false; }
			else { shot = v.order[deck % v.order.length]; deck++; if (shot === SEGS[SEGS.length - 1]?.shot) { shot = v.order[deck % v.order.length]; deck++; } }
			SEGS.push({ t0: c.t, t1: cuts[i + 1]?.t ?? a.d + 1, shot, kind: c.kind, i, drop: c.drop });
		});
	}
	plan();
	const segAt = (t: number) => { let lo = 0, hi = SEGS.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (SEGS[m].t0 <= t) lo = m; else hi = m - 1; } return SEGS[lo]; };

	// --- the toner flash: each place photocopied hard (two tones), made once when first needed ------------------------
	const XER = new Map<string, HTMLCanvasElement>();
	function xerox(name: string, im: Img) {
		let cv = XER.get(name); if (cv) return cv;
		cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height;
		const q = cv.getContext('2d')!; q.drawImage(im, 0, 0);
		try {
			const d = q.getImageData(0, 0, cv.width, cv.height), p = d.data; let sum = 0;
			for (let i = 0; i < p.length; i += 4) sum += p[i] + p[i + 1] + p[i + 2];
			const mid = sum / (p.length / 4) * 0.9 + 30;
			for (let i = 0, k = 0; i < p.length; i += 4, k++) {
				const l = p[i] + p[i + 1] + p[i + 2] + (hash(k, 7) - 0.5) * 120;
				const on = l > mid; p[i] = p[i + 1] = p[i + 2] = on ? 244 : 6; p[i + 3] = 255;
			}
			q.putImageData(d, 0, 0);
		} catch { /* a tainted canvas: no flash */ }
		XER.set(name, cv); return cv;
	}

	/** The song's name in big letters, photocopied: built once for the picture's size. */
	function makeTitle(W: number, H: number): Title {
		const key = `${W}x${H}:${v.letter}:${v.layout}:${demo}`;
		if (T && T.key === key) return T;
		const rr = rng(x.variant * 31 + 7);
		const maxW = W * 0.9, maxH = H * (W < H ? 0.55 : 0.72);
		const oneLine = v.layout === 'line' && Math.floor(maxW / Math.max(1, title.length * 6)) >= 4;
		let words = title ? (oneLine ? [title] : title.split(/\s+/)) : ['?'];
		if (W < H) words = words.flatMap((w) => w.split(/\s+/)).flatMap((w) => (w.length > 6 ? [w.slice(0, Math.floor(w.length / 2)), w.slice(Math.floor(w.length / 2))] : [w]));
		const pad = v.letter === 'ransom' ? 2 : v.letter === 'bold' ? 1 : 0;
		let ks = words.map((w) => Math.max(1, Math.floor(maxW / Math.max(1, w.length * (6 + pad) - 1))));
		const tall = () => ks.reduce((s, k) => s + k * 9, 0);
		while (tall() > maxH && ks.some((k) => k > 1)) { const i = ks.indexOf(Math.max(...ks)); ks[i]--; }
		if (v.layout === 'stack') { const m = Math.min(...ks); ks = ks.map((k) => Math.min(k, Math.round(m * 1.6))); }
		const lw = words.map((w, i) => w.length * (6 + pad) * ks[i]), cw = Math.ceil(Math.max(...lw)) + 8, ch = Math.ceil(tall()) + 8;
		const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
		const c = cv.getContext('2d')!;
		let y = 4;
		words.forEach((w, li) => {
			const k = ks[li]; let x0 = Math.round((cw - lw[li]) / 2) + 2;
			for (const chr of w) {
				const g = glyph(chr), step = (6 + pad) * k;
				c.save(); c.translate(x0 + 2.5 * k, y + 3.5 * k);
				if (v.letter === 'ransom') {
					c.rotate((rr() - 0.5) * 0.3); const ink = [K.white, K.red, K.ink, K.cream][Math.floor(rr() * 4)];
					c.fillStyle = ink; c.fillRect(-3.5 * k, -4.5 * k, 7 * k + Math.floor(rr() * k), 9 * k);
					c.fillStyle = ink === K.ink || ink === K.red ? K.white : K.ink;
				} else c.fillStyle = K.white;
				for (let r = 0; r < 7; r++) for (let b = 0; b < 5; b++) {
					if (!(g[r] & (16 >> b))) continue;
					const px = (b - 2.5) * k, py = (r - 3.5) * k;
					if (v.letter === 'stencil') { c.fillRect(px, py, k - Math.max(1, k >> 2), k - (r === 3 ? Math.max(1, k >> 1) : 0)); }
					else if (v.letter === 'bold') c.fillRect(px, py, k * 2, k);
					else if (v.letter === 'hollow') {
						const on = (rr2: number, bb: number) => rr2 >= 0 && rr2 < 7 && bb >= 0 && bb < 5 && !!(g[rr2] & (16 >> bb));
						const t = k >= 4 ? Math.max(2, Math.round(k / 2.2)) : Math.max(1, Math.round(k / 3));
						if (!on(r - 1, b)) c.fillRect(px, py, k, t); if (!on(r + 1, b)) c.fillRect(px, py + k - t, k, t);
						if (!on(r, b - 1)) c.fillRect(px, py, t, k); if (!on(r, b + 1)) c.fillRect(px + k - t, py, t, k);
					} else c.fillRect(px, py, k, k);
				}
				c.restore(); x0 += step;
			}
			y += ks[li] * 9;
		});
		const kmin = Math.min(...ks);
		c.globalCompositeOperation = 'destination-out';
		for (let i = 0; i < cw * ch / 18; i++) c.fillRect(Math.floor(rr() * cw), Math.floor(rr() * ch), rr() < 0.2 ? 2 : 1, 1);
		for (let i = 0; i < 3; i++) { c.fillRect(0, Math.floor(rr() * ch), cw, 1); }
		c.globalCompositeOperation = 'source-atop'; c.fillStyle = K.mid;
		for (let i = 0; i < cw * ch / 60; i++) c.fillRect(Math.floor(rr() * cw), Math.floor(rr() * ch), 1, 1);
		c.globalCompositeOperation = 'source-over';
		const pieces: Piece[] = [], gx = Math.max(4, Math.round(cw / Math.max(10, kmin * 6))), gy = Math.max(2, Math.round(ch / Math.max(10, kmin * 6)));
		const pts: [number, number][][] = [];
		for (let j = 0; j <= gy; j++) { pts.push([]); for (let i = 0; i <= gx; i++) pts[j].push([i / gx * cw + (i > 0 && i < gx ? (rr() - 0.5) * cw / gx * 0.7 : 0), j / gy * ch + (j > 0 && j < gy ? (rr() - 0.5) * ch / gy * 0.7 : 0)]); }
		for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) {
			const p = [pts[j][i], pts[j][i + 1], pts[j + 1][i + 1], pts[j + 1][i]], diag = rr() < 0.5;
			for (const tri of diag ? [[p[0], p[1], p[2]], [p[0], p[2], p[3]]] : [[p[0], p[1], p[3]], [p[1], p[2], p[3]]]) {
				const x0 = Math.floor(Math.min(...tri.map((q) => q[0]))), y0 = Math.floor(Math.min(...tri.map((q) => q[1])));
				const x1 = Math.ceil(Math.max(...tri.map((q) => q[0]))), y1 = Math.ceil(Math.max(...tri.map((q) => q[1])));
				const pc = document.createElement('canvas'); pc.width = Math.max(1, x1 - x0); pc.height = Math.max(1, y1 - y0);
				const q = pc.getContext('2d')!; q.beginPath(); tri.forEach(([px, py], k) => (k ? q.lineTo(px - x0, py - y0) : q.moveTo(px - x0, py - y0))); q.closePath(); q.clip(); q.drawImage(cv, -x0, -y0);
				const cx = (x0 + x1) / 2 - cw / 2, cy = (y0 + y1) / 2 - ch / 2, d = Math.hypot(cx, cy) + 1;
				pieces.push({ cv: pc, x: (x0 + x1) / 2, y: (y0 + y1) / 2, vx: cx / d * (60 + rr() * 140) + (rr() - 0.5) * 40, vy: cy / d * (60 + rr() * 140) - 40 * rr(), vr: (rr() - 0.5) * 10, d: rr() });
			}
		}
		T = { cv, dark: v.letter === 'ransom' ? cv : flat(cv, K.ink) as HTMLCanvasElement, red: flat(cv, K.red) as HTMLCanvasElement, w: cw, h: ch, pieces, key };
		return T;
	}

	/** The paper behind the copies. */
	function paper(g: WG, kind = v.paper) {
		const { c, W, H, f } = g;
		inkDark = kind === 'copier' || kind === 'rays';
		if (kind === 'black') { c.fillStyle = K.coal; c.fillRect(0, 0, W, H); }
		else if (kind === 'red') { c.fillStyle = K.red; c.fillRect(0, 0, W, H); c.fillStyle = K.ink; c.globalAlpha = 0.25; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
		else if (kind === 'rays') {
			c.fillStyle = K.paper; c.fillRect(0, 0, W, H);
			const n = 18, rot = Math.floor(f.beat) * (Math.PI / n) * (f.chorus ? 1 : 0.5) + f.t * 0.05, R2 = Math.hypot(W, H);
			c.fillStyle = f.chorus && Math.floor(f.beat) % 2 ? K.red : K.dk;
			for (let i = 0; i < n; i++) { const a0 = rot + i * TAU / n; c.beginPath(); c.moveTo(W / 2, H / 2); c.lineTo(W / 2 + Math.cos(a0) * R2, H / 2 + Math.sin(a0) * R2); c.lineTo(W / 2 + Math.cos(a0 + Math.PI / n) * R2, H / 2 + Math.sin(a0 + Math.PI / n) * R2); c.fill(); }
		} else {
			const gr = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.2, W / 2, H / 2, Math.max(W, H) * 0.75);
			gr.addColorStop(0, K.pale); gr.addColorStop(1, K.mid); c.fillStyle = gr; c.fillRect(0, 0, W, H);
			const sx = Math.round(W * (0.2 + 0.6 * hash(Math.floor(f.bar / 4), 3)));
			c.fillStyle = K.grey; c.globalAlpha = 0.5; c.fillRect(sx, 0, 3, H); c.fillRect(sx + 9, 0, 1, H); c.globalAlpha = 1;
		}
		grit(g, kind === 'black' ? 0.35 : 0.6);
	}
	function grit(g: WG, a2: number) {
		const { c, W, H } = g;
		noisePat ??= c.createPattern(noise, 'repeat');
		if (!noisePat) return;
		const boil = Math.floor(g.time * 12);
		c.save(); c.globalAlpha = a2; c.translate(-Math.floor(hash(boil, 1) * 128), -Math.floor(hash(boil, 2) * 128));
		c.fillStyle = noisePat; c.fillRect(0, 0, W + 128, H + 128); c.restore();
	}

	/** The title, bent on the beat: drawn in strips, each pushed its own way. */
	function drawTitle(g: WG, cx: number, cy: number, amt: number, s = 1, shown = 1) {
		const { c, f } = g, t = T!, x0 = Math.round(cx - t.w * s / 2), y0 = Math.round(cy - t.h * s / 2);
		const kick = f.kick * (f.chorus ? 1 : 0.45) * amt, beat = Math.floor(f.beat), dir = beat % 2 ? 1 : -1;
		const clipW = shown < 1 ? Math.round(t.w * shown) : t.w;
		const layer = (im: HTMLCanvasElement, dx: number, dy: number) => {
			const sl = 2;
			if (v.warp === 'melt') {
				for (let xx = 0; xx < clipW; xx += sl) {
					const drip = Math.round((hash(xx >> 2, beat) * 10 * kick + Math.max(0, Math.sin(xx * 0.08 + f.t)) * 3 * amt) * s);
					c.drawImage(im, xx, 0, sl, t.h, x0 + dx + xx * s, y0 + dy + drip, sl * s, t.h * s);
				}
				return;
			}
			const sq = v.warp === 'squash' ? 1 - kick * 0.3 : 1, ws = v.warp === 'squash' ? 1 + kick * 0.18 : 1;
			const hh = t.h * s * sq, yy0 = y0 + (t.h * s - hh) / 2 + (v.warp === 'squash' ? kick * 6 : 0);
			for (let yy = 0; yy < t.h; yy += sl) {
				let off = 0;
				if (v.warp === 'bend') off = Math.sin(yy * 0.09 + beat * 1.7) * (2 + 14 * kick) * amt;
				else if (v.warp === 'shear') off = (yy - t.h / 2) * 0.35 * kick * dir;
				else if (v.warp === 'ripple') off = Math.sin(yy * 0.35 - f.t * 9) * (1 + 6 * kick) * amt * (Math.abs(yy / t.h - ((f.beat % 1))) < 0.25 ? 1 : 0.2);
				else off = Math.sin(yy * 0.05 + f.t) * 2 * amt;
				const w2 = clipW * s * ws;
				c.drawImage(im, 0, yy, clipW, sl, Math.round(x0 + dx + off * s - (w2 - clipW * s) / 2), Math.round(yy0 + dy + yy * s * sq), Math.round(w2), Math.ceil(sl * s * sq));
			}
		};
		if (v.misreg) { const m = 2 + Math.round(kick * 6); layer(t.red, m * (dir > 0 ? 1 : -1), Math.round(m / 2)); }
		layer(inkDark ? t.dark : t.cv, 0, 0);
	}

	/** The title blown apart: out fast over two beats, drifting, back together. */
	function shatter(g: WG, cx: number, cy: number, age: number) {
		const { c, f } = g, t = T!, out = f.spb * 2, hold = f.spb * 8, back = f.spb * 16;
		const ease = (q: number) => 1 - (1 - clamp(q)) ** 3;
		let k = age < out ? ease(age / out) : age < hold ? 1 + (age - out) / (hold - out) * 0.25 : 1.25 * (1 - smooth(hold, back, age));
		if (v.shatter === 'implode') k = age < f.spb ? -smooth(0, f.spb, age) * 0.3 : age < f.spb + out ? ease((age - f.spb) / out) * 1.1 : 1.1 * (1 - smooth(hold, back, age));
		const kk = k * 0.5;
		for (const p of t.pieces) {
			let px: number, py: number, rot: number;
			if (v.shatter === 'slice') {
				const band = Math.floor(p.y / (t.h / 6)); const dir = band % 2 ? 1 : -1;
				px = p.x + dir * kk * 120 * (0.6 + p.d * 0.4); py = p.y; rot = 0;
			} else {
				const gv = v.shatter === 'fall' ? 160 : 20;
				px = p.x + p.vx * kk * (v.shatter === 'fall' ? 0.4 : 1); py = p.y + p.vy * kk * (v.shatter === 'fall' ? 0.2 : 1) + gv * kk * kk * 0.5; rot = p.vr * kk * 0.5;
			}
			c.save(); c.translate(Math.round(cx - t.w / 2 + px), Math.round(cy - t.h / 2 + py)); if (rot) c.rotate(rot);
			if (v.misreg) c.drawImage(flat(p.cv, K.red), -p.cv.width / 2 + 2, -p.cv.height / 2 + 1);
			c.drawImage(inkDark && v.letter !== 'ransom' ? flat(p.cv, K.ink) : p.cv, -p.cv.width / 2, -p.cv.height / 2); c.restore();
		}
	}

	/** Bits of enamel, glass and plate thrown out from a point. */
	function debris(g: WG, cx: number, cy: number, age: number, n = 26, s = 1, seed = 11) {
		const { c } = g;
		if (!SHARD.length || age < 0 || age > 2.2) return;
		for (let i = 0; i < n; i++) {
			const ang = hash(i, seed) * TAU, sp = 60 + hash(i, seed + 1) * 200, px = cx + Math.cos(ang) * sp * age * s, py = cy + Math.sin(ang) * sp * age * s + 160 * age * age * s;
			spr(c, SHARD[Math.floor(hash(i, seed + 2) * SHARD.length)], px, py, { ax: 0.5, ay: 0.5, rot: age * (hash(i, seed + 3) - 0.5) * 14, s, snap: false });
		}
	}

	/** Cracks across the glass from a point: drawn once per point and size, kept for the rest of the shot. */
	const CRACKS = new Map<string, HTMLCanvasElement>();
	function cracks(W: number, H: number, px: number, py: number, seed: number) {
		const key = `${W}x${H}:${Math.round(px)}:${Math.round(py)}:${seed}`;
		let cv = CRACKS.get(key); if (cv) return cv;
		if (CRACKS.size > 24) CRACKS.clear();
		cv = document.createElement('canvas'); cv.width = W; cv.height = H;
		const q = cv.getContext('2d')!, rr = rng(seed * 977 + 13), L = Math.hypot(W, H);
		const n = 9 + Math.floor(rr() * 5), rings: [number, number][][] = [[], [], []];
		for (let i = 0; i < n; i++) {
			let ang = (i + rr() * 0.6) / n * TAU, x0 = px, y0 = py, len = 0;
			const max = L * (0.35 + rr() * 0.5);
			q.beginPath(); q.moveTo(x0, y0);
			while (len < max) {
				const st = 6 + rr() * 14; ang += (rr() - 0.5) * 0.5; x0 += Math.cos(ang) * st; y0 += Math.sin(ang) * st; len += st; q.lineTo(x0, y0);
				for (let k = 0; k < 3; k++) if (Math.abs(len - (10 + k * 22)) < st / 2) rings[k].push([x0, y0]);
			}
			q.strokeStyle = K.ink; q.lineWidth = 2; q.stroke(); q.strokeStyle = K.white; q.lineWidth = 1; q.stroke();
		}
		for (const ring of rings) { q.beginPath(); ring.forEach(([rx, ry], k) => { if (k && rr() < 0.75) q.lineTo(rx, ry); else q.moveTo(rx, ry); }); q.strokeStyle = K.white; q.lineWidth = 1; q.stroke(); }
		glow(q, px, py, 10, K.white, 0.9);
		CRACKS.set(key, cv); return cv;
	}

	// --- a place: the picture on a moving camera, its lights on the beats, and what it does -------------------------------
	function drawPlace(g: WG, name: string, seg: Seg) {
		const { c, W, H, f } = g, P = PLACES[name], im = img['sc_' + name];
		if (!im || !P) { c.fillStyle = K.dk; c.fillRect(0, 0, W, H); return; }
		const iw = im.width, ih = im.height, cover = Math.max(W / iw, H / ih);
		const k = clamp((f.t - seg.t0) / Math.max(0.5, seg.t1 - seg.t0)), e = k * k * (3 - 2 * k);
		// the camera: each shot its own move, from the song's habit and the shot's number
		const mv = v.cam === 'drift' ? (seg.i % 3 === 2 ? 'push' : 'drift') : v.cam === 'jitter' ? (seg.i % 2 ? 'push' : 'jitter') : (seg.i % 3 === 1 ? 'pull' : 'push');
		let z = 1.06, ox = 0, oy = 0;
		if (mv === 'push') z = 1.04 + e * (f.chorus ? 0.16 : 0.1);
		else if (mv === 'pull') z = 1.2 - e * 0.14;
		else if (mv === 'drift') { z = 1.14; ox = (e - 0.5) * (hash(seg.i, 3) < 0.5 ? 1 : -1) * iw * 0.08; oy = (e - 0.5) * 6; }
		else { z = 1.1; ox = Math.sin(g.time * 1.3) * 3 + Math.sin(g.time * 3.1) * 1.5; oy = Math.sin(g.time * 1.9) * 2; }
		const s = cover * z, vw = W / s, vh = H / s;
		// the phone sees a slice: keep the place's focus in it
		const fx = W < H ? P.focus[0] : iw / 2 + (P.focus[0] - iw / 2) * 0.4;
		const cx = clamp(fx + ox, vw / 2, iw - vw / 2), cy = clamp(P.focus[1] + oy, vh / 2, ih - vh / 2);
		c.save(); c.translate(W / 2, H / 2); c.scale(s, s); c.translate(-cx, -cy);
		c.drawImage(im, 0, 0);
		// the lights: some on every beat, the others on the off-beats; flickering when the song is quiet
		const beat = Math.floor(f.beat), bp = 1 - (f.beat % 1), pulse = bp * bp;
		const outro = seg.kind === 'outro' || seg.kind === 'end';
		P.lights.forEach(([lx, ly, lr], i) => {
			let al: number;
			if (f.chorus) al = 0.18 + ((beat + i) % 2 ? 0.1 : 0.45) * pulse + f.barKick * 0.2;
			else al = 0.12 + (i % 3 === beat % 3 ? 0.18 * pulse : 0) + (hash(Math.floor(g.time * 9), i) < 0.06 ? -0.12 : 0);
			// lights die one by one as the song ends
			if (outro && hash(i, 5) < f.progress * 0.8) al *= hash(Math.floor(g.time * 7), i + 3) < 0.4 ? 0.2 : 0.7;
			glow(c, lx, ly, lr * (1 + pulse * 0.15), i === 0 && name === 'funhouse' ? K.red : K.white, al);
		});
		placeLife(g, name, P, beat, pulse);
		// the drop: it breaks where it should
		const age = f.t - seg.t0;
		if (seg.drop && f.chorus && age >= 0 && age < 2.4) debris(g, P.hit[0], P.hit[1], age, name === 'kitchen' || name === 'bowling' ? 40 : 24, Math.max(1, Math.round(Math.min(W, H) / 180)) / s, seg.i);
		c.restore();
		// cracks over the lens once a chorus has landed on this shot
		if (seg.drop && f.chorus) {
			const hx = (P.hit[0] - cx) * s + W / 2, hy = (P.hit[1] - cy) * s + H / 2;
			const crk = cracks(W, H, hx, hy, seg.i + x.variant);
			c.globalAlpha = smooth(0, 0.08, age) * 0.85; c.drawImage(crk, 0, 0); c.globalAlpha = 1;
		}
		// the toner flash on the kick: the picture copied hard for an instant
		const kickA = f.chorus ? (f.inBar % 2 === 0 ? Math.max(0, f.kick - 0.45) * 1.4 : 0) : Math.max(0, f.barKick - 0.6) * 1.2;
		if (kickA > 0.02) {
			c.save(); c.globalAlpha = Math.min(0.85, kickA); c.translate(W / 2, H / 2); c.scale(s, s); c.translate(-cx, -cy);
			if (v.xer === 'neg') c.globalCompositeOperation = 'difference';
			c.drawImage(xerox(name, im), 0, 0); c.restore();
		}
		// rain on the places outside, harder in the chorus
		if (v.rain && P.out && name !== 'pavement') {
			const n = Math.round((W * H / 900) * (0.4 + f.energy * 0.8 + (f.chorus ? 0.5 : 0)));
			c.fillStyle = K.pale; c.globalAlpha = 0.5;
			particles(n, 77, g.time, 0.5, (_i, ag, r1, r2) => { c.fillRect(Math.floor(r1 * (W + 40) - ag * 30), Math.floor((r2 + ag * 1.4) * H) % H, 1, 4 + Math.floor(r2 * 3)); });
			c.globalAlpha = 1;
		}
	}

	/** What happens in each place, in the picture's own pixels. */
	function placeLife(g: WG, name: string, P: Place, beat: number, pulse: number) {
		const { c, f } = g, ch = f.chorus;
		switch (name) {
			case 'dentist': {
				// the lamp's glare comes down on the chair, harder on the beat
				beam(c, 269, 82, 0.12, 150, 110, K.white, 0.08 + (ch ? 0.18 : 0.06) * pulse);
				if (hash(Math.floor(g.time * 8), 2) < (ch ? 0.3 : 0.1)) glow(c, 115, 93, 40, K.white, 0.25);
				break;
			}
			case 'corridor': {
				// the tubes: in the chorus a flare runs down the corridor towards us, one tube a beat
				const tubes: [number, number, number][] = [[254, 115, 8], [255, 103, 12], [255, 79, 20], [255, 25, 34]];
				if (ch) { const t2 = tubes[beat % 4]; glow(c, t2[0], t2[1], t2[2] * 1.6, K.white, 0.6 * pulse + 0.1); glow(c, t2[0], 288 - t2[1] * 0.6, t2[2] * 2, K.white, 0.25 * pulse); }
				else if (hash(Math.floor(g.time * 12), 4) < 0.15) { c.fillStyle = K.ink; c.globalAlpha = 0.5; c.fillRect(215, 10, 80, 30); c.globalAlpha = 1; }
				break;
			}
			case 'copyshop': {
				// the copier's light bar sweeps the glass once a bar
				const kb = f.bar % 1, lx = lerp(222, 314, kb);
				glow(c, lx, 112, 22, K.white, 0.5); c.fillStyle = K.white; c.globalAlpha = 0.85; c.fillRect(Math.round(lx), 86, 2, 56); c.globalAlpha = 1;
				// copies spat out into the tray on the beat
				if (ch) { c.fillStyle = K.white; for (let i = 0; i < 3; i++) { const pk = ((f.beat + i / 3) % 1); c.fillRect(Math.round(330 + pk * 40), Math.round(176 - pk * 6 + i), 12, 2); } }
				break;
			}
			case 'mirror': {
				// the bulb swings on its flex; a drip from the tap on every beat
				const sw = Math.sin(f.bar * Math.PI) * (ch ? 6 : 2);
				glow(c, 255 + sw, 54, 24, K.cream, 0.3 + pulse * (ch ? 0.4 : 0.15));
				const dk = f.beat % 1; c.fillStyle = K.pale; c.fillRect(213, Math.round(172 + dk * dk * 24), 1, 2);
				break;
			}
			case 'skatepark': {
				// the floodlights' beams, hammering on the beat; windows in the tower blocks going on and off
				const fl = 0.08 + pulse * (ch ? 0.22 : 0.08);
				beam(c, 48, 22, -0.75, 260, 120, K.white, beat % 2 ? fl : fl * 0.6); beam(c, 473, 20, 0.75, 260, 120, K.white, beat % 2 ? fl * 0.6 : fl);
				for (let i = 0; i < 10; i++) if (hash(i, Math.floor(f.bar)) < 0.5) { c.fillStyle = hash(i, 9) < 0.3 ? K.red : K.cream; c.fillRect(Math.round(150 + hash(i, 1) * 40) + (i > 4 ? 150 : 0), Math.round(80 + hash(i, 2) * 50), 2, 2); }
				break;
			}
			case 'vending': {
				// a tooth drops from its coil on every bar
				const kb = f.bar % 1, col = Math.floor(hash(Math.floor(f.bar), 1) * 5), row = Math.floor(hash(Math.floor(f.bar), 2) * 5);
				const tx = 214 + col * 16, ty = lerp(61 + row * 30, 216, clamp(kb * 2) ** 2);
				if (TEETH.length) spr(c, TEETH[Math.floor(f.bar) % TEETH.length], tx, ty, { ax: 0.5, ay: 0.5, s: 0.1, snap: false });
				if (beat % 2) { c.fillStyle = K.red; c.fillRect(320, 108, 6, 3); }
				break;
			}
			case 'kitchen': {
				// the lamp swings over the wreck; a plate goes on the chorus' bar lines
				const sw = Math.sin(f.bar * Math.PI) * (ch ? 0.35 : 0.12);
				beam(c, 258, 40, sw, 230, 160, K.cream, 0.1 + pulse * (ch ? 0.12 : 0.04));
				if (ch && SHARD.length) { const kb = f.bar % 1; for (let i = 0; i < 8; i++) { const ang = -Math.PI / 2 + (hash(i, Math.floor(f.bar)) - 0.5) * 2.2, sp = 90 + hash(i, 3) * 80; spr(c, SHARD[(i * 3 + Math.floor(f.bar)) % SHARD.length], 300 + Math.cos(ang) * sp * kb, 240 + Math.sin(ang) * sp * kb + 140 * kb * kb, { ax: 0.5, ay: 0.5, rot: kb * 9 * (i % 2 ? 1 : -1), s: 0.6, snap: false }); } }
				break;
			}
			case 'funhouse': {
				// the bulbs round the lips chase on the beat
				for (let i = 0; i < LIPS.n; i++) {
					const ang = i / LIPS.n * TAU, bx = LIPS.cx + Math.cos(ang) * LIPS.rx, by = LIPS.cy + Math.sin(ang) * LIPS.ry * (Math.sin(ang) < 0 ? 0.95 : 1);
					const on = ch ? ((i + beat) % 3 === 0) : ((i + Math.floor(f.t * 6)) % 8 === 0);
					if (on) glow(c, bx, by, 9, K.cream, 0.7);
				}
				break;
			}
			case 'bowling': {
				// a light rolls down the lane to the pins on each beat
				const k2 = f.beat % 1, ly = lerp(270, 150, k2);
				glow(c, 256, ly, 30 - k2 * 20, K.white, (ch ? 0.4 : 0.15) * (1 - k2));
				if (ch && f.inBar === 0) glow(c, 256, 152, 26, K.white, 0.4 * pulse);
				break;
			}
			case 'payphone': {
				// the streetlight fizzes; the receiver swings on its cord; the puddle ripples on the beat
				if (hash(Math.floor(g.time * 10), 6) < (ch ? 0.25 : 0.08)) { c.fillStyle = K.ink; c.globalAlpha = 0.45; c.fillRect(150, 40, 212, 200); c.globalAlpha = 1; }
				const sw = Math.sin(f.bar * Math.PI * (ch ? 2 : 1)) * 0.5, ax2 = 266, ay2 = 172, L2 = 30;
				const rx = ax2 + Math.sin(sw) * L2, ry = ay2 + Math.cos(sw) * L2;
				c.strokeStyle = K.dk; c.lineWidth = 1; c.beginPath(); c.moveTo(ax2, ay2); c.quadraticCurveTo(ax2 + Math.sin(sw) * L2 * 0.3, ay2 + L2 * 0.7, rx, ry); c.stroke();
				c.fillStyle = K.ink; c.save(); c.translate(rx, ry); c.rotate(-sw); c.fillRect(-2, -1, 4, 12); c.fillRect(-4, -1, 8, 3); c.fillRect(-4, 9, 8, 3); c.restore();
				c.strokeStyle = K.pale; c.globalAlpha = 0.6 * pulse; c.beginPath(); c.ellipse(240, 262, 6 + (1 - pulse) * 20, 2 + (1 - pulse) * 4, 0, 0, TAU); c.stroke(); c.globalAlpha = 1;
				break;
			}
			case 'waiting': {
				// the clock's second hand jumps on every beat; bubbles in the fish tank
				const ang = (beat % 60) / 60 * TAU - Math.PI / 2;
				c.strokeStyle = K.red; c.lineWidth = 1; c.beginPath(); c.moveTo(336, 57); c.lineTo(336 + Math.cos(ang) * 11, 57 + Math.sin(ang) * 11); c.stroke();
				c.fillStyle = K.white; c.globalAlpha = 0.8;
				particles(10, 31, g.time, 2.4, (_i, ag, r1) => { c.fillRect(Math.round(60 + r1 * 40), Math.round(165 - ag * 50), 1, 1); });
				c.globalAlpha = 1;
				break;
			}
			case 'lab': {
				// the desk lamp hums; the drill on the bench glints on the beat
				glow(c, 230, 190, 40, K.white, 0.1 + pulse * (ch ? 0.25 : 0.08));
				if (ch && beat % 2) glow(c, 206, 210, 6, K.white, 0.8);
				break;
			}
			case 'kettle': {
				// steam: harder on the beat, a whistle of it in the chorus
				c.fillStyle = K.white;
				particles(ch ? 36 : 20, 51, g.time, 1.2, (i, ag, r1, r2) => {
					const px = KET[0] + ag * (60 + r1 * 80) * KET[2], py = KET[1] - ag * (40 + r2 * 70) + Math.sin(ag * 6 + i) * 4, rr2 = 2 + ag * 14;
					c.globalAlpha = (1 - ag) * (0.3 + pulse * 0.3); c.beginPath(); c.arc(px, py, rr2, 0, TAU); c.fill();
				});
				c.globalAlpha = 1;
				break;
			}
			case 'pavement': {
				// a car passes every two bars: its headlights sweep the slabs and swing a lamppost's shadow round with them
				const hk = (f.bar / 2) % 1, hx = lerp(620, -100, hk);
				glow(c, hx, 150, 170, K.white, 0.22 * Math.sin(hk * Math.PI) + (ch ? 0.12 * pulse : 0));
				c.save(); c.translate(256, 330); c.rotate(lerp(1.1, -1.1, hk)); c.fillStyle = K.ink; c.globalAlpha = 0.3 * Math.sin(hk * Math.PI);
				c.beginPath(); c.moveTo(-3, 0); c.lineTo(3, 0); c.lineTo(9, -420); c.lineTo(-9, -420); c.fill(); c.restore(); c.globalAlpha = 1;
				break;
			}
			case 'lockers': {
				// the strip light stutters
				if (hash(Math.floor(g.time * 11), 8) < (ch ? 0.3 : 0.12)) { c.fillStyle = K.ink; c.globalAlpha = 0.4; c.fillRect(0, 0, 512, 288); c.globalAlpha = 1; }
				break;
			}
			case 'underpass': {
				// the caged lamps go off and on in turn down the tunnel
				if (ch) for (let i = 0; i < 4; i++) if ((beat + i) % 4 === 0) glow(c, 256, [20, 72, 93, 108][i], [30, 18, 12, 8][i], K.white, 0.6 * pulse);
				break;
			}
		}
		void P;
	}
	// the kettle's spout: [x, y, direction] (from the picture)
	const KET: [number, number, number] = [138, 80, -1];

	// --- the drawn places ----------------------------------------------------------------------------------------------
	function shotTitle(g: WG, seg: Seg) {
		const { W, H, f } = g;
		paper(g);
		makeTitle(W, H);
		const cx = W / 2 + (f.chorus ? (hash(Math.floor(f.beat), 5) - 0.5) * 6 * f.kick : 0), cy = H / 2 + (W < H ? -H * 0.04 : 0);
		const age = f.t - seg.t0;
		// the chorus lands on it: the letters slam in whole for a few beats, then blow apart just before the cut
		const blow = Math.max(f.spb * 3, seg.t1 - seg.t0 - f.spb * 2.5);
		if (seg.drop && f.chorus && age >= blow) {
			shatter(g, cx, cy, age - blow);
			debris(g, cx, cy, age - blow, 30, Math.max(1, Math.round(Math.min(W, H) / 180)));
		} else {
			// the end wears the letters away
			drawTitle(g, cx, cy, f.chorus ? 1.3 : 0.7);
		}
	}

	function shotTooth(g: WG, seg: Seg) {
		const { c, W, H, f } = g;
		paper(g, v.paper === 'rays' || f.chorus ? 'rays' : 'black');
		const s = Math.max(1, Math.floor(Math.min(W * 0.9, H * 0.72) / 128)), age = f.t - seg.t0;
		const swing = Math.sin(f.bar * Math.PI) * (f.chorus ? 0.22 : 0.08);
		const len = Math.max(8, Math.min(H * 0.42, H - 128 * s - 12)), px = W / 2 + Math.sin(swing) * len, py = Math.cos(swing) * len - H * 0.02 + 10;
		const jolt = f.chorus ? (hash(Math.floor(f.beat), 3) - 0.5) * 8 * f.kick : 0;
		c.strokeStyle = K.pale; c.lineWidth = 1; c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(px + jolt, py); c.stroke();
		let fr: Img | undefined;
		if (f.chorus && seg.drop && age < f.spb * 2) fr = CRACK[Math.min(CRACK.length - 1, Math.floor(age / (f.spb * 2) * CRACK.length * 1.3))];
		else if (f.chorus) fr = CRACK[Math.min(CRACK.length - 1, 1 + (Math.max(0, f.chorusN) % 3))];
		else fr = SPIN[Math.floor((f.bar / 2) * SPIN.length) % Math.max(1, SPIN.length)];
		if (f.chorus && seg.drop && age >= f.spb * 2) debris(g, px, py + 64 * s, age - f.spb * 2, 34, s);
		if (v.misreg && fr) spr(c, flat(fr, K.red), px + jolt + 3, py + 2, { ax: 0.5, ay: 0, s, rot: swing });
		spr(c, fr, px + jolt, py, { ax: 0.5, ay: 0, s, rot: swing });
		// the forceps come for it in the run-up
		if (f.runup > 0 && PLIERS.length) { const k2 = smooth(0, 1, f.runup); spr(c, PLIERS[0], lerp(W + 80, px + 60 * s, k2), py + 50 * s, { ax: 0.2, ay: 0.5, s, rot: -0.6 + Math.sin(f.beat * Math.PI) * 0.1 * k2 }); }
	}

	function shotXray(g: WG) {
		const { c, W, H, f } = g;
		c.fillStyle = K.coal; c.fillRect(0, 0, W, H);
		const top = img.jaw_top, low = img.jaw_low; if (!top || !low) return;
		const s = Math.max(1, Math.floor(Math.min(W * 0.96 / JAW.w, H * 0.78 / (top.height + low.height)))), jw = JAW.w * s;
		const cx = W / 2, cy = H / 2 - 4 * s;
		// the light box behind the film
		c.fillStyle = K.char; c.fillRect(Math.round(cx - jw * 0.55), Math.round(cy - top.height * s * 1.2), Math.round(jw * 1.1), Math.round((top.height + low.height) * s * 1.35));
		const open = Math.round((f.chorus ? f.kick * 10 + (f.inBar === 0 ? 4 : 0) : f.kick * 3) * s);
		glow(c, cx, cy, jw * 0.6, K.lt, 0.15 + f.energy * 0.1 + (f.chorus ? f.kick * 0.15 : 0));
		spr(c, top, cx, cy, { s });
		spr(c, low, cx, cy + open, { s, ay: 0 });
		const sy = Math.round(((f.bar % 1)) * H);
		glow(c, W / 2, sy, W * 0.4, K.paper, 0.08); c.fillStyle = K.white; c.globalAlpha = 0.35; c.fillRect(0, sy, W, 1); c.globalAlpha = 1;
		text(c, 'R', 8, 8, K.white, 2);
		const lab = title ? `PT: ${title}` : 'PT:';
		text(c, lab.length * 6 < W - 30 ? lab : lab.slice(0, Math.floor((W - 30) / 6)), W - 6, 8, K.pale, 1, 1);
		grit(g, 0.25);
		if (f.chorus && v.negative && Math.floor(f.bar) % 4 === 3 && f.inBar === 0) g.post.invert = 1;
	}

	function shotTvs(g: WG, seg: Seg) {
		const { c, W, H, f } = g, wall = img.tvs; if (!wall) return;
		c.fillStyle = K.ink; c.fillRect(0, 0, W, H);
		// wide on the first bar of the shot, then close on a stack of sets, a new one each bar
		const bar = Math.floor(f.bar), wide = (f.t - seg.t0) < f.spb * 4 || f.drop > 0.5;
		let s = Math.max(W / 512, H / 512), ox = 0, oy = 0;
		if (!wide) { s = 1; const pick = SCREENS[Math.floor(hash(bar, seg.i) * SCREENS.length)]; ox = clamp((pick[0] + pick[2]) / 2 - W / 2, 0, Math.max(0, 512 - W)); oy = clamp((pick[1] + pick[3]) / 2 - H / 2, 0, Math.max(0, 512 - H)); }
		else { ox = Math.max(0, (512 - W / s) / 2); oy = Math.max(0, (512 - H / s) / 2); }
		c.save(); c.scale(s, s); c.translate(-ox, -oy);
		const beat = Math.floor(f.beat), age = f.t - seg.t0;
		SCREENS.forEach(([x0, y0, x1, y1], i) => {
			const w = x1 - x0, h = y1 - y0;
			c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip();
			let what = v.screens === 'letters' ? 'letter' : v.screens === 'tooth' ? (i % 3 ? 'tooth' : 'letter') : ['letter', 'tooth', 'jaw', 'static', 'letter', 'bars'][(i * 7) % 6];
			if (f.chorus && seg.drop && age < f.spb) what = 'static';
			else if (!f.chorus && hash(i, Math.floor(f.bar / 2)) < 0.18) what = 'static';
			else if (f.chorus && f.inBar === 0) what = (i + beat) % 2 ? 'static' : 'letter';
			const bg = what === 'letter' ? ((i + beat) % 5 === 0 ? K.red : K.ink) : K.coal;
			c.fillStyle = bg; c.fillRect(x0, y0, w, h);
			if (what === 'letter') {
				const li = ((f.chorus ? i + beat : i + Math.floor(f.bar)) % letters.length + letters.length) % letters.length;
				const k = Math.max(1, Math.floor(Math.min(w / 6, h / 8)));
				text(c, letters[li], x0 + w / 2 + (f.chorus ? Math.round((hash(i, beat) - 0.5) * 2 * f.kick * k) : 0), y0 + h / 2 - 3.5 * k, K.white, k, 0.5);
			} else if (what === 'tooth' && SPIN.length) {
				const fr = SPIN[Math.floor((f.bar / 2 + i * 0.1) * SPIN.length) % SPIN.length]; const ss = Math.min(w, h) / 128;
				c.save(); c.imageSmoothingEnabled = true; spr(c, fr, x0 + w / 2, y0 + h / 2, { ax: 0.5, ay: 0.5, s: ss, snap: false }); c.restore();
			} else if (what === 'jaw' && img.jaw_top) {
				const ss = w / JAW.w * 0.9, op = f.kick * 4;
				c.save(); c.imageSmoothingEnabled = true; spr(c, img.jaw_top, x0 + w / 2, y0 + h / 2, { s: ss, snap: false }); spr(c, img.jaw_low, x0 + w / 2, y0 + h / 2 + op, { s: ss, ay: 0, snap: false }); c.restore();
			} else if (what === 'bars') {
				const cols = [K.white, K.pale, K.lt, K.red, K.grey, K.dk, K.ink];
				cols.forEach((col, k) => { c.fillStyle = col; c.fillRect(x0 + Math.floor(k * w / cols.length), y0, Math.ceil(w / cols.length), h); });
			} else {
				particles(Math.round(w * h / 6), 300 + i, g.time, 0.06, (_j, _a, r1, r2, r3) => { c.fillStyle = r3 < 0.5 ? K.pale : K.grey; c.fillRect(x0 + Math.floor(r1 * w), y0 + Math.floor(r2 * h), 1, 1); });
			}
			c.fillStyle = K.ink; c.globalAlpha = 0.3; for (let yy = y0 + (Math.floor(g.time * 30) % 2); yy < y1; yy += 2) c.fillRect(x0, yy, w, 1); c.globalAlpha = 1;
			c.restore();
		});
		c.drawImage(wall, 0, 0);
		c.restore();
	}

	/** A zine page: photocopied snaps of the places, a tooth or the forceps, taped down crooked; the copier's light bar
	 *  sweeps a fresh page every bar. */
	function shotZine(g: WG, seg: Seg) {
		const { c, W, H, f } = g;
		const bar = Math.floor(f.bar), k = f.bar % 1, y = Math.round(k * H);
		const snaps = Object.keys(PLACES).filter((p) => img['sc_' + p]);
		const page = (b: number) => {
			paper(g, 'copier');
			const rr = rng(b * 131 + seg.i * 7 + x.variant), n = W < H ? 3 : 4;
			for (let i = 0; i < n; i++) {
				const nm = snaps[Math.floor(rr() * snaps.length)], im = snaps.length ? img['sc_' + nm] : null;
				const pw = Math.round((W < H ? W * 0.8 : W * 0.42) * (0.8 + rr() * 0.3)), ph = Math.round(pw * 0.6);
				const px = W < H ? W / 2 + (rr() - 0.5) * W * 0.2 : W * (0.25 + (i % 2) * 0.5) + (rr() - 0.5) * 20, py = W < H ? H * (0.2 + i * 0.3) : H * (0.28 + Math.floor(i / 2) * 0.45) + (rr() - 0.5) * 12;
				c.save(); c.translate(Math.round(px), Math.round(py)); c.rotate((rr() - 0.5) * 0.3);
				c.fillStyle = K.ink; c.fillRect(-pw / 2 - 2, -ph / 2 - 2, pw + 4, ph + 4);
				if (im) { const sx = rr() * im.width * 0.4; c.drawImage(xerox(nm, im), sx, im.height * 0.15, im.width * 0.6, im.height * 0.6, -pw / 2, -ph / 2, pw, ph); }
				c.fillStyle = K.pale; c.globalAlpha = 0.8; c.fillRect(-8, -ph / 2 - 4, 16, 6); c.globalAlpha = 1;
				c.restore();
			}
			const s2 = Math.max(1, Math.floor(Math.min(W, H) / 160)), pick = b % 3;
			if (pick === 0 && TEETH.length) spr(c, TEETH[b % TEETH.length], W * 0.7, H * 0.62, { ax: 0.5, ay: 0.5, s: s2 * 0.6, snap: false });
			else if (pick === 1 && PLIERS.length) spr(c, PLIERS[b % PLIERS.length], W * 0.35, H * 0.7, { ax: 0.5, ay: 0.5, s: s2, rot: 0.5 });
			grit(g, 0.4);
		};
		c.save(); c.beginPath(); c.rect(0, y, W, H - y); c.clip(); page(bar - 1); c.restore();
		c.save(); c.beginPath(); c.rect(0, 0, W, y); c.clip(); page(bar); c.restore();
		glow(c, W / 2, y, W * 0.5, K.white, 0.6); c.fillStyle = K.white; c.fillRect(0, y - 2, W, 4);
		c.fillStyle = K.ink; c.globalAlpha = 0.5; c.fillRect(0, 0, 6, H); c.fillRect(W - 6, 0, 6, H); c.globalAlpha = 1;
	}

	/** The film it was shot on. */
	function stock(g: WG) {
		const { c, W, H, f, post } = g;
		if (v.stock === 'vhs') {
			text(c, 'PLAY >', 7, 7, K.white);
			text(c, 'SP', 7, H - 14, K.white);
			const tc = `0:${String(Math.floor(f.t / 60)).padStart(2, '0')}:${String(Math.floor(f.t % 60)).padStart(2, '0')}`;
			text(c, tc, W - 7, 7, K.white, 1, 1);
			const band = H - 6 - Math.round(Math.abs(Math.sin(g.time * 0.3)) * 4);
			particles(60, 401, g.time, 0.05, (_i, _a, r1, r2) => { c.fillStyle = r2 < 0.5 ? K.white : K.pale; c.fillRect(Math.floor(r1 * W), band + Math.floor(r2 * 5), 2 + Math.floor(r2 * 6), 1); });
			post.wobble = [0.8, 2.2, 3];
			post.dither = 0.16;
		} else if (v.stock === 'film') {
			if (hash(Math.floor(g.time * 8), 1) < 0.5) { c.fillStyle = K.white; c.globalAlpha = 0.5; c.fillRect(Math.floor(hash(Math.floor(g.time * 8), 2) * W), 0, 1, H); c.globalAlpha = 1; }
		}
	}

	// find out whether this is a demo: the index says which year each take of the song is from
	if (typeof fetch !== 'undefined') fetch('/viz/index.json').then((r) => (r.ok ? r.json() : null)).then((idx: Record<string, { g: string | null; y: string | null; world?: string; pics: string[] }> | null) => {
		if (!idx || !meta.g) return;
		const same = Object.values(idx).filter((m) => m.g === meta.g && m.world === meta.world);
		const latest = same.reduce((y, m) => (m.y && m.y > y ? m.y : y), '');
		if (meta.y && latest && meta.y < latest) { demo = true; v = version(x.variant, true, fam); T = null; plan(); }
	}).catch(() => {});

	const inst: { draw(g: WG): void; pal?: string[] } = {
		pal,
		draw(g: WG) {
			const { c, f, post } = g;
			const seg = segAt(f.t), shot = seg.shot;
			if (shot !== lastShot) { lastShot = shot; shotAt = f.t; }
			post.shot = shot;
			c.fillStyle = K.ink; c.fillRect(0, 0, g.W, g.H);
			// a hand on the camera in the home movies; a jolt on the hits (harder for TEMPER TEMPER)
			const shake = (f.chorus ? 1 : 0.4) * (fam === 'temper' ? 1 : 0.6) * Math.max(f.hit, f.barKick * 0.6);
			const jx = Math.round((demo ? Math.sin(g.time * 1.1) * 2 + Math.sin(g.time * 2.9) : 0) + (hash(Math.floor(f.t * 30), 9) - 0.5) * 7 * shake);
			const jy = Math.round((demo ? Math.sin(g.time * 1.7) * 1.5 : 0) + (hash(Math.floor(f.t * 30), 10) - 0.5) * 5 * shake);
			c.save(); c.translate(jx, jy);
			if (shot === 'title') shotTitle(g, seg);
			else if (shot === 'tooth') shotTooth(g, seg);
			else if (shot === 'xray') shotXray(g);
			else if (shot === 'tvs') shotTvs(g, seg);
			else if (shot === 'zine') shotZine(g, seg);
			else drawPlace(g, shot, seg);
			c.restore();
			// toner over everything (heavier on the decayed record)
			grit(g, fam === 'dead' ? 0.22 : 0.14);
			stock(g);
			// the landing: a hard white frame; the last chorus lands red, and flips to the negative for a beat
			if (f.drop > 0) post.flash = [f.finale ? K.red : K.white, f.dropAge < f.spb * 0.5 ? 0.7 : f.drop * f.drop * 0.2];
			if (f.finale && f.dropAge > f.spb && f.dropAge < f.spb * 2) post.invert = 1;
			if (f.chorus) post.zoom = 1 + f.barKick * 0.04;
			if (f.runup > 0) post.zoom = Math.max(post.zoom, 1 + f.runup * 0.06);
			// hard cuts: one frame of black, never a dissolve
			if (f.t - shotAt < 0.034 && f.t > 1) post.fade = 1;
			post.fade = Math.max(post.fade, f.t < 1.5 ? 1 - f.t / 1.5 : 0, smooth(f.d - 2.5, f.d, f.t));
			post.crt = demo ? 0.7 : 0.5;
			if (!demo) post.dither = 0.08;
		},
	};
	return inst;
}

const world: WorldDef = {
	id: 'warp', pal: PAL, short: 180,
	img: {
		tvs: 'tvs.png', jaw_top: 'jaw_top.png', jaw_low: 'jaw_low.png',
		...Object.fromEntries(Object.keys(PLACES).map((p) => ['sc_' + p, `sc_${p}.png`])),
	},
	anim: { spin: ['spin.png', 9], crack: ['crack.png', 5], teeth: ['teeth.png', 4], shards: ['shards.png', 27], pliers: ['pliers.png', 4] },
	create,
};
export default world;
