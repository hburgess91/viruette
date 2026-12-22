// What every world draws with: sprites by phase, dissolving loops, glows, beams, particles, tinted copies.
// Everything is drawn on a small canvas at whole-pixel positions; the engine then holds the frame to the world's palette.
export type Img = HTMLImageElement | HTMLCanvasElement;
export type Frames = Img[];
export const TAU = Math.PI * 2;
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (a: number, b: number, x: number) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
/** 0..1..0 over each whole number. */
export const tri = (x: number) => 1 - Math.abs(((x % 1) + 1) % 1 * 2 - 1);
export const hash = (a: number, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
export function rng(seed: number) {
	let a = seed >>> 0;
	return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const hex = (h: string): [number, number, number] => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const rgba = (h: string, a = 1) => { const [r, g, b] = hex(h); return `rgba(${r},${g},${b},${a})`; };

export interface SprOpts { ax?: number; ay?: number; flip?: boolean; a?: number; s?: number; sx?: number; sy?: number; rot?: number; add?: boolean; snap?: boolean }
/** One image, anchored (default: centre-bottom), at whole pixels unless rotated or scaled. */
export function spr(c: CanvasRenderingContext2D, im: Img | undefined | null, x: number, y: number, o: SprOpts = {}) {
	if (!im || !im.width) return;
	const sx = (o.sx ?? o.s ?? 1) * (o.flip ? -1 : 1), sy = o.sy ?? o.s ?? 1, w = im.width, h = im.height;
	const ax = o.ax ?? 0.5, ay = o.ay ?? 1, a = o.a ?? 1;
	if (a <= 0.004) return;
	c.save();
	if (a < 1) c.globalAlpha = a;
	if (o.add) c.globalCompositeOperation = 'lighter';
	const snap = o.snap ?? !o.rot;
	c.translate(snap ? Math.round(x) : x, snap ? Math.round(y) : y);
	if (o.rot) c.rotate(o.rot);
	if (sx !== 1 || sy !== 1) c.scale(sx, sy);
	c.drawImage(im, -Math.round(w * ax), -Math.round(h * ay));
	c.restore();
}
/** The frame a loop shows at a phase (whole numbers = one full loop). */
export const frameAt = (fr: Frames | undefined, phase: number) => (fr && fr.length ? fr[((Math.floor(phase * fr.length) % fr.length) + fr.length) % fr.length] : undefined);
export function loop(c: CanvasRenderingContext2D, fr: Frames | undefined, phase: number, x: number, y: number, o: SprOpts = {}) { spr(c, frameAt(fr, phase), x, y, o); }
/** A slow loop: each frame dissolves into the next, so the body stays solid and only what changes moves. */
export function morph(c: CanvasRenderingContext2D, fr: Frames | undefined, phase: number, x: number, y: number, o: SprOpts = {}) {
	if (!fr || !fr.length) return;
	const p = ((phase % 1) + 1) % 1 * fr.length, i = Math.floor(p), k = p - i;
	spr(c, fr[i], x, y, o);
	if (k > 0.02) spr(c, fr[(i + 1) % fr.length], x, y, { ...o, a: (o.a ?? 1) * k });
}

const glows = new Map<string, HTMLCanvasElement>();
/** A soft light, added. Cached per colour. */
export function glow(c: CanvasRenderingContext2D, x: number, y: number, r: number, col: string, a = 1) {
	if (a <= 0.004 || r < 0.5) return;
	let g = glows.get(col);
	if (!g) {
		g = document.createElement('canvas'); g.width = g.height = 64;
		const x2 = g.getContext('2d')!, gr = x2.createRadialGradient(32, 32, 0, 32, 32, 32);
		gr.addColorStop(0, rgba(col, 1)); gr.addColorStop(0.35, rgba(col, 0.45)); gr.addColorStop(1, rgba(col, 0));
		x2.fillStyle = gr; x2.fillRect(0, 0, 64, 64); glows.set(col, g);
	}
	c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, a);
	c.drawImage(g, x - r, y - r, r * 2, r * 2); c.restore();
}
/** A cone of light from (x, y) at an angle (0 = straight down). */
export function beam(c: CanvasRenderingContext2D, x: number, y: number, ang: number, len: number, wid: number, col: string, a = 1) {
	if (a <= 0.004) return;
	c.save(); c.translate(x, y); c.rotate(ang); c.globalCompositeOperation = 'lighter';
	const gr = c.createLinearGradient(0, 0, 0, len); gr.addColorStop(0, rgba(col, a)); gr.addColorStop(1, rgba(col, 0));
	c.fillStyle = gr; c.beginPath(); c.moveTo(-1.5, 0); c.lineTo(1.5, 0); c.lineTo(wid / 2, len); c.lineTo(-wid / 2, len); c.closePath(); c.fill(); c.restore();
}
/** n particles that are each born, live `life` seconds and are reborn somewhere else; fn gets age 0..1 and three steady randoms. */
export function particles(n: number, seed: number, t: number, life: number, fn: (i: number, age: number, r1: number, r2: number, r3: number) => void) {
	for (let i = 0; i < n; i++) {
		const off = hash(i, seed) * life, k = (t + off) / life, gen = Math.floor(k), age = k - gen;
		fn(i, age, hash(i * 7 + gen, seed + 1), hash(i * 13 + gen, seed + 2), hash(i * 3 + gen * 5, seed + 3));
	}
}
const tints = new WeakMap<object, Map<string, HTMLCanvasElement>>();
/** The image in one flat colour (its shape kept), for silhouettes, flashes and shadows. */
export function flat(im: Img, col: string) {
	let m = tints.get(im); if (!m) tints.set(im, (m = new Map()));
	let t = m.get(col);
	if (!t) {
		t = document.createElement('canvas'); t.width = im.width; t.height = im.height;
		const x = t.getContext('2d')!; x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, t.width, t.height);
		m.set(col, t);
	}
	return t;
}
/** A backdrop drawn with the camera's top-left at (cx, cy) in backdrop pixels, clamped so it always fills the view. */
export function pan(c: CanvasRenderingContext2D, im: Img | undefined, cx: number, cy: number, W: number, H: number, s = 1) {
	if (!im) return { x: 0, y: 0, s };
	const w = im.width * s, h = im.height * s;
	if (w < W || h < H) s *= Math.max(W / w, H / h);
	const x = Math.round(clamp(cx, 0, im.width * s - W)), y = Math.round(clamp(cy, 0, im.height * s - H));
	c.drawImage(im, -x, -y, im.width * s, im.height * s);
	return { x, y, s };
}
/** Where the camera's top-left must be for a point of the backdrop to sit at (fx, fy) of the view (0..1). */
export const aim = (px: number, py: number, W: number, H: number, fx = 0.5, fy = 0.5) => [px - W * fx, py - H * fy] as const;
/** Horizontal lines of pixel text are drawn by font.ts; this is a dithered rectangle for night skies and shadows. */
export function dither(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, col: string, k: number) {
	if (k <= 0) return; if (k >= 1) { c.fillStyle = col; c.fillRect(x, y, w, h); return; }
	const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
	c.fillStyle = col;
	for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) if ((B[((y + yy) & 3) * 4 + ((x + xx) & 3)] + 0.5) / 16 < k) c.fillRect(x + xx, y + yy, 1, 1);
}
