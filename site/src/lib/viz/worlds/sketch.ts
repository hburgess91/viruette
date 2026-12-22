// DEMOS: the notebook. A spiral-bound notebook on the desk while a demo plays: pencil heads drawn and redrawn, lines
// "boiling" (each drawing has three hand-traced frames, swapped on the beat, so it shimmers like hand-drawn animation),
// a cyan dot that won't sit still, sticky notes, margin doodles and abstract scribbles. Never any words: the only marks
// are pictures, scribbles and page numbers.
//
// Every section is a new page, turned on the section change. Intros start on a blank page and the first head is drawn
// in, the pencil riding the line. Verses are study sheets (a big head, a row of heads, a bored margin, a taped-in
// collage); bridges get rubbed out; the run-up hatches the page faster and faster; choruses bring the drawings to
// life and fill the page (a wall of heads bobbing on the beat, highlighter swiped across on the bars, doodles popping
// in, the dot grown big); the drop lands with a ring of cyan; the last chorus changes colour on every bar; the
// notebook closes at the end.
//
// Demos come from every era of the band, so each song is coloured by its era (meta.g picks the record's palette),
// then given its own version (see `version`): the paper, the ink, which heads and doodles, the highlighters, how
// the dot moves, the note colours, the page layouts.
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
	// densify to single pixels
	const out: number[] = [];
	for (let i = 1; i < pts.length; i++) {
		const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
		for (let k = 0; k < n; k++) { const x = Math.round(x0 + (x1 - x0) * k / n), y = Math.round(y0 + (y1 - y0) * k / n); const L = out.length; if (L >= 2 && out[L - 2] === x && out[L - 1] === y) continue; out.push(x, y); }
	}
	return { px: Int16Array.from(out), n: out.length / 2, w, h };
}

interface Item {
	kind: 'face' | 'big' | 'doodle' | 'note' | 'scrib' | 'clip' | 'hl';
	i: number; x: number; y: number; at: number; dur: number; erase: number; flip: boolean; col: string; sc?: Scrib; w: number; h: number; hop: number;
}

function version(n: number, sessions: boolean) {
	const r = rng(n * 6271 + 7), pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
	const shuffle = <T,>(xs: T[]) => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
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
		verses: shuffle(['portrait', 'study', 'margins', 'collage']),
		chorus: shuffle(['grid', 'big', 'burst']),
		binding: pick(['spiral', 'spiral', 'stitch', 'pad'] as const),
		ring: r() < 0.4, pencil: Math.floor(r() * 4), page0: 3 + Math.floor(r() * 40),
		scribs: shuffle(['spiral', 'wave', 'zigzag', 'loops', 'hatch', 'arrow', 'star', 'ring', 'underline', 'spiral'] as ScribK[]),
		seed: Math.floor(r() * 1e6),
	};
}

function create(x: Ctx) {
	const { anim, a, meta } = x, g0 = meta?.g ?? null;
	const era = g0 ? (eraOf(g0) ?? 'sketch') : 'tape', sessions = !!g0 && /sessions/i.test(g0);
	const v = version(x.variant, sessions);
	const tone = grade(TONES[era] ?? PAL, v.grade);
	const isCh = (k: string) => k === 'chorus' || k === 'peak';
	const chs = a.s.map((s, i) => [s, i] as const).filter(([s]) => isCh(s[2]));
	const beatsAt = (t: number) => t / (60 / (a.bpm || 120));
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

	// ---- the pages: one per section, laid out once
	let verseN = 0;
	const layouts = a.s.map(([, , kind], i) => {
		if (isCh(kind)) return 'chorus:' + v.chorus[chs.findIndex(([, j]) => j === i) % v.chorus.length];
		if (kind === 'intro' || (i === 0 && !isCh(kind))) return 'intro';
		if (kind === 'outro') return 'outro';
		if (kind === 'bridge') return 'erase';
		return v.verses[verseN++ % v.verses.length];
	});
	const pages = new Map<string, Item[]>();
	/** Long sections turn to a fresh page every 16 bars; the layout moves on with them. */
	const PAGE_BEATS = 64;
	function layoutOf(secI: number, sub: number) {
		const k = layouts[secI] ?? 'margins';
		if (!sub) return k;
		if (k.startsWith('chorus:')) return 'chorus:' + v.chorus[(v.chorus.indexOf(k.slice(7)) + sub) % v.chorus.length];
		if (k === 'erase' || k === 'outro') return k;
		const i = v.verses.indexOf(k);
		return v.verses[((i < 0 ? 0 : i) + sub) % v.verses.length];
	}
	function page(secI: number, sub: number, W: number, H: number): Item[] {
		const key = `${secI}.${sub}:${W}x${H}`; let p = pages.get(key); if (p) return p;
		p = layout(layoutOf(secI, sub), secI * 7 + sub, W, H); pages.set(key, p); return p;
	}
	const margin = (W: number, H: number) => ({ x0: W > H ? 22 : 8, y0: W > H ? 8 : 22, x1: W - 6, y1: H - 6 });
	function layout(kind: string, secI: number, W: number, H: number): Item[] {
		const r = rng(v.seed + secI * 101 + W), its: Item[] = [], m = margin(W, H), pw = m.x1 - m.x0, ph = m.y1 - m.y0;
		const base = (k: Item['kind'], i: number, x0: number, y0: number, at: number, dur: number, w: number, h: number, extra: Partial<Item> = {}): Item => ({ kind: k, i, x: Math.round(x0), y: Math.round(y0), at, dur, erase: 1e9, flip: r() < 0.3, col: K.g1, w, h, hop: Math.floor(r() * 4), ...extra });
		const face = () => v.faces[Math.floor(r() * v.faces.length)], doodle = () => v.doodles[Math.floor(r() * v.doodles.length)];
		const scrib = (at: number, x0: number, y0: number, w: number, h: number, k?: ScribK) => { const sk = k ?? v.scribs[Math.floor(r() * v.scribs.length)]; its.push(base('scrib', 0, x0, y0, at, 2 + r() * 3, w, h, { sc: scribble(sk, w, h, r), col: r() < 0.25 ? K.cyanD : K.g1 })); };
		const notesAt = (n: number, at0: number) => { for (let k = 0; k < n; k++) { const corner = k % 4; its.push(base('note', v.notes[(k + secI) % v.notes.length], corner % 2 ? m.x1 - 34 - r() * 10 : m.x0 + r() * 14, corner < 2 ? m.y0 + r() * 12 : m.y1 - 34 - r() * 10, at0 + k * 4, 0.3, 32, 32)); } };
		const scatter = (n: number, at0: number, every: number, avoid?: [number, number, number, number]) => {
			for (let k = 0; k < n; k++) {
				let x0 = 0, y0 = 0;
				for (let tries = 0; tries < 8; tries++) { x0 = m.x0 + r() * (pw - 32); y0 = m.y0 + r() * (ph - 32); if (!avoid || x0 + 32 < avoid[0] || x0 > avoid[0] + avoid[2] || y0 + 32 < avoid[1] || y0 > avoid[1] + avoid[3]) break; }
				if (r() < 0.7) its.push(base('doodle', doodle(), x0, y0, at0 + k * every, 1 + r(), 32, 32));
				else scrib(at0 + k * every, x0, y0, 16 + r() * 30, 8 + r() * 20);
			}
		};
		const bigW = 128, cxp = m.x0 + pw / 2, cyp = m.y0 + ph / 2;
		switch (kind) {
			case 'intro': {
				// a blank page: one head drawn in slowly, a scribble or two after
				const bx = W > H ? m.x0 + pw * 0.35 - bigW / 2 : cxp - bigW / 2, by = W > H ? cyp - bigW / 2 + 4 : m.y0 + ph * 0.3 - bigW / 2;
				its.push(base('big', v.bigs[0], bx, by, 2, 16, bigW, bigW));
				scrib(20, bx + bigW + 6, by + 30, 40, 26, 'arrow'); scatter(6, 22, 3, [bx, by, bigW, bigW]);
				break;
			}
			case 'portrait': {
				const bx = W > H ? m.x0 + 10 + r() * (pw * 0.45 - bigW) : cxp - bigW / 2, by = W > H ? cyp - bigW / 2 : m.y0 + 20;
				its.push(base('big', v.bigs[(secI + 1) % 8], bx, by, 0.5, 8, bigW, bigW));
				scrib(9, bx - 4, by - 4, bigW + 8, bigW + 8, 'ring'); scrib(12, bx + 10, by + bigW + 2, bigW - 20, 6, 'underline');
				notesAt(2, 6); scatter(8, 10, 3, [bx, by, bigW, bigW]);
				break;
			}
			case 'study': {
				// a row (or column) of heads, each a new angle, drawn one after another
				const n = W > H ? Math.max(2, Math.floor(pw / 66)) : Math.max(2, Math.floor(ph / 70)), sp = W > H ? pw / n : ph / n;
				for (let k = 0; k < n; k++) { const fx = W > H ? m.x0 + k * sp + (sp - 64) / 2 : cxp - 32 + (k % 2 ? 14 : -14), fy = W > H ? cyp - 40 + (k % 2) * 8 : m.y0 + k * sp + (sp - 64) / 2; its.push(base('face', v.faces[(k + secI) % v.faces.length], fx, fy, 1 + k * 4, 3, 64, 64)); }
				scrib(4 * n + 2, m.x0 + 4, W > H ? cyp + 34 : m.y1 - 14, pw - 8, 8, 'wave'); scatter(5, 6, 5);
				break;
			}
			case 'margins': {
				// the bored page: doodles all over, scribbles, a hatched box, the odd head
				scatter(Math.round((pw * ph) / 1400), 0.5, 1.5);
				its.push(base('face', face(), cxp - 32, cyp - 32, 6, 4, 64, 64));
				scrib(3, m.x0 + 6, m.y1 - 30, 40, 24, 'hatch'); scrib(14, m.x1 - 50, m.y0 + 6, 40, 40, 'spiral'); notesAt(1, 20);
				break;
			}
			case 'collage': {
				// heads taped in, with notes and a doodle or two
				const n = W > H ? 3 : 3;
				for (let k = 0; k < n; k++) {
					const fx = W > H ? m.x0 + 8 + k * (pw - 80) / (n - 1) : m.x0 + 8 + (k % 2) * (pw - 80), fy = W > H ? cyp - 36 + (k % 2 ? 10 : -10) : m.y0 + 8 + k * (ph - 80) / (n - 1);
					its.push(base('face', face(), fx, fy, 1 + k * 6, 0.4, 64, 64));
					its.push(base('clip', (k + secI) % 6, fx + 16, fy - 10, 1.2 + k * 6, 0.2, 32, 32));
				}
				notesAt(3, 4); scatter(4, 8, 4);
				break;
			}
			case 'erase': {
				// a page being rubbed out: what was drawn goes, leaving its ghost, and a few marks come back
				const bx = cxp - bigW / 2, by = cyp - bigW / 2 - (W > H ? 0 : 20);
				its.push(base('big', v.bigs[(secI + 3) % 8], bx, by, -1, 0.1, bigW, bigW, { erase: 4 }));
				scatter(6, -1, 0, [bx, by, bigW, bigW]); its.forEach((it, k) => { if (it.kind !== 'big') { it.erase = 8 + k * 2; it.dur = 0.1; } });
				scrib(14, bx + 10, by + 40, bigW - 20, 22, 'loops'); scrib(22, cxp - 20, by + bigW + 6, 40, 6, 'underline');
				break;
			}
			case 'outro': {
				its.push(base('big', v.bigs[(secI + 5) % 8], cxp - bigW / 2, cyp - bigW / 2, 0.5, 6, bigW, bigW));
				scatter(8, 4, 2, [cxp - bigW / 2, cyp - bigW / 2, bigW, bigW]); notesAt(2, 2);
				break;
			}
			default: {
				const ck = kind.split(':')[1];
				if (ck === 'grid') {
					// a wall of heads, stamped in fast from the drop
					const cs = 60, cols = Math.max(1, Math.floor(pw / cs)), rows = Math.max(1, Math.floor(ph / cs)), ox = m.x0 + (pw - cols * cs) / 2, oy = m.y0 + (ph - rows * cs) / 2;
					for (let rr = 0; rr < rows; rr++) its.push(base('hl', 0, m.x0, oy + rr * cs + 26, 4 + rr * 4, 1, pw, 12, { col: v.hls[rr % v.hls.length] }));
					for (let k = 0; k < rows * cols; k++) its.push(base('face', v.faces[k % v.faces.length], ox + (k % cols) * cs - 2, oy + Math.floor(k / cols) * cs - 4, k * 0.25, 0.25, 64, 64));
					// doodles only in the strips the wall of heads leaves free
					for (let k = 0; k < 8; k++) { const side = k % 2, top = W > H; const dx = top ? m.x0 + (k / 8) * (pw - 32) : side ? m.x0 : m.x1 - 32, dy = top ? (side ? m.y0 - 4 : m.y1 - 30) : m.y0 + (k / 8) * (ph - 32); if ((top && oy - m.y0 < 20) || (!top && ox - m.x0 < 20)) break; its.push(base('doodle', doodle(), dx, dy, 8 + k * 2, 0.3, 32, 32)); }
				} else if (ck === 'big') {
					const bx = cxp - bigW / 2, by = cyp - bigW / 2;
					its.push(base('hl', 0, m.x0, by + bigW * 0.55, 4, 1, pw, 16, { col: v.hls[0] }));
					its.push(base('big', v.bigs[(secI + 2) % 8], bx, by, 0, 0.5, bigW, bigW));
					for (let k = 0; k < 12; k++) { const ang = (k / 12) * TAU, rx = Math.min(pw, ph * 1.8) * 0.46, ry = ph * 0.42; its.push(base('doodle', v.doodles[k % v.doodles.length], cxp + Math.cos(ang) * rx - 16, cyp + Math.sin(ang) * ry - 16, 1 + k * 0.5, 0.5, 32, 32)); }
					notesAt(4, 2);
				} else {
					// a burst: doodles flung out from the middle, a head at the centre, scribbles radiating
					its.push(base('face', v.faces[secI % v.faces.length], cxp - 32, cyp - 32, 0, 0.3, 64, 64));
					for (let k = 0; k < 22; k++) { const ang = r() * TAU, d = 40 + r() * Math.max(pw, ph) * 0.5; its.push(base('doodle', doodle(), clamp(cxp + Math.cos(ang) * d - 16, m.x0, m.x1 - 32), clamp(cyp + Math.sin(ang) * d * 0.7 - 16, m.y0, m.y1 - 32), 0.5 + k * 0.5, 0.3, 32, 32)); }
					for (let k = 0; k < 6; k++) scrib(2 + k * 3, m.x0 + r() * (pw - 40), m.y0 + r() * (ph - 20), 20 + r() * 30, 10 + r() * 14);
					its.push(base('hl', 0, m.x0, m.y1 - 22, 6, 1, pw, 10, { col: v.hls[v.hls.length - 1] }));
				}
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
	let lastSec = -1, turnAt = -9, oldCv: HTMLCanvasElement | null = null, pageNo = v.page0, lastBeatDot = -1, bursts: number[] = [];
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
	function drawPage(g: WG, secI: number, sub: number, beatIn: number, alive: number) {
		const { c, W, H, f } = g;
		c.drawImage(paper(W, H), 0, 0);
		const its = page(secI, sub, W, H), boil = (f.chorus ? Math.floor(f.beat * 2) : Math.floor(f.beat)) % 3;
		const tip = { p: null as Pt | null, e: null as Pt | null };
		for (const it of its) if (it.kind === 'hl') item(g, it, beatIn, boil, alive, tip);
		for (const it of its) if (it.kind !== 'hl' && it.kind !== 'note' && it.kind !== 'clip') item(g, it, beatIn, boil, alive, tip);
		for (const it of its) if (it.kind === 'note' || it.kind === 'clip') item(g, it, beatIn, boil, alive, tip);
		// the page number
		text(c, String(pageNo), W - 8, H - 12, K.g3, 1, 1);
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
			// a new section turns the page: keep the last picture to turn away
			const sec = a.s[f.secI], secBeat = sec ? beatsAt(f.t - sec[0]) : f.beat;
			const sub = f.kind === 'outro' ? 0 : Math.floor(secBeat / PAGE_BEATS), beatIn = secBeat - sub * PAGE_BEATS, pk = f.secI * 100 + sub;
			if (pk !== lastSec) {
				if (lastSec >= 0 && f.t > 0.3) { oldCv ??= document.createElement('canvas'); oldCv.width = W; oldCv.height = H; oldCv.getContext('2d')!.drawImage(c.canvas, 0, 0); turnAt = f.t; pageNo++; }
				lastSec = pk;
			}
			const alive = f.chorus ? (f.finale ? 1.6 : 1) : f.runup;
			const tip = drawPage(g, f.secI, sub, beatIn, alive);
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
		faces: ['faces.png', 48], faces_sil: ['faces_sil.png', 16], bigs: ['bigs.png', 24], bigs_sil: ['bigs_sil.png', 8], doodles: ['doodles.png', -32],
		notes: ['notes.png', 20], pencils: ['pencils.png', 4], erasers: ['erasers.png', 3], clips: ['clips.png', 6],
	},
	create,
};
export default world;
