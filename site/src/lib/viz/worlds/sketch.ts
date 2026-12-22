// DEMOS: the notebook. A spiral-bound sketchbook on the desk while a demo plays, its pages turned on the bars: a new
// spread every 2-4 bars in a verse and every 1-3 in a chorus, each song leafing through its own order of pages and
// never back to one within ~40 s. The pages are many different things drawn in pencil: a bedroom, a street in
// perspective, studies of hands, a kettle and trainers and keys, a bus stop, a window with a plant, a corner of a park,
// a cafe table, a map of streets with a route marked, comic panels with empty speech bubbles, a to-do list of
// squiggles crossed out one by one, a page of heads, a big portrait, a page of margin doodles, a collage of taped-in
// heads. Never any words: lists and speech are squiggles, the only marks are pictures, scribbles and page numbers.
//
// Every page is already begun when it turns up and is drawn on with the music, stroke by stroke, the pencil riding
// the line; it is finished before the next turn, so a page is never empty. Choruses bring the drawings to life
// (lines boiling, highlighter swiped across on the bars, doodles hopping, the cyan dot grown big); the drop lands
// with a ring of cyan; the last chorus changes colour on every bar; the notebook closes at the end.
//
// Demos come from every era of the band, so each song is coloured by its era (meta.g picks the record's palette),
// then given its own version (see `version`): the paper, the ink, the order of the pages, which takes of each
// drawing, which heads and doodles, the highlighters, how the dot moves, the note colours.
import type { WorldDef, WG, Ctx } from '../world.ts';
import { clamp, glow, hash, lerp, smooth, spr, TAU, particles, rng, flat, tri, type Img } from '../kit.ts';
import { text } from '../font.ts';

const PAL = ['#1a1a1f', '#3a3a40', '#5c5c63', '#84848a', '#ababaf', '#d0cfc8', '#e9e5d6', '#f6f2e4', '#19c3d0', '#0d8fa0', '#e05a7a', '#f2a3b5', '#d8c25a', '#c8463a', '#a6d9d6'];
const K = { ink: PAL[0], g1: PAL[1], g2: PAL[2], g3: PAL[3], g4: PAL[4], g5: PAL[5], paper2: PAL[6], paper: PAL[7], cyan: PAL[8], cyanD: PAL[9], pink: PAL[10], pinkL: PAL[11], yellow: PAL[12], red: PAL[13], cyanL: PAL[14] };

// ---- the era's colours laid onto the notebook's slots (dark to paper, then cyan, deep cyan, pink, light pink, yellow, red, pale cyan)
const ERA: Record<string, string> = { 'MERIDIAN': 'windows', 'MERIDIAN sessions': 'windows', 'Your Lacuna': 'lacuna', 'Your Lacuna sessions': 'lacuna', 'Waylaid in Aspic': 'aspic', 'Post Meridian': 'sketch', 'DEADTOOTH': 'warp', 'Call Me Annabel': 'annabel' };
// a record whose name is also a song's is looked up by a hash of its name, so the name stays out of the code
const fnv = (str: string) => { let h = 2166136261; for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
const ERA_HASHED: Record<number, string> = { 2813490597: 'warp' };
const eraOf = (g: string) => ERA[g] ?? ERA_HASHED[fnv(g)];
const TONES: Record<string, string[]> = {
	sketch: PAL,
	windows: ['#07100f', '#16302e', '#2b5c55', '#3d7a6e', '#5a9a86', '#86b9a0', '#c2dcc0', '#eef3e0', '#19c3d0', '#0d6f8a', '#e0508a', '#f39ab8', '#b9d43a', '#c8342c', '#a5d9cf'],
	lacuna: ['#0b0a0a', '#2a2726', '#4f4a46', '#7d7671', '#aaa39b', '#d3cdc3', '#efeae0', '#fbf8f1', '#6f8fa6', '#3b5266', '#b8322a', '#d9938a', '#c9b48a', '#7a1f1b', '#c3ced6'],
	aspic: ['#0a0807', '#352a22', '#574536', '#806650', '#ad9175', '#d8c3a3', '#efe3c8', '#f3e9d2', '#6f8c6a', '#3f5a4c', '#b33a24', '#e0a040', '#f6d27a', '#7a1c1a', '#c5cfae'],
	tape: ['#0a0a0c', '#262a31', '#39414a', '#4f6670', '#6e8e94', '#a9c2bd', '#e6e0c8', '#fbf5e1', '#7aa6d6', '#3a6ea8', '#c2382e', '#e86a4a', '#f0b23c', '#6a3d7a', '#c4d6e6'],
	warp: ['#050505', '#2b2b2b', '#444444', '#7c7c7c', '#9c9c9c', '#bdbdbd', '#dedede', '#f4f4f2', '#c43b2e', '#7c7c7c', '#c43b2e', '#e8e2c8', '#e8e2c8', '#c43b2e', '#dedede'],
	annabel: ['#0b0705', '#3a2214', '#5e3a1f', '#8c5a2c', '#b8823e', '#e0b060', '#f6dc98', '#fbf1d8', '#1fa05a', '#2d4a22', '#9a2a2a', '#7fe0a0', '#e0b060', '#9a2a2a', '#cfe8c0'],
};
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (c: number[]) => '#' + c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
const mix = (a: string, b: string, k: number) => { const A = rgb(a), B = rgb(b); return toHex(A.map((v, i) => v + (B[i] - v) * clamp(k))); };
function grade(t: string[], g: string) {
	return t.map((c, i) => {
		const [r, gg, b] = rgb(c), L = (r * 0.3 + gg * 0.59 + b * 0.11) / 255;
		if (g === 'aged') return i < 8 ? mix(c, '#d8b878', 0.12 * (L > 0.6 ? 1 : 0.4)) : mix(c, toHex([L * 255, L * 255, L * 255]), 0.2);
		if (g === 'photocopy') return i < 8 ? mix(c, toHex([L * 255, L * 255, L * 255]), 0.7) : c;
		if (g === 'faded') return mix(mix(c, toHex([L * 255, L * 255, L * 255]), 0.2), t[3], L < 0.2 ? 0.25 : 0.04);
		return c;
	});
}

type Pt = [number, number];
type ScribK = 'spiral' | 'wave' | 'zigzag' | 'loops' | 'hatch' | 'arrow' | 'star' | 'ring' | 'cloud' | 'underline' | 'cross';
interface Scrib { px: Int16Array; n: number; w: number; h: number }
/** A scribble as a run of single pixels, in drawing order, so it can be drawn in part (being drawn) and nudged (boiling). */
function scribble(kind: ScribK, w: number, h: number, r: () => number): Scrib {
	const pts: Pt[] = [];
	const cx = w / 2, cy = h / 2;
	switch (kind) {
		case 'spiral': { const turns = 2.5 + r() * 2; for (let a = 0; a < turns * TAU; a += 0.15) { const k = a / (turns * TAU); pts.push([cx + Math.cos(a) * k * w / 2, cy + Math.sin(a) * k * h / 2]); } break; }
		case 'wave': { const f = 0.15 + r() * 0.2; for (let x = 0; x < w; x += 1) pts.push([x, cy + Math.sin(x * f) * h / 2.4]); break; }
		case 'zigzag': { const st = 3 + Math.floor(r() * 4); for (let x = 0, k = 0; x <= w; x += st, k++) pts.push([x, k % 2 ? 0 : h]); break; }
		case 'loops': { const n = 4 + Math.floor(r() * 5); for (let t = 0; t < 1; t += 0.006) { const a = t * n * TAU; pts.push([t * (w - h) + h / 2 + Math.cos(a + Math.PI) * h * 0.35, cy + Math.sin(a) * h * 0.45]); } break; }
		case 'hatch': { pts.push([0, 0], [w, 0], [w, h], [0, h], [0, 0]); const st = 3 + Math.floor(r() * 3); for (let d = st; d < w + h; d += st) { const a: Pt = [Math.max(0, d - h), Math.min(h, d)], b: Pt = [Math.min(w, d), Math.max(0, d - w)]; if ((d / st) % 2) pts.push(a, b); else pts.push(b, a); } break; }
		case 'arrow': { const bend = (r() - 0.5) * h; for (let t = 0; t <= 1; t += 0.02) pts.push([t * w, cy + Math.sin(t * Math.PI) * bend]); const e = pts[pts.length - 1]; pts.push([e[0] - 5, e[1] - 4], e, [e[0] - 5, e[1] + 4]); break; }
		case 'star': { for (let k = 0; k <= 5; k++) { const a = -Math.PI / 2 + k * (TAU * 2) / 5; pts.push([cx + Math.cos(a) * w / 2, cy + Math.sin(a) * h / 2]); } break; }
		case 'ring': { const a0 = r() * TAU; for (let a = 0; a < TAU * 1.15; a += 0.08) pts.push([cx + Math.cos(a0 + a) * (w / 2 - 1 + Math.sin(a * 3) * 1.5), cy + Math.sin(a0 + a) * (h / 2 - 1)]); break; }
		case 'cloud': { let x = cx, y = cy; for (let k = 0; k < 160; k++) { x += (r() - 0.5) * 6; y += (r() - 0.5) * 6; const dx = (x - cx) / (w / 2), dy = (y - cy) / (h / 2); if (dx * dx + dy * dy > 1) { x = lerp(x, cx, 0.3); y = lerp(y, cy, 0.3); } pts.push([x, y]); } break; }
		case 'underline': { for (let x = 0; x < w; x += 2) pts.push([x, 1 + Math.sin(x * 0.08) * 1]); for (let x = w; x > 4; x -= 2) pts.push([x, h - 1 + Math.sin(x * 0.1) * 1]); break; }
		case 'cross': { pts.push([0, 0], [w, h]); pts.push([w, 0], [0, h]); break; }
	}
	return dense(pts, w, h);
}
/** A run of points made into single pixels in drawing order. */
function dense(pts: Pt[], w: number, h: number): Scrib {
	const out: number[] = [];
	for (let i = 1; i < pts.length; i++) {
		const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
		for (let k = 0; k < n; k++) { const x = Math.round(x0 + (x1 - x0) * k / n), y = Math.round(y0 + (y1 - y0) * k / n); const L = out.length; if (L >= 2 && out[L - 2] === x && out[L - 1] === y) continue; out.push(x, y); }
	}
	return { px: Int16Array.from(out), n: out.length / 2, w, h };
}

interface Item {
	kind: 'face' | 'big' | 'doodle' | 'note' | 'scrib' | 'clip' | 'hl' | 'draw';
	i: number; x: number; y: number; at: number; dur: number; erase: number; flip: boolean; col: string; sc?: Scrib; w: number; h: number; hop: number;
	/** for a drawing: the part of it shown (a panel's crop), in the drawing's own pixels */ crop?: [number, number, number, number];
}

type Page = 'heads' | 'portrait' | 'room' | 'street' | 'hands' | 'things' | 'busstop' | 'window' | 'park' | 'table' | 'map' | 'comic' | 'list' | 'margins' | 'collage';
const PAGES: Page[] = ['heads', 'portrait', 'room', 'street', 'hands', 'things', 'busstop', 'window', 'park', 'table', 'map', 'comic', 'list', 'margins', 'collage'];
/** the drawn places and things: drawing index = subject * 4 + take (tools/worlds/sketch_prep.py) */
const SUBJ: Partial<Record<Page, number>> = { room: 0, street: 1, hands: 2, things: 3, busstop: 4, window: 5, park: 6, table: 7 };
const DRAWN = Object.keys(SUBJ) as Page[];

function version(n: number, sessions: boolean) {
	const r = rng(n * 6271 + 7), pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
	const shuffle = <T,>(xs: T[]) => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
	const intro = pick(['portrait', 'room', 'window', 'street', 'things'] as Page[]);
	const outro = pick(['window', 'park', 'portrait', 'table', 'room'].filter((q) => q !== intro) as Page[]);
	return {
		paper: pick(['graph', 'graph', 'lined', 'dot', 'plain', 'kraft'] as const),
		grade: sessions ? pick(['faded', 'photocopy', 'aged', 'plain']) : pick(['plain', 'plain', 'aged', 'photocopy', 'faded']),
		ink: pick(['graphite', 'graphite', 'graphite', 'ballpoint', 'mixed', 'red'] as const),
		hls: shuffle([K.cyan, K.pinkL, K.yellow]).slice(0, 1 + Math.floor(r() * 3)),
		dot: pick(['bounce', 'orbit', 'trail', 'hop'] as const),
		faces: shuffle([...Array(16).keys()]).slice(0, 6 + Math.floor(r() * 6)),
		bigs: shuffle([...Array(8).keys()]),
		doodles: shuffle([...Array(71).keys()]).slice(0, 14 + Math.floor(r() * 14)),
		notes: shuffle([...Array(20).keys()]).slice(0, 5),
		/** the song's own order of pages, and which take of each drawing comes first */
		cycle: shuffle(PAGES.filter((q) => q !== intro && q !== outro)), intro, outro,
		takes: Array.from({ length: 8 }, () => Math.floor(r() * 4)),
		binding: pick(['spiral', 'spiral', 'stitch', 'pad'] as const),
		ring: r() < 0.4, pencil: Math.floor(r() * 4), page0: 3 + Math.floor(r() * 40),
		scribs: shuffle(['spiral', 'wave', 'zigzag', 'loops', 'hatch', 'arrow', 'star', 'ring', 'underline', 'spiral'] as ScribK[]),
		panels: pick([3, 3, 4, 2]),
		seed: Math.floor(r() * 1e6),
	};
}

interface Seg { t0: number; t1: number; shot: Page; n: number; visit: number; ch: boolean; first: boolean; kind: string }
/** The page turns, made once: on bar lines (every 2-4 bars in a verse, every 1-3 in a chorus), a page for each. */
function plan(a: Ctx['a'], v: ReturnType<typeof version>, isCh: (k: string) => boolean): Seg[] {
	const beats = a.b.length > 8 ? a.b : Array.from({ length: Math.ceil(a.d / 0.5) }, (_, i) => i * 0.5);
	const bars: number[] = []; for (let i = Math.max(0, a.bar | 0); i < beats.length; i += 4) bars.push(beats[i]);
	const secs = a.s.length ? a.s : [[0, a.d, 'verse', 50] as [number, number, string, number]];
	const pieces: Omit<Seg, 'shot' | 'n' | 'visit'>[] = [];
	secs.forEach(([s0, s1, kind]) => {
		const ch = isCh(kind), inner = bars.filter((b) => b > s0 + 0.3 && b < s1 - 0.3);
		const barLen = inner.length > 1 ? (inner[inner.length - 1] - inner[0]) / (inner.length - 1) : 2;
		const nb = ch ? clamp(Math.round(4.2 / barLen), 1, 3) : clamp(Math.round((kind === 'bridge' ? 8 : 7) / barLen), 2, 4);
		const edges = [s0];
		if (inner.length) inner.forEach((b, i) => { if ((i + 1) % nb === 0 && s1 - b > barLen * 0.9) edges.push(b); });
		else for (let t = s0 + 6; t < s1 - 3; t += 6) edges.push(t);
		edges.push(s1);
		for (let j = edges.length - 1; j > 0; j--) { const len = edges[j] - edges[j - 1], n = Math.ceil(len / 8); for (let q = n - 1; q > 0; q--) edges.splice(j, 0, edges[j - 1] + (len * q) / n); }
		for (let j = 0; j < edges.length - 1; j++) pieces.push({ t0: edges[j], t1: edges[j + 1], ch, first: j === 0, kind });
	});
	const used = new Map<Page, number>(), visits = new Map<Page, number>(); let p = 0, prev: Page | '' = '';
	const take = (t0: number): Page => {
		const L = v.cycle.length;
		for (let k = 0; k < L; k++) { const q = v.cycle[(p + k) % L]; if (q !== prev && t0 - (used.get(q) ?? -99) >= 40) { p += k + 1; return q; } }
		let best = v.cycle[0], bt = 1e9; for (const q of v.cycle) { const u = used.get(q) ?? -99; if (q !== prev && u < bt) { bt = u; best = q; } }
		return best;
	};
	return pieces.map((q, i) => {
		const last = i === pieces.length - 1;
		const shot = i === 0 ? v.intro : last ? v.outro : take(q.t0);
		used.set(shot, q.t0); prev = shot; const visit = visits.get(shot) ?? 0; visits.set(shot, visit + 1);
		return { ...q, shot, visit, n: Math.floor(hash(i, v.seed) * 1000) };
	});
}

function create(x: Ctx) {
	const { anim, a, meta } = x, g0 = meta?.g ?? null;
	const era = g0 ? (eraOf(g0) ?? 'sketch') : 'tape', sessions = !!g0 && /sessions/i.test(g0);
	const v = version(x.variant, sessions);
	const tone = grade(TONES[era] ?? PAL, v.grade);
	const isCh = (k: string) => k === 'chorus' || k === 'peak';
	const segs = plan(a, v, isCh);
	let segI = 0;
	const segAt = (t: number) => {
		if (segI >= segs.length) segI = 0;
		while (segI > 0 && t < segs[segI].t0) segI--;
		while (segI < segs.length - 1 && t >= segs[segI].t1) segI++;
		return segI;
	};
	const spbSong = 60 / (a.bpm || 120);
	const inkCol = v.ink === 'ballpoint' ? K.cyanD : v.ink === 'red' ? K.red : '';
	const frame = (name: string, i: number) => { const A = anim[name]; return A && A.length ? A[((i % A.length) + A.length) % A.length] : undefined; };
	/** A drawing in the song's ink: graphite as drawn, or every line in one pen colour. */
	const tints = new Map<string, WeakMap<object, HTMLCanvasElement>>();
	/** A pencil drawing redrawn in one pen: the dark lines in the ink, the light hatching in a paler wash of it. */
	const tint = (im: Img, col: string) => {
		let m = tints.get(col); if (!m) tints.set(col, (m = new WeakMap()));
		let t = m.get(im);
		if (!t) {
			t = document.createElement('canvas'); t.width = im.width; t.height = im.height;
			const q = t.getContext('2d', { willReadFrequently: true })!; q.drawImage(im, 0, 0);
			const d = q.getImageData(0, 0, t.width, t.height), p = d.data, A = rgb(col), B = rgb(mix(col, K.paper, 0.55));
			for (let i = 0; i < p.length; i += 4) { if (!p[i + 3]) continue; const L = p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11, C = L < 110 ? A : B; p[i] = C[0]; p[i + 1] = C[1]; p[i + 2] = C[2]; }
			q.putImageData(d, 0, 0); m.set(im, t);
		}
		return t;
	};
	const inked = (im: Img | undefined, kind: string) => { if (!im) return im; const col = v.ink === 'mixed' ? (kind === 'doodle' || kind === 'scrib' ? K.cyanD : '') : inkCol; return col ? tint(im, col) : im; };
	/** Draw with the top-left at (x, y), mirrored or not. */
	const put = (c: CanvasRenderingContext2D, im: Img | undefined, X: number, Y: number, flip: boolean, a = 1) => { if (im) spr(c, im, X + (flip ? im.width : 0), Y, { ax: 0, ay: 0, flip, a }); };

	// ---- the drawings, revealed stroke by stroke: each split once into STAGES cumulative layers, darkest lines first,
	// swept across the page, with where the pencil is for each layer
	const STAGES = 7;
	const reveal = new Map<string, { st: HTMLCanvasElement[]; tips: Pt[] }>();
	function stagesOf(im: Img, key: string) {
		let R = reveal.get(key); if (R) return R;
		const w = im.width, h = im.height, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
		const q = cv.getContext('2d', { willReadFrequently: true })!; q.drawImage(im, 0, 0);
		const d = q.getImageData(0, 0, w, h).data, keys: number[] = [], idx: number[] = [], rr = rng(key.length * 31 + w);
		const dir = hash(key.length, 3) < 0.5;
		for (let i = 0; i < w * h; i++) {
			if (d[i * 4 + 3] < 8) continue;
			const L = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255, x = i % w, y = (i / w) | 0;
			const sweep = (dir ? x / w : 1 - x / w) * 0.55 + (y / h) * 0.45;
			keys.push(L * 0.45 + sweep * 0.45 + rr() * 0.1); idx.push(i);
		}
		const sorted = [...keys].sort((p, q2) => p - q2), cut = (k: number) => sorted[Math.min(sorted.length - 1, Math.floor((sorted.length * k) / STAGES))] ?? 1;
		const st: HTMLCanvasElement[] = [], tips: Pt[] = [];
		for (let s2 = 1; s2 <= STAGES; s2++) {
			const lo = s2 === 1 ? -1 : cut(s2 - 1), hi = s2 === STAGES ? 9 : cut(s2);
			const c2 = document.createElement('canvas'); c2.width = w; c2.height = h; const x2 = c2.getContext('2d')!;
			const img2 = x2.createImageData(w, h); let sx = 0, sy = 0, n = 0;
			for (let j = 0; j < keys.length; j++) {
				if (keys[j] > hi) continue;
				const i = idx[j]; for (let k = 0; k < 4; k++) img2.data[i * 4 + k] = d[i * 4 + k];
				if (keys[j] > lo) { sx += i % w; sy += (i / w) | 0; n++; }
			}
			x2.putImageData(img2, 0, 0); st.push(c2); tips.push(n ? [sx / n, sy / n] : [w / 2, h / 2]);
		}
		R = { st, tips }; reveal.set(key, R); return R;
	}

	// ---- the pages: one per turn, laid out once
	const pages = new Map<string, { its: Item[]; end: number }>();
	function page(si: number, W: number, H: number) {
		const key = `${si}:${W}x${H}`; let p = pages.get(key); if (p) return p;
		const its = layout(segs[si], si, W, H), end = Math.max(4, ...its.map((it) => (it.erase < 1e8 ? it.erase + 3 : it.at + Math.max(0.3, it.dur))));
		p = { its, end }; pages.set(key, p); return p;
	}
	const margin = (W: number, H: number) => ({ x0: W > H ? 22 : 8, y0: W > H ? 8 : 22, x1: W - 6, y1: H - 6 });
	const DW = 160, DH = 112;
	function layout(sg: Seg, si: number, W: number, H: number): Item[] {
		const kind = sg.shot, r = rng(v.seed + si * 101 + W), its: Item[] = [], m = margin(W, H), pw = m.x1 - m.x0, ph = m.y1 - m.y0, wide = W > H;
		const base = (k: Item['kind'], i: number, x0: number, y0: number, at: number, dur: number, w: number, h: number, extra: Partial<Item> = {}): Item => ({ kind: k, i, x: Math.round(x0), y: Math.round(y0), at, dur, erase: 1e9, flip: r() < 0.3, col: K.g1, w, h, hop: Math.floor(r() * 4), ...extra });
		const face = () => v.faces[Math.floor(r() * v.faces.length)], doodle = () => v.doodles[Math.floor(r() * v.doodles.length)];
		const scrib = (at: number, x0: number, y0: number, w: number, h: number, k?: ScribK, col?: string) => { const sk = k ?? v.scribs[Math.floor(r() * v.scribs.length)]; its.push(base('scrib', 0, x0, y0, at, 1.5 + r() * 2, w, h, { sc: scribble(sk, w, h, r), col: col ?? (r() < 0.25 ? K.cyanD : K.g1) })); };
		const line = (pts: Pt[], at: number, dur: number, col: string = K.g1) => { const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys); its.push(base('scrib', 0, x0, y0, at, dur, Math.max(...xs) - x0 + 1, Math.max(...ys) - y0 + 1, { sc: dense(pts.map(([px, py]) => [px - x0, py - y0] as Pt), 1, 1), col })); };
		const wob = (pts: Pt[], amp = 1) => pts.map(([px, py]) => [px + (r() - 0.5) * amp, py + (r() - 0.5) * amp] as Pt);
		const rect = (x0: number, y0: number, w: number, h: number) => wob([[x0, y0], [x0 + w, y0 + 0.5], [x0 + w - 0.5, y0 + h], [x0 + 0.5, y0 + h], [x0, y0 - 1]], 1.2);
		const notesAt = (n: number, at0: number) => { for (let k = 0; k < n; k++) { const corner = (k + si) % 4; its.push(base('note', v.notes[(k + si) % v.notes.length], corner % 2 ? m.x1 - 34 - r() * 10 : m.x0 + r() * 14, corner < 2 ? m.y0 + r() * 12 : m.y1 - 34 - r() * 10, at0 + k * 3, 0.3, 32, 32)); } };
		const scatter = (n: number, at0: number, every: number, box: [number, number, number, number], avoid?: [number, number, number, number]) => {
			const [bx, by, bw, bh] = box; if (bw < 34 || bh < 34) return;
			for (let k = 0; k < n; k++) {
				let x0 = 0, y0 = 0;
				for (let tries = 0; tries < 10; tries++) { x0 = bx + r() * (bw - 32); y0 = by + r() * (bh - 32); if (!avoid || x0 + 30 < avoid[0] || x0 > avoid[0] + avoid[2] - 2 || y0 + 30 < avoid[1] || y0 > avoid[1] + avoid[3] - 2) break; }
				if (r() < 0.7) its.push(base('doodle', doodle(), x0, y0, at0 + k * every, 0.8 + r() * 0.6, 32, 32));
				else scrib(at0 + k * every, x0, y0, 16 + r() * 16, 8 + r() * 16);
			}
		};
		const drawing = (subj: Page, take: number, x0: number, y0: number, at: number, dur: number) => { const di = (SUBJ[subj] ?? 0) * 4 + ((v.takes[SUBJ[subj] ?? 0] + take) % 4); its.push(base('draw', di, x0, y0, at, dur, DW, DH, { flip: false })); return [x0, y0, DW, DH] as [number, number, number, number]; };
		const bigW = 128, cxp = m.x0 + pw / 2, cyp = m.y0 + ph / 2;
		// a chorus page gets the highlighter swiped across it on the bars
		const hlAt = (y: number, at: number, h = 12) => its.push(base('hl', 0, m.x0, y, at, 1, pw, h, { col: v.hls[Math.floor(r() * v.hls.length)] }));
		if (SUBJ[kind] != null) {
			// a drawn place or thing: the drawing itself, begun already; beside it (or under it on a phone) something
			// else from the same evening: another drawing, a head, notes and doodles
			const other = DRAWN[(DRAWN.indexOf(kind) + 1 + (sg.n % 7)) % DRAWN.length];
			if (wide) {
				const dx = m.x0 + (pw >= DW + 70 ? 2 + r() * 8 : (pw - DW) / 2), dy = m.y0 + Math.max(0, (ph - DH) / 2 + (r() - 0.5) * 20);
				const box = drawing(kind, sg.visit, dx, dy, 0, 9);
				const rx = dx + DW + 6, rw = m.x1 - rx;
				if (rw >= 66) {
					if (sg.n % 3 === 0) its.push(base('face', face(), rx + (rw - 64) / 2, m.y0 + 6 + r() * 20, 6, 3, 64, 64));
					else scatter(2, 6, 2, [rx, m.y0, rw, ph * 0.5]);
					scatter(2, 8, 2, [rx, m.y0 + ph * 0.5, rw, ph * 0.5]);
					scrib(10, rx - 10, dy + DH * 0.5, 30, 14, 'arrow');
				}
				notesAt(sg.n % 2, 5);
				scrib(9, dx + 10, Math.min(m.y1 - 7, dy + DH + 2), DW - 20, 6, 'underline');
				void box; void other;
			} else {
				const dx = m.x0 + (pw - DW) / 2;
				drawing(kind, sg.visit, dx, m.y0 + 8, 0, 8);
				drawing(other, sg.visit + 1, dx, m.y0 + DH + 22, 4, 8);
				const y2 = m.y0 + DH * 2 + 34;
				if (m.y1 - y2 >= 64) { its.push(base('face', face(), dx + 4, y2, 9, 3, 64, 64)); scatter(2, 10, 1.5, [dx + 72, y2, pw - 80, m.y1 - y2]); }
				scrib(7, dx + 20, m.y0 + DH + 12, DW - 40, 6, 'underline');
			}
			if (sg.ch) { hlAt(m.y0 + ph * (0.3 + r() * 0.4), 2); hlAt(m.y0 + ph * (0.15 + r() * 0.7), 6, 8); }
			return its;
		}
		switch (kind) {
			case 'portrait': {
				const bx = wide ? m.x0 + 10 + r() * Math.max(0, pw * 0.45 - bigW) : cxp - bigW / 2, by = wide ? cyp - bigW / 2 : m.y0 + 20;
				its.push(base('big', v.bigs[(sg.visit + sg.n) % 8], bx, by, 0, 8, bigW, bigW));
				scrib(8, bx - 4, by - 4, bigW + 8, bigW + 8, 'ring'); scrib(10, bx + 10, by + bigW + 2, bigW - 20, 6, 'underline');
				notesAt(2, 5);
				if (wide) scatter(5, 4, 1.5, [bx + bigW + 8, m.y0, m.x1 - bx - bigW - 8, ph]); else scatter(4, 4, 1.5, [m.x0, by + bigW + 8, pw, m.y1 - by - bigW - 8]);
				if (sg.ch) hlAt(by + bigW * 0.55, 2, 16);
				break;
			}
			case 'heads': {
				// a study sheet: a few heads, each a new angle, drawn one after another
				const n = wide ? Math.min(4, Math.max(2, Math.floor(pw / 70))) : Math.min(5, Math.max(2, Math.floor(ph / 72))), sp = wide ? pw / n : ph / n;
				for (let k = 0; k < n; k++) { const fx = wide ? m.x0 + k * sp + (sp - 64) / 2 : cxp - 32 + (k % 2 ? 16 : -16), fy = wide ? cyp - 40 + (k % 2) * 12 : m.y0 + k * sp + (sp - 64) / 2; its.push(base('face', v.faces[(k + sg.n) % v.faces.length], fx, fy, k * 1.6, 2.5, 64, 64)); }
				scrib(n * 1.6 + 1, m.x0 + 4, wide ? cyp + 38 : m.y1 - 14, pw - 8, 8, 'wave');
				scatter(3, 3, 2, wide ? [m.x0, m.y0, pw, cyp - 44 - m.y0] : [m.x0, m.y0, pw, 30]);
				if (sg.ch) hlAt(wide ? cyp + 6 : m.y0 + ph * 0.5, 2);
				break;
			}
			case 'margins': {
				// the bored page: doodles all over, scribbles, a hatched box, the odd head
				its.push(base('face', face(), cxp - 32, cyp - 32, 0, 2, 64, 64));
				scatter(Math.round((pw * ph) / 1500), 0.5, 0.6, [m.x0, m.y0, pw, ph], [cxp - 32, cyp - 32, 64, 64]);
				scrib(3, m.x0 + 6, m.y1 - 30, 40, 24, 'hatch'); scrib(5, m.x1 - 50, m.y0 + 6, 40, 40, 'spiral'); notesAt(1, 6);
				break;
			}
			case 'collage': {
				// heads taped in, with notes, a cut-out of a drawing, a clip
				for (let k = 0; k < 3; k++) {
					const fx = wide ? m.x0 + 8 + k * (pw - 80) / 2 : m.x0 + 8 + (k % 2) * (pw - 80), fy = wide ? cyp - 36 + (k % 2 ? 14 : -14) : m.y0 + 8 + k * (ph - 80) / 2;
					its.push(base('face', face(), fx, fy, k * 2, 0.4, 64, 64));
					its.push(base('clip', (k + si) % 6, fx + 16, fy - 10, k * 2 + 0.2, 0.2, 32, 32));
				}
				notesAt(3, 2); scatter(4, 4, 1.5, [m.x0, m.y0, pw, ph]);
				break;
			}
			case 'map': {
				// a map of streets: roads drawn in, a river, blocks hatched, then a route marked to an X
				const roads: Pt[][] = [];
				for (let k = 0; k < 3; k++) { const y = m.y0 + ph * (0.2 + k * 0.3) + (r() - 0.5) * 16, pts: Pt[] = []; for (let x = m.x0; x <= m.x1; x += 12) pts.push([x, y + Math.sin(x * 0.03 + k) * 6]); roads.push(pts); line(pts, k * 0.8, 1.2); line(pts.map(([px, py]) => [px, py + 4] as Pt), k * 0.8 + 0.4, 1.2); }
				for (let k = 0; k < 2 + (wide ? 1 : 0); k++) { const x = m.x0 + pw * (0.2 + k * 0.33) + (r() - 0.5) * 20, pts: Pt[] = []; for (let y = m.y0; y <= m.y1; y += 12) pts.push([x + Math.sin(y * 0.04 + k) * 5, y]); line(pts, 2.4 + k * 0.6, 1.2); }
				const riv: Pt[] = []; for (let x = m.x0; x <= m.x1; x += 6) riv.push([x, m.y0 + ph * 0.55 + Math.sin(x * 0.05) * 10 + (x - m.x0) * 0.12]);
				line(riv, 4, 2, K.cyanD); line(riv.map(([px, py]) => [px, py + 5] as Pt), 4.6, 2, K.cyanD);
				for (let k = 0; k < 6; k++) scrib(5.5 + k * 0.5, m.x0 + 8 + r() * (pw - 40), m.y0 + 6 + r() * (ph - 30), 14 + r() * 14, 10 + r() * 8, 'hatch', K.g3);
				for (let k = 0; k < 3; k++) its.push(base('doodle', doodle(), m.x0 + r() * (pw - 32), m.y0 + r() * (ph - 32), 7 + k, 0.6, 32, 32));
				const route: Pt[] = []; let rx = m.x0 + 10, ry = m.y1 - 12; while (rx < m.x1 - 20) { route.push([rx, ry]); rx += 8 + r() * 10; ry = clamp(ry + (r() - 0.6) * 26, m.y0 + 10, m.y1 - 10); }
				line(route, 8, 5, K.red); scrib(13, route[route.length - 1][0] - 5, route[route.length - 1][1] - 5, 10, 10, 'cross', K.red);
				scrib(1, m.x1 - 26, m.y0 + 4, 20, 20, 'star', K.g2);
				if (sg.ch) hlAt(m.y0 + ph * 0.2, 3, 8);
				break;
			}
			case 'comic': {
				// comic panels: the frames ruled in, a picture in each (a crop of a drawing or a head), empty speech bubbles
				const n = wide ? clamp(v.panels, 2, 4) : 3, gap = 4;
				const pwid = wide ? (pw - gap * (n - 1)) / n : pw, phei = wide ? Math.min(ph - 4, 150) : (ph - gap * (n - 1)) / n;
				for (let k = 0; k < n; k++) {
					const px = wide ? m.x0 + k * (pwid + gap) : m.x0, py = wide ? m.y0 + (ph - phei) / 2 : m.y0 + k * (phei + gap), at = k * 2.4;
					line(rect(px, py, pwid, phei), at, 0.8);
					const subj = DRAWN[(sg.n + k * 3) % DRAWN.length];
					if ((k + sg.n) % 3 === 2 && pwid >= 66 && phei >= 70) its.push(base('face', face(), px + (pwid - 64) / 2, py + phei - 66, at + 0.6, 1.4, 64, 64));
					else { const cw = Math.min(DW, Math.floor(pwid - 4)), chh = Math.min(DH, Math.floor(phei - 4)); const di = (SUBJ[subj] ?? 0) * 4 + ((v.takes[SUBJ[subj] ?? 0] + k) % 4); its.push(base('draw', di, px + 2 + (pwid - 4 - cw) / 2, py + 2 + (phei - 4 - chh) / 2, at + 0.6, 1.8, cw, chh, { crop: [Math.floor(r() * (DW - cw + 1)), Math.floor(r() * (DH - chh + 1)), cw, chh], flip: false })); }
					// the bubble: an oval with a tail, squiggles where words would be
					const bw = Math.min(pwid - 12, 52), bh = 20, bx = px + 6 + r() * (pwid - bw - 12), by = py + 5;
					const oval: Pt[] = []; for (let aa = 0; aa <= TAU + 0.2; aa += 0.25) oval.push([bx + bw / 2 + Math.cos(aa) * bw / 2, by + bh / 2 + Math.sin(aa) * bh / 2]);
					oval.push([bx + bw * 0.4, by + bh + 6], [bx + bw * 0.3, by + bh - 1]);
					its.push(base('hl', 0, bx + 2, by + 2, at + 1.6, 0.3, bw - 4, bh - 4, { col: K.paper }));
					line(oval, at + 1.6, 0.6, K.g1);
					for (let q = 0; q < 2; q++) { const wy = by + 6 + q * 6, ww = bw * (0.6 - q * 0.15), pts: Pt[] = []; for (let x = 0; x < ww; x += 2) pts.push([bx + bw * 0.2 + x, wy + Math.sin(x * 0.7 + q) * 1.5]); line(pts, at + 2 + q * 0.3, 0.4, K.g2); }
				}
				if (sg.ch) hlAt(m.y1 - 12, 3, 6);
				break;
			}
			case 'list':
			default: {
				// a list: boxes and lines of squiggle, crossed out one by one on the beats, ticks in some boxes
				const rows = Math.max(4, Math.min(9, Math.floor((ph - 26) / 16))), lw = wide ? pw * 0.58 : pw - 12, lx = m.x0 + 6;
				const tl: Pt[] = []; for (let x = 0; x < lw * 0.5; x += 2) tl.push([lx + x, m.y0 + 8 + Math.sin(x * 0.5) * 2.5]); line(tl, 0, 0.8, K.g1); scrib(0.8, lx, m.y0 + 13, lw * 0.5, 4, 'underline');
				for (let k = 0; k < rows; k++) {
					const y = m.y0 + 24 + k * 16, at = 0.8 + k * 0.7, len = lw * (0.45 + r() * 0.45);
					line(rect(lx, y - 4, 7, 7), at, 0.3);
					const pts: Pt[] = []; for (let x = 0; x < len; x += 2) pts.push([lx + 12 + x, y + Math.sin(x * 0.55 + k) * 2 + (r() - 0.5)]); line(pts, at + 0.2, 0.6, K.g1);
					if (r() < 0.6) line(wob([[lx + 10, y], [lx + 14 + len, y - 1]], 1.5), at + 3 + r() * 4, 0.3, r() < 0.5 ? K.red : K.g1);
					if (r() < 0.4) line([[lx + 1, y - 1], [lx + 3, y + 2], [lx + 8, y - 6]], at + 2, 0.2, K.g1);
				}
				if (wide) { const dx = m.x0 + pw * 0.64; drawing(DRAWN[sg.n % DRAWN.length], sg.visit, Math.min(dx, m.x1 - DW), m.y1 - DH - 4, 1, 6); notesAt(1, 3); }
				else { scatter(3, 2, 1.5, [m.x0, m.y0 + 30 + rows * 16, pw, m.y1 - (m.y0 + 30 + rows * 16)]); }
				if (sg.ch) hlAt(m.y0 + 24 + Math.floor(r() * rows) * 16 - 5, 2, 9);
			}
		}
		return its;
	}

	// ---- the paper, drawn once per size
	let paperCv: HTMLCanvasElement | null = null, paperKey = '';
	function paper(W: number, H: number) {
		const key = `${W}x${H}`; if (paperCv && paperKey === key) return paperCv;
		const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d')!;
		const pr = rng(v.seed + 5);
		c.fillStyle = v.paper === 'kraft' ? K.g5 : K.paper; c.fillRect(0, 0, W, H);
		// the paper's tooth
		for (let i = 0; i < W * H * 0.006; i++) { c.fillStyle = pr() < 0.5 ? K.paper2 : v.paper === 'kraft' ? K.g4 : K.paper2; c.fillRect(Math.floor(pr() * W), Math.floor(pr() * H), 1, 1); }
		const side = W > H, m = margin(W, H);
		if (v.paper === 'graph') {
			for (let gx = m.x0; gx < W; gx += 8) { c.fillStyle = (gx - m.x0) % 32 === 0 ? K.cyanL : K.paper2; c.fillRect(gx, 0, 1, H); }
			for (let gy = m.y0; gy < H; gy += 8) { c.fillStyle = (gy - m.y0) % 32 === 0 ? K.cyanL : K.paper2; c.fillRect(0, gy, W, 1); }
		} else if (v.paper === 'lined') {
			for (let gy = m.y0 + 12; gy < H; gy += 10) { c.fillStyle = K.cyanL; c.fillRect(0, gy, W, 1); }
			c.fillStyle = K.pinkL; if (side) c.fillRect(m.x0 + 16, 0, 1, H); else c.fillRect(0, m.y0 + 4, W, 1);
		} else if (v.paper === 'dot') {
			for (let gx = m.x0; gx < W; gx += 8) for (let gy = m.y0; gy < H; gy += 8) { c.fillStyle = K.g5; c.fillRect(gx, gy, 1, 1); }
		} else if (v.paper === 'kraft') {
			for (let i = 0; i < 40; i++) { c.fillStyle = K.g4; c.fillRect(Math.floor(pr() * W), Math.floor(pr() * H), 1 + Math.floor(pr() * 3), 1); }
		}
		// a coffee ring on some songs
		if (v.ring) { const rx = W * (0.6 + pr() * 0.3), ry = H * (0.6 + pr() * 0.3), rr = 18 + pr() * 6; c.strokeStyle = K.g5; c.lineWidth = 2; c.beginPath(); c.arc(rx, ry, rr, 0.3, TAU - 0.2); c.stroke(); c.lineWidth = 1; c.strokeStyle = K.g4; c.beginPath(); c.arc(rx + 1, ry, rr - 1, 1.2, 4); c.stroke(); }
		// the binding: a wire spiral, stitches, or a torn pad edge
		c.fillStyle = K.g5;
		if (side) c.fillRect(0, 0, 3, H); else c.fillRect(0, 0, W, 3);
		const n = side ? Math.floor(H / 11) : Math.floor(W / 11);
		for (let k = 0; k < n; k++) {
			const p = 6 + k * 11;
			if (v.binding === 'spiral') {
				const [hx, hy] = side ? [10, p] : [p, 10];
				c.fillStyle = K.g2; c.fillRect(hx - 2, hy - 2, 4, 4); c.fillStyle = K.ink; c.fillRect(hx - 1, hy - 1, 2, 2);
				c.fillStyle = K.g3; if (side) { c.fillRect(0, hy - 3, hx, 2); c.fillStyle = K.g4; c.fillRect(0, hy - 3, hx - 3, 1); } else { c.fillRect(hx - 3, 0, 2, hy); c.fillStyle = K.g4; c.fillRect(hx - 3, 0, 1, hy - 3); }
			} else if (v.binding === 'stitch') { c.fillStyle = K.g3; if (side) c.fillRect(7, p, 1, 5); else c.fillRect(p, 7, 5, 1); }
			else { c.fillStyle = K.paper2; if (side) c.fillRect(0, p, 2 + (k % 3), 3); else c.fillRect(p, 0, 3, 2 + (k % 3)); }
		}
		paperCv = cv; paperKey = key; return cv;
	}

	// ---- drawing
	const DOT = { x: 0, y: 0, trail: [] as Pt[] };
	let lastSec = -1, turnAt = -9, oldCv: HTMLCanvasElement | null = null, lastBeatDot = -1, bursts: number[] = [];
	function plot(c: CanvasRenderingContext2D, s: Scrib, k: number, ox: number, oy: number, col: string, boil: number) {
		const n = Math.floor(s.n * clamp(k)); c.fillStyle = col;
		for (let i = 0; i < n; i++) { const j = Math.sin(i * 0.21 + boil * 2.4) > 0.6 ? 1 : 0; c.fillRect(ox + s.px[i * 2] + j * (boil % 2 ? 1 : 0), oy + s.px[i * 2 + 1] + j * (boil % 2 ? 0 : 1), 1, 1); }
		return n > 0 && n < s.n ? [ox + s.px[n * 2 - 2], oy + s.px[n * 2 - 1]] as Pt : null;
	}
	/** One item at this moment: not yet, being drawn (pencil at the line), drawn and boiling, being erased, or a ghost. */
	function item(g: WG, it: Item, beatIn: number, boil: number, alive: number, tip: { p: Pt | null; e: Pt | null }) {
		const { c, f } = g;
		const k = it.dur <= 0.3 ? (beatIn >= it.at ? 1 : 0) : clamp((beatIn - it.at) / it.dur);
		if (k <= 0) return;
		const ek = clamp((beatIn - it.erase) / 3);
		const bob = alive > 0 ? -Math.round(((Math.floor(f.beat) + it.hop) % 2 ? f.kick : 0) * 2 * alive) : 0;
		const pop = it.dur <= 0.3 ? 1 + 0.4 * clamp(1 - (beatIn - it.at) / 0.4) : 1;
		const X = it.x, Y = it.y + bob;
		if (it.kind === 'hl') {
			// a highlighter swiped across, ragged at the ends, wobbling on the kick
			const w = Math.round(it.w * k), wob = alive ? Math.round(Math.sin(f.beat * Math.PI) * alive) : 0;
			c.fillStyle = it.col; c.globalAlpha = 0.55; c.fillRect(X, Y + wob, w, it.h); c.fillRect(X + 2, Y + wob - 1, Math.max(0, w - 4), 1); c.globalAlpha = 1;
			if (k < 1) tip.p = [X + w, Y + it.h / 2];
			return;
		}
		if (it.kind === 'scrib' && it.sc) {
			if (ek >= 1) return;
			c.globalAlpha = 1 - ek; const e = plot(c, it.sc, k, X, Y, it.col === K.g1 && inkCol ? inkCol : it.col, boil); c.globalAlpha = 1;
			if (e) tip.p = e; if (ek > 0 && ek < 1) tip.e = [X + it.w / 2, Y + it.h / 2];
			return;
		}
		if (it.kind === 'draw') {
			// a drawing coming in stroke by stroke: the darkest lines first, swept across, the pencil where the new ones go
			const D0 = frame('draws', it.i); if (!D0) return;
			const D = inked(D0, 'draw') ?? D0, R = stagesOf(D, `${it.i}|${v.ink}`), [sx, sy, sw, sh] = it.crop ?? [0, 0, D.width, D.height];
			const st = k * STAGES, i0 = Math.floor(st), fr = st - i0;
			if (i0 > 0) c.drawImage(R.st[Math.min(STAGES, i0) - 1], sx, sy, sw, sh, X, Y, sw, sh);
			if (i0 < STAGES && fr > 0.02) {
				c.globalAlpha = fr; c.drawImage(R.st[i0], sx, sy, sw, sh, X, Y, sw, sh); c.globalAlpha = 1;
				const [tx, ty] = R.tips[i0]; tip.p = [X + clamp(tx - sx, 0, sw) + Math.sin(beatIn * 9) * 6, Y + clamp(ty - sy, 0, sh) + Math.cos(beatIn * 7) * 4];
			}
			// in a chorus the finished drawing shimmers: drawn again a pixel over on the off-beats, faintly
			if (alive > 0.5 && k >= 1 && Math.floor(f.beat) % 2) { c.globalAlpha = 0.3; c.drawImage(R.st[STAGES - 1], sx, sy, sw, sh, X + 1, Y, sw, sh); c.globalAlpha = 1; }
			return;
		}
		let im: Img | undefined, sil: Img | undefined;
		if (it.kind === 'face') { const fi = (v.faces.includes(it.i) ? it.i : v.faces[0]) + (alive > 0.5 && f.chorus ? Math.floor(f.bar) % 3 : 0); im = inked(frame('faces', (fi % 16) * 3 + boil), 'face'); sil = frame('faces_sil', fi % 16); }
		else if (it.kind === 'big') { im = inked(frame('bigs', it.i * 3 + boil), 'face'); sil = frame('bigs_sil', it.i); }
		else if (it.kind === 'doodle') im = inked(frame('doodles', it.i * 3 + boil), 'doodle');
		else if (it.kind === 'note') im = frame('notes', it.i);
		else if (it.kind === 'clip') im = frame('clips', it.i);
		if (!im) return;
		const w = im.width, h = im.height;
		const fl = it.kind === 'doodle' && alive > 0.5 && (Math.floor(f.beat) + it.hop) % 2 === 1 ? !it.flip : it.flip;
		if (ek >= 1) { if (it.kind === 'big' || it.kind === 'face') put(c, flat(im, K.g5), X, Y, it.flip, 0.5); return; }
		if (it.kind === 'note' || it.kind === 'clip') {
			// stuck on: slapped down when it arrives, its corner lifting on the kicks
			const lift = alive > 0 ? f.kick * 0.15 * alive : 0;
			spr(c, im, X + w / 2, Y, { ax: 0.5, ay: 0, s: pop, sy: pop * (1 - lift) });
			return;
		}
		// a solid sheet under heads so overlapping drawings stay apart
		if (sil && (it.kind === 'face' || it.kind === 'big') && alive > 0) put(c, flat(sil, v.paper === 'kraft' ? K.g5 : K.paper), X, Y, it.flip);
		if (k < 1) {
			// being drawn: revealed from the top, the pencil sweeping across the line it is on
			const rows = Math.round(h * k);
			c.save(); c.beginPath(); c.rect(X, Y, w, rows); c.clip(); put(c, im, X, Y, it.flip); c.restore();
			tip.p = [X + w * (0.15 + 0.7 * tri(beatIn * 2)), Y + rows];
			return;
		}
		const a2 = 1 - ek;
		if (pop !== 1) spr(c, im, X + w / 2, Y + h / 2, { ax: 0.5, ay: 0.5, s: pop, flip: fl, a: a2 });
		else put(c, im, X, Y, fl, a2);
		if (ek > 0) { put(c, flat(im, K.g5), X, Y, it.flip, ek * 0.5); tip.e = [X + w * (0.2 + 0.6 * tri(f.t * 3)), Y + h * (0.3 + 0.4 * tri(f.t * 1.3))]; }
	}
	/** The page as it stands `prog` (0..1) of the way through its time: everything on it laid down in order. */
	function drawPage(g: WG, si: number, prog: number, alive: number) {
		const { c, W, H, f } = g;
		c.drawImage(paper(W, H), 0, 0);
		const P = page(si, W, H), at = prog * P.end, boil = (f.chorus ? Math.floor(f.beat * 2) : Math.floor(f.beat)) % 3;
		const tip = { p: null as Pt | null, e: null as Pt | null };
		for (const it of P.its) if (it.kind === 'hl') item(g, it, at, boil, alive, tip);
		for (const it of P.its) if (it.kind !== 'hl' && it.kind !== 'note' && it.kind !== 'clip') item(g, it, at, boil, alive, tip);
		for (const it of P.its) if (it.kind === 'note' || it.kind === 'clip') item(g, it, at, boil, alive, tip);
		// the page number
		text(c, String(v.page0 + si), W - 8, H - 12, K.g3, 1, 1);
		return tip;
	}
	/** The cyan dot: the one thing on the page that is always moving. */
	function dot(g: WG, tip: Pt | null) {
		const { c, W, H, f } = g, m = margin(W, H), beat = Math.floor(f.beat);
		let tx = W * 0.5, ty = H * 0.5;
		const hopTo = (b: number) => [m.x0 + 10 + hash(b, 11) * (m.x1 - m.x0 - 20), m.y0 + 10 + hash(b, 12) * (m.y1 - m.y0 - 20)];
		if (v.dot === 'orbit') { const ang = f.beat * Math.PI / 4; tx = W / 2 + Math.cos(ang) * Math.min(W, H) * 0.42; ty = H / 2 + Math.sin(ang) * Math.min(W, H) * 0.36; }
		else if (v.dot === 'hop' || v.dot === 'trail') { const step = f.chorus ? beat : Math.floor(beat / 2), k = f.chorus ? f.beat % 1 : (f.beat / 2) % 1; const [ax, ay] = hopTo(step), [bx, by] = hopTo(step + 1), e = smooth(0, 0.6, k); tx = lerp(ax, bx, e); ty = lerp(ay, by, e) - Math.sin(e * Math.PI) * 14; }
		else { const px = (f.beat * 0.37) % 2, py = (f.beat * 0.23 + 0.5) % 2; tx = m.x0 + 6 + (m.x1 - m.x0 - 12) * (px < 1 ? px : 2 - px); ty = m.y0 + 6 + (m.y1 - m.y0 - 12) * (py < 1 ? py : 2 - py); }
		if (tip && !f.chorus && v.dot !== 'orbit') { tx = lerp(tx, tip[0] + 6, 0.5); ty = lerp(ty, tip[1] - 6, 0.5); }
		DOT.x = tx; DOT.y = ty;
		if (v.dot === 'trail' && beat !== lastBeatDot) { lastBeatDot = beat; DOT.trail.push([tx, ty]); if (DOT.trail.length > 24) DOT.trail.shift(); }
		if (v.dot === 'trail') DOT.trail.forEach(([qx, qy], i) => { if (i % 2) return; c.fillStyle = K.cyanL; c.fillRect(Math.round(qx), Math.round(qy), 1, 1); });
		const R = (f.chorus ? 5 + f.kick * 3 + (f.finale ? 2 : 0) : 3 + f.kick * 1.2) + f.drop * 6;
		c.fillStyle = K.cyanD; c.beginPath(); c.arc(tx, ty, R + 1, 0, TAU); c.fill();
		c.fillStyle = K.cyan; c.beginPath(); c.arc(tx, ty, R, 0, TAU); c.fill();
		c.fillStyle = K.cyanL; c.fillRect(Math.round(tx - R * 0.4), Math.round(ty - R * 0.5), Math.max(1, Math.round(R * 0.35)), 1);
	}
	function pencilAt(g: WG, p: Pt) {
		const P = frame('pencils', v.pencil); if (!P) return;
		const jig = Math.round(Math.sin(g.time * 30) * 0.6);
		spr(g.c, P, p[0] - 6 + jig, p[1] - 27, { ax: 0, ay: 0 });
	}
	function eraserAt(g: WG, p: Pt) {
		const E = frame('erasers', v.pencil); if (!E) return;
		const { c, f } = g;
		spr(c, E, p[0] + Math.sin(f.t * 22) * 4, p[1], { ax: 0.5, ay: 0.5 });
		particles(8, 91, f.t, 0.8, (i, age, r1, r2) => { c.fillStyle = r2 < 0.5 ? K.pinkL : K.g4; c.fillRect(Math.round(p[0] + (r1 - 0.5) * 30), Math.round(p[1] + 8 + age * 10), 1, 1); });
	}

	return {
		pal: tone,
		draw(g: WG) {
			const { c, W, H, f, post } = g;
			// a new page on the bar: keep the last picture to turn away
			const si = segAt(f.t), sg = segs[si];
			post.shot = sg.shot;
			if (si !== lastSec) {
				if (lastSec >= 0 && f.t > 0.3) { oldCv ??= document.createElement('canvas'); oldCv.width = W; oldCv.height = H; oldCv.getContext('2d')!.drawImage(c.canvas, 0, 0); turnAt = f.t; }
				lastSec = si;
			}
			// the page is begun when it turns up and finished before the next turn: drawn along with the beats
			const beatsIn = (f.t - sg.t0) / (f.spb || spbSong), span = Math.max(2, (sg.t1 - sg.t0) / (f.spb || spbSong));
			const prog = clamp(0.24 + 0.76 * beatsIn / Math.max(1.5, span * 0.8));
			const alive = f.chorus ? (f.finale ? 1.6 : 1) : f.runup;
			const tip = drawPage(g, si, prog, alive);
			// the run-up: the pencil hatches across the bottom of the page, faster and faster
			if (f.runup > 0 && !f.chorus) {
				const m = margin(W, H), y0 = m.y1 - 24, w = (m.x1 - m.x0) * f.runup;
				c.fillStyle = inkCol || K.g2;
				for (let xx = 0; xx < w; xx += 3) { const hgt = 10 + Math.round(hash(xx, Math.floor(f.beat * 2)) * 6); c.fillRect(Math.round(m.x0 + xx), y0 + 14 - hgt, 1, hgt); c.fillRect(Math.round(m.x0 + xx + 1), y0 + 14 - hgt + 1, 1, 2); }
				tip.p = [m.x0 + w, y0 + 6 + Math.sin(f.t * 40) * 3];
			}
			// in a chorus, things come off the page on the kicks: little marks spark out around the heads
			if (f.chorus) particles(f.finale ? 40 : 24, 97 + f.secI, f.t, f.spb * 2, (i, age, r1, r2) => { const ang = r1 * TAU, d = 10 + age * 30; c.fillStyle = i % 5 === 0 ? K.cyan : i % 7 === 0 ? K.pink : K.g2; const sx = W * (0.15 + r2 * 0.7) + Math.cos(ang) * d, sy = H * (0.2 + hash(i, 3) * 0.6) + Math.sin(ang) * d; if (age < 0.5) c.fillRect(Math.round(sx), Math.round(sy), age < 0.2 ? 2 : 1, 1); });
			dot(g, tip.p);
			// the drop: a ring of cyan opening out from the dot
			if (f.drop > 0.99) bursts.push(f.t);
			bursts = bursts.filter((b) => f.t - b < 1.2);
			for (const b of bursts) { const age = f.t - b, rr = age * Math.max(W, H) * 0.9; c.strokeStyle = K.cyan; c.lineWidth = Math.max(1, 4 * (1 - age)); c.beginPath(); c.arc(DOT.x, DOT.y, rr, 0, TAU); c.stroke(); c.strokeStyle = K.pinkL; c.lineWidth = 1; c.beginPath(); c.arc(DOT.x, DOT.y, rr * 0.7, 0, TAU); c.stroke(); }
			if (tip.e) eraserAt(g, tip.e); else if (tip.p) pencilAt(g, tip.p);
			// the old page turning away from the right
			const tk = (f.t - turnAt) / Math.min(0.7, Math.max(0.35, f.spb * 1.2));
			if (oldCv && tk >= 0 && tk < 1) {
				const e = smooth(0, 1, tk), fold = Math.round(W * (1 - e)), curl = Math.round(Math.sin(e * Math.PI) * W * 0.12);
				c.drawImage(oldCv, 0, 0, fold, H, 0, 0, fold, H);
				const sh = c.createLinearGradient(fold, 0, fold + 14, 0); sh.addColorStop(0, 'rgba(0,0,0,0.35)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = sh; c.fillRect(fold, 0, 14, H);
				const bk = c.createLinearGradient(fold - curl, 0, fold, 0); bk.addColorStop(0, K.paper2); bk.addColorStop(1, K.g5); c.fillStyle = bk; c.fillRect(fold - curl, 0, curl, H);
				c.fillStyle = K.g3; c.fillRect(fold - curl, 0, 1, H);
			}
			// the end: the notebook's cover closes over the page
			const close = smooth(f.d - 3.5, f.d - 0.8, f.t);
			if (close > 0) {
				const cw = Math.round(W * close);
				c.fillStyle = v.paper === 'kraft' ? K.g2 : K.g1; c.fillRect(W - cw, 0, cw, H); c.fillStyle = K.g3; c.fillRect(W - cw, 0, 1, H);
				for (let i = 0; i < 30; i++) { c.fillStyle = K.g2; c.fillRect(Math.round(W - cw + hash(i, 1) * cw), Math.round(hash(i, 2) * H), 2, 1); }
				if (cw > W * 0.5) {
					const cx2 = W - cw + cw / 2, lw = Math.min(70, W * 0.4), lh = 34;
					c.fillStyle = K.paper; c.fillRect(Math.round(cx2 - lw / 2), Math.round(H / 2 - lh / 2), Math.round(lw), lh); c.fillStyle = K.g4; c.fillRect(Math.round(cx2 - lw / 2 + 4), Math.round(H / 2 + 2), Math.round(lw - 8), 1); c.fillRect(Math.round(cx2 - lw / 2 + 4), Math.round(H / 2 + 8), Math.round(lw - 8), 1);
					c.fillStyle = K.cyan; c.beginPath(); c.arc(cx2 + lw / 2 - 10, H / 2 - lh / 2 + 9, 5, 0, TAU); c.fill();
					spr(c, frame('clips', 3), cx2 - lw / 2 + 4, H / 2 - lh / 2 - 6, { ax: 0.5, ay: 0.5 });
					spr(c, frame('notes', v.notes[0]), cx2 + lw / 2 + 4, H / 2 + lh / 2 - 4, { ax: 0.5, ay: 0 });
				}
			}
			// post: a soft flash of cyan on the drop, pink on the last; the finale's bars change the ink of the highlighters
			if (f.drop > 0) post.flash = [f.finale ? K.pinkL : K.cyanL, f.drop * f.drop * f.drop * 0.35];
			if (f.chorus) post.zoom = 1 + f.barKick * 0.012 + (f.finale ? f.kick * 0.006 : 0);
			if (f.runup > 0 && !f.chorus) post.zoom = 1 + f.runup * 0.03;
			if (f.alt) post.dither = 0.16;
			post.fade = Math.max(f.t < 1 ? 1 - f.t : 0, smooth(f.d - 0.8, f.d, f.t));
			post.crt = 0.35; post.dither = post.dither > 0.1 ? post.dither : 0.06;
			if (f.finale) { const hl = v.hls[Math.floor(f.bar) % v.hls.length]; glow(c, W / 2, H / 2, Math.max(W, H) * 0.6, hl, 0.04 + f.barKick * 0.06); }
		},
	};
}

const world: WorldDef = {
	id: 'sketch', pal: PAL, short: 180,
	anim: {
		draws: ['draws.png', -160],
		faces: ['faces.png', 48], faces_sil: ['faces_sil.png', 16], bigs: ['bigs.png', 24], bigs_sil: ['bigs_sil.png', 8], doodles: ['doodles.png', -32],
		notes: ['notes.png', 20], pencils: ['pencils.png', 4], erasers: ['erasers.png', 3], clips: ['clips.png', 6],
	},
	create,
};
export default world;
