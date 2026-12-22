// The looks. Each draws the whole small picture for one frame from what the music is doing (g.f) and what the
// song brings with it (its artwork, photographs of the band from around then, a palette taken from the sleeve).
// Eighties: a vector phosphor tube, teletext, a demoscene plasma. Nineties: a screensaver, a tape on a VCR,
// a camcorder viewfinder. Indie: a photocopied zine, 16mm film.
// Nothing flashes faster than the bar line; the beat moves things, it does not strobe them.
import type { G } from './engine.ts';
import { text, textWidth, glyph } from './font.ts';

export interface Look { crt: number; draw(g: G): void }

// ---------- helpers ----------
const rgb = (h: string) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgba = (h: string, a: number) => { const [r, g, b] = rgb(h); return `rgba(${r},${g},${b},${a})`; };
const lum = (h: string) => { const [r, g, b] = rgb(h); return 0.3 * r + 0.59 * g + 0.11 * b; };
const chroma = (h: string) => { const c = rgb(h); return Math.max(...c) - Math.min(...c); };
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const minD = (g: G) => Math.min(g.W, g.H);
/** The palette's liveliest colour, or a fallback when the sleeve is black and white. */
const accent = (g: G, fallback: string) => { const c = [...g.pal].sort((a, b) => chroma(b) - chroma(a))[0]; return c && chroma(c) > 60 ? c : fallback; };
const pool = (g: G, photosFirst = false) => { const p = g.pics, a = g.art ? [g.art] : []; const all = photosFirst ? [...p, ...a] : [...a, ...p]; return all.length ? all : []; };
/** Draw an image to fill the picture, zoomed and nudged. */
function cover(c: CanvasRenderingContext2D, img: HTMLImageElement | HTMLCanvasElement, W: number, H: number, zoom = 1, ox = 0, oy = 0) {
	const iw = img.width, ih = img.height, s = Math.max(W / iw, H / ih) * zoom, w = iw * s, h = ih * s;
	c.drawImage(img, Math.round((W - w) / 2 + ox), Math.round((H - h) / 2 + oy), Math.round(w), Math.round(h));
}
const clock = (t: number) => { const s = Math.max(0, Math.floor(t)); return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
/** The song's name, for the first seconds of a song, in the look's own type. */
function card(g: G, colour: string, shadow = '#000') {
	const { f, c, W, H } = g; if (f.t > 6 || !g.meta.t) return;
	const k = textWidth(g.meta.t, 2) < W - 16 ? 2 : 1, y = Math.round(H * 0.72);
	text(c, g.meta.t, W / 2 + 1, y + 1, shadow, k, 0.5); text(c, g.meta.t, W / 2, y, colour, k, 0.5);
	if (g.meta.g && g.meta.g !== g.meta.t) { text(c, g.meta.g, W / 2 + 1, y + 7 * k + 5, shadow, 1, 0.5); text(c, g.meta.g, W / 2, y + 7 * k + 4, colour, 1, 0.5); }
}
/** One image separated for two inks, dithered: shadows for black, mid-tones for the second ink. Cached while shown. */
function toner(g: G, img: HTMLImageElement, key: string): [HTMLCanvasElement, HTMLCanvasElement] {
	const s = g.s; if (s.tonerKey === key && s.toner) return s.toner;
	const { W, H } = g, mk = () => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; return cv; };
	const dark = mk(), mid = mk(), x = dark.getContext('2d', { willReadFrequently: true })!; cover(x, img, W, H, 1.04);
	const d = x.getImageData(0, 0, W, H), p = d.data, m = new ImageData(W, H), q = m.data, B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
	const ls = new Float32Array(W * H); for (let i = 0; i < ls.length; i++) ls[i] = 0.3 * p[i * 4] + 0.59 * p[i * 4 + 1] + 0.11 * p[i * 4 + 2];
	const sorted = Array.from(ls).sort((a, b) => a - b), lo = sorted[Math.floor(ls.length * 0.03)], hi = sorted[Math.floor(ls.length * 0.97)];
	for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
		const i = y * W + xx, l = Math.min(1, Math.max(0, (ls[i] - lo) / Math.max(1, hi - lo))), th = (B[(y % 4) * 4 + (xx % 4)] + 0.5) / 16;
		const ink = l < 0.45 && Math.pow(l / 0.45, 0.9) < th, inkM = !ink && l < 0.8 && (l - 0.2) / 0.6 < th;
		p[i * 4] = p[i * 4 + 1] = p[i * 4 + 2] = 0; p[i * 4 + 3] = ink ? 255 : 0;
		q[i * 4 + 3] = inkM ? 255 : 0;
	}
	x.putImageData(d, 0, 0); mid.getContext('2d')!.putImageData(m, 0, 0);
	s.toner = [dark, mid]; s.tonerKey = key; return s.toner;
}
function tinted(g: G, src: HTMLCanvasElement | HTMLImageElement, colour: string, slot: string) {
	const s = g.s, k = `${slot}:${colour}:${src.width}x${src.height}:${s.tonerKey ?? ''}`;
	if (s[slot + 'K'] === k) return s[slot] as HTMLCanvasElement;
	const cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height;
	const x = cv.getContext('2d')!; x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = colour; x.fillRect(0, 0, cv.width, cv.height);
	s[slot] = cv; s[slot + 'K'] = k; return cv;
}

// ---------- eighties ----------
const SHAPES: number[][][] = [
	// cube
	[[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]],
	// octahedron
	[[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]],
	// tetrahedron
	[[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]],
];
const EDGES: number[][][] = [
	[[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]],
	[[0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [1, 3], [1, 4], [1, 5], [2, 4], [2, 5], [3, 4], [3, 5]],
	[[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]],
];
/** A vector monitor: rings rushing out of the dark, a wire shape turning in them. Green for verses, amber for choruses. */
const tube: Look = {
	crt: 0.95,
	draw(g) {
		const { c, W, H, f, s } = g, D = minD(g), col = f.chorus ? '#ffb347' : '#6dff8f';
		c.fillStyle = `rgba(0,5,2,${0.34 - 0.14 * f.energy})`; c.fillRect(0, 0, W, H);
		s.z = ((s.z ?? 0) + f.dt * (0.25 + f.energy * 1.4) * (f.bpm / 120)) % 1;
		s.r = (s.r ?? 0) + f.dt * (0.4 + f.energy);
		c.globalCompositeOperation = 'lighter'; c.lineWidth = 1;
		const cx = W / 2 + Math.sin(g.time * 0.4) * D * 0.06, cy = H / 2 + Math.cos(g.time * 0.3) * D * 0.05, N = 9, sides = f.chorus ? 6 : 4;
		for (let i = 0; i < N; i++) {
			const z = ((i + s.z * 1) / N) % 1, r = (D * 0.12) / (1.05 - z) ** 1.6, a = Math.min(1, z * 1.6) * (1 - z * 0.3);
			c.strokeStyle = rgba(col, a * (0.35 + 0.5 * f.energy)); c.beginPath();
			for (let k = 0; k <= sides; k++) { const ang = (k / sides) * Math.PI * 2 + f.beat * 0.25 * (f.alt ? -1 : 1) + z; const x = cx + Math.cos(ang) * r, y = cy + Math.sin(ang) * r; k ? c.lineTo(x, y) : c.moveTo(x, y); }
			c.stroke();
		}
		if (!f.alt) {
			const which = f.secI % 3, V = SHAPES[which], E = EDGES[which], sc = D * (0.17 + 0.07 * f.kick + 0.05 * f.energy);
			const ax = s.r * 0.9, ay = s.r * 1.3 + f.beat * 0.1, P = V.map(([x, y, z]) => {
				let y1 = y * Math.cos(ax) - z * Math.sin(ax), z1 = y * Math.sin(ax) + z * Math.cos(ax);
				const x2 = x * Math.cos(ay) + z1 * Math.sin(ay), z2 = -x * Math.sin(ay) + z1 * Math.cos(ay), p = 3 / (3.4 + z2);
				return [cx + x2 * sc * p, cy + y1 * sc * p];
			});
			c.strokeStyle = rgba(col, 0.95); c.beginPath(); for (const [a, b] of E) { c.moveTo(P[a][0], P[a][1]); c.lineTo(P[b][0], P[b][1]); } c.stroke();
		} else {
			// in a bridge the shape gives way to a trace
			c.strokeStyle = rgba(col, 0.9); c.beginPath();
			for (let x = 0; x <= W; x += 2) { const y = cy + Math.sin(x * 0.09 + g.time * 4) * Math.sin(x * 0.013 + f.beat) * D * 0.25 * (0.3 + f.energy); x ? c.lineTo(x, y) : c.moveTo(x, y); }
			c.stroke();
		}
		c.globalCompositeOperation = 'source-over';
		if (g.meta.t) text(c, g.meta.t, W / 2, H - 11, rgba(col, 0.75), 1, 0.5);
	},
};

const TT = ['#000000', '#ff2020', '#20ff20', '#ffff20', '#2040ff', '#ff20ff', '#20ffff', '#ffffff'];
/** A teletext page about the song: header, a double-height title, a block-graphic meter, a ticker. */
const teletext: Look = {
	crt: 0.7,
	draw(g) {
		const { c, W, f, s } = g; let H = g.H;
		c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
		c.translate(0, 5); H -= 10;
		const barN = Math.floor(f.bar);
		text(c, 'P' + (100 + (Math.abs(barN) % 8)), 6, 2, TT[7]);
		text(c, 'VIRUETTE', 33, 2, TT[3 + (Math.abs(barN) % 2) * 3]);
		const tm = `${String(Math.floor(f.t / 60)).padStart(2, '0')}:${String(Math.floor(f.t) % 60).padStart(2, '0')}`;
		text(c, tm, W - 6, 2, TT[6], 1, 1);
		// title on a coloured band, double height where it fits
		const title = g.meta.t || 'VIRUETTE', k = textWidth(title, 2) <= W - 8 ? 2 : 1, bandH = 7 * k + 6;
		c.fillStyle = TT[4]; c.fillRect(0, 12, W, bandH);
		text(c, title, 4, 15, TT[3], k);
		// the meter: blocks of two by three, like teletext graphics
		const top = 12 + bandH + 6, bottom = H - 14, cols = Math.floor((W - 6) / 6), rows = Math.floor((bottom - top) / 3);
		s.lv ??= [];
		for (let i = 0; i < cols; i++) {
			const want = Math.max(0, Math.min(1, f.energy * (0.55 + 0.5 * hash(i * 7.3 + Math.floor(f.beat * 2) * 0.37)) + f.kick * 0.25 * hash(i + 3)));
			s.lv[i] = (s.lv[i] ?? 0) + (want - (s.lv[i] ?? 0)) * Math.min(1, f.dt * 10);
			const n = Math.round(s.lv[i] * rows);
			for (let r = 0; r < n; r++) {
				const y = bottom - (r + 1) * 3, frac = r / rows;
				c.fillStyle = f.alt ? TT[5 + (r % 2)] : frac > 0.8 ? TT[1] : frac > 0.55 ? TT[3] : TT[2];
				c.fillRect(3 + i * 6, y, 5, 2);
			}
		}
		// ticker
		c.fillStyle = TT[1]; c.fillRect(0, H - 11, W, 11);
		const tick = `   ${g.meta.g ?? 'VIRUETTE'}${g.meta.y ? ' ' + g.meta.y : ''}  ${Math.round(f.bpm)} BPM  ${f.kind.toUpperCase()}  `;
		const tw = textWidth(tick) + 6; s.x = ((s.x ?? 0) + f.dt * 30) % tw;
		for (let x = -s.x; x < W; x += tw) text(c, tick, x, H - 9, TT[7]);
	},
};

/** A demo from the scene: a plasma cycling through the sleeve's colours, copper bars, a sine scroller. */
const demo: Look = {
	crt: 0.55,
	draw(g) {
		const { c, W, H, f, s } = g;
		const pw = Math.ceil(W / 2), ph = Math.ceil(H / 2);
		if (!s.buf || s.buf.width !== pw || s.buf.height !== ph) { s.buf = document.createElement('canvas'); s.buf.width = pw; s.buf.height = ph; s.img = s.buf.getContext('2d').createImageData(pw, ph); s.lut = null; }
		if (!s.lut) {
			// sixty-four colours through the sleeve's palette (or warm ones when the sleeve has none)
			const lively = g.pal.filter((p) => chroma(p) > 50);
			const stops = (lively.length >= 2 ? [g.pal[0], ...lively, g.pal[5], lively[0]] : ['#120806', '#7a1f14', '#e0662a', '#f6c453', '#fbf3dc', '#2a6f6a', '#120806']).map(rgb);
			s.lut = new Uint8Array(64 * 3);
			for (let i = 0; i < 64; i++) { const p = (i / 64) * (stops.length - 1), a = Math.floor(p), t = p - a, A = stops[a], B = stops[Math.min(stops.length - 1, a + 1)]; for (let k = 0; k < 3; k++) s.lut[i * 3 + k] = A[k] + (B[k] - A[k]) * t; }
		}
		s.cyc = (s.cyc ?? 0) + f.dt * (6 + f.energy * 30) + f.kick * 0.6;
		const T = g.time * (0.6 + f.energy), d = s.img.data, L = s.lut;
		for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
			const v = f.alt
				? Math.sin(Math.hypot(x - pw / 2, y - ph / 2) * 0.22 - T * 2) + Math.sin(Math.atan2(y - ph / 2, x - pw / 2) * 4 + T)
				: Math.sin(x * 0.09 + T) + Math.sin(y * 0.11 - T * 1.3) + Math.sin((x + y) * 0.06 + T * 0.7) + Math.sin(Math.hypot(x - pw / 2 + Math.sin(T) * 20, y - ph / 2) * 0.12);
			const i = (Math.floor((v + 4) * 8 + s.cyc) & 63) * 3, o = (y * pw + x) * 4;
			d[o] = L[i]; d[o + 1] = L[i + 1]; d[o + 2] = L[i + 2]; d[o + 3] = 255;
		}
		s.buf.getContext('2d').putImageData(s.img, 0, 0);
		c.imageSmoothingEnabled = false; c.drawImage(s.buf, 0, 0, pw * 2, ph * 2);
		// copper bars
		const bars = f.chorus ? 5 : 3, ac = accent(g, '#e0662a');
		for (let i = 0; i < bars; i++) {
			const y = H * 0.42 + Math.sin(g.time * 1.6 + i * 0.7) * H * 0.22 - f.kick * 6 * (i % 2 ? 1 : -1);
			const col = i % 2 ? ac : g.pal[4] ?? '#f6c453';
			const gr = c.createLinearGradient(0, y - 4, 0, y + 4); gr.addColorStop(0, rgba(col, 0)); gr.addColorStop(0.5, col); gr.addColorStop(1, rgba(col, 0));
			c.fillStyle = gr; c.fillRect(0, Math.round(y - 4), W, 9);
		}
		// scroller
		const msg = `VIRUETTE   ${g.meta.t}   ${g.meta.g && g.meta.g !== g.meta.t ? g.meta.g + '   ' : ''}${g.meta.y ?? ''}   `, k = H >= 140 ? 2 : 1, cw = 6 * k;
		s.sx = ((s.sx ?? 0) + f.dt * 38 * (f.bpm / 120)) % (msg.length * cw);
		const baseY = H * 0.78;
		for (let i = 0; i < msg.length + Math.ceil(W / cw) + 1; i++) {
			const x = i * cw - s.sx; if (x < -cw || x > W) continue;
			const ch = msg[i % msg.length], y = baseY + Math.sin(g.time * 3 + x * 0.06) * 6 * (0.4 + f.energy) - f.kick * 2;
			const rows = glyph(ch);
			for (let r = 0; r < 7; r++) for (let b = 0; b < 5; b++) if (rows[r] & (16 >> b)) {
				c.fillStyle = '#000'; c.fillRect(Math.round(x + b * k) + 1, Math.round(y + r * k) + 1, k, k);
				c.fillStyle = r < 3 ? '#fff' : '#f6c453'; c.fillRect(Math.round(x + b * k), Math.round(y + r * k), k, k);
			}
		}
		if (g.logo && f.chorus) { const lw = Math.min(W * 0.6, 150), lh = lw * (g.logo.height / g.logo.width); c.drawImage(g.logo, Math.round(W / 2 - lw / 2), Math.round(8 + Math.abs(Math.sin(f.beat * Math.PI)) * -4 + 4), Math.round(lw), Math.round(lh)); }
	},
};

// ---------- nineties ----------
/** A screensaver: stars rushing past, two polygons trailing lines, the band's name bouncing off the edges. */
const saver: Look = {
	crt: 0.5,
	draw(g) {
		const { c, W, H, f, s } = g, D = minD(g);
		c.fillStyle = `rgba(0,0,0,${f.chorus ? 0.5 : 0.22})`; c.fillRect(0, 0, W, H);
		s.stars ??= Array.from({ length: 140 }, (_, i) => ({ x: hash(i) * 2 - 1, y: hash(i + 99) * 2 - 1, z: hash(i + 7) }));
		const sp = (0.08 + f.energy * 0.9 + f.kick * 0.5) * (f.chorus ? 1.8 : 0.8) * f.dt;
		c.strokeStyle = '#fff';
		for (const st of s.stars) {
			const px = W / 2 + (st.x / st.z) * D * 0.5, py = H / 2 + (st.y / st.z) * D * 0.5;
			st.z -= sp; if (st.z <= 0.03) { st.z = 1; st.x = Math.random() * 2 - 1; st.y = Math.random() * 2 - 1; continue; }
			const nx = W / 2 + (st.x / st.z) * D * 0.5, ny = H / 2 + (st.y / st.z) * D * 0.5;
			c.globalAlpha = Math.min(1, (1 - st.z) * 1.4); c.beginPath(); c.moveTo(px, py); c.lineTo(nx, ny); c.stroke();
		}
		c.globalAlpha = 1;
		// two polygons, each corner bouncing on its own
		const cols = [accent(g, '#3fd0ff'), g.pal[4] ?? '#ffd166'];
		s.polys ??= [0, 1].map((p) => Array.from({ length: 4 }, (_, i) => ({ x: hash(p * 9 + i) * W, y: hash(p * 9 + i + 4) * H, vx: (hash(i + p) - 0.5) * 60, vy: (hash(i * 3 + p) - 0.5) * 60 })));
		s.trail ??= [[], []];
		s.polys.forEach((pts: any[], p: number) => {
			for (const q of pts) { const k = (0.6 + f.energy * 1.6) * f.dt; q.x += q.vx * k; q.y += q.vy * k; if (q.x < 0 || q.x > W) q.vx *= -1; if (q.y < 0 || q.y > H) q.vy *= -1; q.x = Math.max(0, Math.min(W, q.x)); q.y = Math.max(0, Math.min(H, q.y)); }
			s.trail[p].unshift(pts.map((q) => [q.x, q.y])); s.trail[p].length = Math.min(s.trail[p].length, 7);
			s.trail[p].forEach((pp: number[][], i: number) => { c.strokeStyle = rgba(cols[p], (1 - i / 7) * (f.chorus ? 0.5 : 0.9)); c.beginPath(); pp.forEach(([x, y], j) => (j ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.stroke(); });
		});
		// the name, bouncing; each wall it meets gives it a new colour
		if (g.logo) {
			const lw = Math.round(Math.min(W * 0.45, 110)), lh = Math.round(lw * (g.logo.height / g.logo.width));
			s.l ??= { x: W * 0.2, y: H * 0.3, vx: 1, vy: 1, n: 0 };
			const v = (18 + f.energy * 22) * (f.bpm / 120) * f.dt; s.l.x += s.l.vx * v; s.l.y += s.l.vy * v;
			if (s.l.x < 0 || s.l.x + lw > W) { s.l.vx *= -1; s.l.n++; s.l.x = Math.max(0, Math.min(W - lw, s.l.x)); }
			if (s.l.y < 0 || s.l.y + lh > H) { s.l.vy *= -1; s.l.n++; s.l.y = Math.max(0, Math.min(H - lh, s.l.y)); }
			const hue = [g.pal[5] ?? '#fff', cols[0], cols[1], '#ffffff'][s.l.n % 4];
			c.drawImage(tinted(g, g.logo, hue, 'logo'), Math.round(s.l.x), Math.round(s.l.y), lw, lh);
		}
		card(g, '#fff');
	},
};

/** A tape on a VCR: the artwork and the band in turn, tracking trouble, the on-screen display. */
const vhs: Look = {
	crt: 0.75,
	draw(g) {
		const { c, W, H, f, s } = g, P = pool(g, true);
		c.fillStyle = '#05070a'; c.fillRect(0, 0, W, H);
		if (P.length) {
			const per = f.chorus ? 1 : 2, i = Math.floor(Math.max(0, f.bar) / per), img = P[((i % P.length) + P.length) % P.length];
			const z = 1.08 + 0.04 * Math.sin(g.time * 0.2 + i) + f.kick * (f.chorus ? 0.04 : 0.015);
			cover(c, img, W, H, z, Math.sin(g.time * 0.13 + i) * 6, Math.cos(g.time * 0.11 + i) * 4);
		}
		// warm, worn colour
		c.globalCompositeOperation = 'soft-light'; c.fillStyle = rgba(accent(g, '#d96b3b'), 0.35); c.fillRect(0, 0, W, H);
		c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(10,14,30,0.12)'; c.fillRect(0, 0, W, H);
		// the tracking band rolls down, rows above it slip sideways
		s.ty = ((s.ty ?? H * 0.3) + f.dt * (8 + f.energy * 20)) % (H + 20);
		const ty = Math.round(s.ty) - 10;
		for (let y = Math.max(0, ty - 12); y < Math.min(H, ty); y += 2) { const off = Math.round((hash(y + Math.floor(g.time * 20)) - 0.5) * 6 * (1 + f.hit * 2)); c.drawImage(c.canvas, 0, y, W, 2, off, y, W, 2); }
		for (let y = Math.max(0, ty); y < Math.min(H, ty + 4); y++) for (let x = 0; x < W; x += 2) if (hash(x * 3.1 + y * 7.7 + g.time * 60) > 0.55) { c.fillStyle = `rgba(255,255,255,${0.3 + hash(x + y) * 0.5})`; c.fillRect(x, y, 2, 1); }
		// head switching at the foot of the picture
		for (let y = H - 4; y < H; y++) c.drawImage(c.canvas, 0, y, W, 1, Math.round((hash(y + g.time * 30) - 0.3) * 8), y, W, 1);
		// on-screen display
		const sh = (str: string, x: number, y: number, a = 0) => { text(c, str, x + 1, y + 1, 'rgba(0,0,0,0.6)', 1, a); text(c, str, x, y, '#f4f4f4', 1, a); };
		sh('PLAY >', 6, 6);
		sh('SP', 6, H - 14); sh(clock(f.t), W - 6, H - 14, 1);
		if (f.change > 0.2 && f.secI > 0) sh('TRACKING', W / 2, H / 2 - 3, 0.5);
		card(g, '#f4f4f4');
	},
};

/** A camcorder's viewfinder: the band, hand-held, punching in on the beat. */
const camcorder: Look = {
	crt: 0.45,
	draw(g) {
		const { c, W, H, f } = g, P = pool(g, true);
		c.fillStyle = '#0b0b0b'; c.fillRect(0, 0, W, H);
		if (P.length) {
			const per = f.chorus ? 1 : 2, i = Math.floor(Math.max(0, f.bar) / per), img = P[((i % P.length) + P.length) % P.length];
			const shake = 1 + f.energy * 2.5, ox = (Math.sin(g.time * 1.7) + Math.sin(g.time * 3.1) * 0.5) * shake, oy = (Math.cos(g.time * 1.3) + Math.sin(g.time * 2.3) * 0.5) * shake;
			cover(c, img, W, H, 1.12 + f.kick * (f.chorus ? 0.09 : 0.04) + (f.alt ? 0.2 : 0), ox, oy);
		}
		c.fillStyle = 'rgba(20,30,20,0.12)'; c.fillRect(0, 0, W, H);
		// viewfinder
		const m = 7, L = 9; c.fillStyle = '#f2f2f2';
		for (const [x, y, dx, dy] of [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]]) { c.fillRect(Math.min(x, x + dx * L), y, L, 1); c.fillRect(x, Math.min(y, y + dy * L), 1, L); }
		if (Math.floor(f.beat / 2) % 2 === 0 || !f.playing) { c.fillStyle = '#ff3030'; c.fillRect(m + 4, m + 4, 5, 5); }
		text(c, 'REC', m + 12, m + 3, '#f2f2f2');
		c.strokeStyle = '#f2f2f2'; c.strokeRect(W - m - 18.5, m + 3.5, 13, 6); c.fillRect(W - m - 5, m + 5, 2, 3);
		for (let i = 0; i < 3; i++) c.fillRect(W - m - 17 + i * 4, m + 5, 3, 3);
		if (g.meta.y) text(c, g.meta.y, m + 4, H - m - 10, '#f2f2f2');
		text(c, clock(f.t).slice(2), W - m - 4, H - m - 10, '#f2f2f2', 1, 1);
		card(g, '#f2f2f2');
	},
};

// ---------- indie ----------
/** A photocopied zine: two inks out of register, toner dust, the song's name cut from different pages. */
const xerox: Look = {
	crt: 0.22,
	draw(g) {
		const { c, W, H, f, s } = g, P = pool(g);
		const paper = '#efe7d4', ink = '#1b1814', second = accent(g, ['#ff4f9a', '#2d5bff', '#ff6b2c'][(g.meta.t.length) % 3]);
		c.fillStyle = paper; c.fillRect(0, 0, W, H);
		if (P.length) {
			const i = Math.floor(Math.max(0, f.bar) / 2), img = P[((i % P.length) + P.length) % P.length];
			const [t, tm] = toner(g, img, `${i % P.length}:${W}x${H}`);
			const mis = 2 + f.kick * (f.chorus ? 5 : 2), dir = Math.floor(f.beat) % 2 ? 1 : -1;
			c.globalCompositeOperation = 'multiply';
			if (f.chorus) {
				// cut-up: strips of the page, each pushed by the beat
				const sw = Math.ceil(W / 7), ink2 = tinted(g, tm, second, 'ink2');
				for (let k = 0; k < 7; k++) { const dy = Math.round(Math.sin(f.beat * Math.PI + k) * 6 * f.kick + (k % 2 ? 3 : -3) * f.energy); c.drawImage(ink2, k * sw, 0, sw, H, k * sw + mis, dy + mis * dir, sw, H); c.drawImage(tinted(g, t, ink, 'ink1'), k * sw, 0, sw, H, k * sw, dy, sw, H); }
			} else {
				c.drawImage(tinted(g, tm, second, 'ink2'), Math.round(mis * dir), Math.round(mis * 0.6));
				c.drawImage(tinted(g, t, ink, 'ink1'), 0, 0);
			}
			c.globalCompositeOperation = 'source-over';
		}
		// toner dust and a streak from the glass
		for (let k = 0; k < 40; k++) { c.fillStyle = rgba(ink, 0.25 + hash(k) * 0.5); c.fillRect(Math.floor(hash(k + Math.floor(g.time * 6)) * W), Math.floor(hash(k * 5.3 + Math.floor(g.time * 6)) * H), 1, 1); }
		const sx = Math.floor(hash(Math.floor(f.bar)) * W); c.fillStyle = rgba(ink, 0.18); c.fillRect(sx, 0, 1, H);
		// the name, letter by letter, from different pages
		const title = (g.meta.t || 'VIRUETTE').toUpperCase(), k = W > 200 && textWidth(title, 2) < W * 0.8 ? 2 : 1;
		const lw = 6 * k + 3, maxPer = Math.max(4, Math.floor((W - 12) / lw)), lines: string[] = [];
		for (const word of title.split(' ')) { const last = lines[lines.length - 1]; if (last !== undefined && (last + ' ' + word).length <= maxPer) lines[lines.length - 1] = last + ' ' + word; else lines.push(word.slice(0, maxPer)); }
		const seed = Math.floor(f.bar), baseY = H - lines.length * (7 * k + 6) - 8;
		lines.forEach((line, li) => {
			const x0 = Math.round((W - line.length * lw) / 2);
			[...line].forEach((ch, j) => {
				if (ch === ' ') return;
				const r = hash(seed * 31 + li * 7 + j), x = x0 + j * lw + Math.round((hash(r * 9) - 0.5) * 2), y = baseY + li * (7 * k + 6) + Math.round((r - 0.5) * 3);
				const bg = r < 0.4 ? ink : r < 0.7 ? second : paper, fg = bg === paper ? ink : paper;
				c.fillStyle = bg; c.fillRect(x - 1, y - 2, 5 * k + 3, 7 * k + 4);
				if (bg === paper) { c.strokeStyle = ink; c.strokeRect(x - 0.5, y - 1.5, 5 * k + 2, 7 * k + 3); }
				text(c, ch, x + 0.5, y, fg, k);
			});
		});
	},
};

/** 16mm film: warm grade, weave in the gate, grain and dust, light leaking in at the edge. Two exposures in a chorus. */
const film: Look = {
	crt: 0.18,
	draw(g) {
		const { c, W, H, f } = g, P = pool(g, true);
		c.fillStyle = '#120b07'; c.fillRect(0, 0, W, H);
		const weaveY = Math.sin(g.time * 11) * 0.7 + (hash(Math.floor(g.time * 24)) - 0.5) * 0.8, weaveX = Math.sin(g.time * 7) * 0.4;
		if (P.length) {
			const i = Math.floor(Math.max(0, f.bar) / (f.chorus ? 2 : 4)), img = P[((i % P.length) + P.length) % P.length];
			cover(c, img, W, H, 1.06 + Math.sin(g.time * 0.1) * 0.02, weaveX, weaveY);
			if (f.chorus && P.length > 1) {
				const other = P[(i + 1) % P.length], fade = 0.25 + 0.25 * Math.sin(f.bar * Math.PI * 0.5);
				c.globalCompositeOperation = 'screen'; c.globalAlpha = fade + 0.1 * f.kick; cover(c, other, W, H, 1.2, -weaveX * 3 + Math.sin(g.time * 0.3) * 8, weaveY); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
			}
		}
		c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgba(255,214,160,0.55)'; c.fillRect(0, 0, W, H);
		c.globalCompositeOperation = 'screen'; c.fillStyle = 'rgba(40,24,14,0.35)'; c.fillRect(0, 0, W, H);
		// light leaking in
		const lx = W * (0.85 + 0.15 * Math.sin(g.time * 0.23)), ly = H * (0.2 + 0.3 * Math.sin(g.time * 0.17)), lr = Math.max(W, H) * (0.5 + 0.2 * f.energy);
		const leak = c.createRadialGradient(lx, ly, 0, lx, ly, lr); leak.addColorStop(0, `rgba(255,96,40,${0.2 + f.energy * 0.35 + f.barKick * 0.15})`); leak.addColorStop(1, 'rgba(255,96,40,0)');
		c.fillStyle = leak; c.fillRect(0, 0, W, H);
		c.globalCompositeOperation = 'source-over';
		c.fillStyle = `rgba(0,0,0,${0.03 + hash(Math.floor(g.time * 24)) * 0.05})`; c.fillRect(0, 0, W, H);
		// grain, dust, the odd scratch
		const fr = Math.floor(g.time * 24);
		for (let k = 0; k < 260; k++) { const v = hash(k * 1.7 + fr * 13.1); c.fillStyle = v > 0.5 ? `rgba(255,240,220,${(v - 0.5) * 0.3})` : `rgba(0,0,0,${(0.5 - v) * 0.35})`; c.fillRect(Math.floor(hash(k + fr) * W), Math.floor(hash(k * 3.3 + fr) * H), 1, 1); }
		if (hash(fr * 0.37) > 0.85) { c.fillStyle = 'rgba(20,10,5,0.7)'; c.fillRect(Math.floor(hash(fr) * W), Math.floor(hash(fr + 1) * H), 2, 1 + Math.floor(hash(fr + 2) * 2)); }
		if (hash(Math.floor(g.time * 3)) > 0.6) { c.fillStyle = 'rgba(255,245,230,0.25)'; c.fillRect(Math.floor(hash(Math.floor(g.time * 3) + 5) * W), 0, 1, H); }
		card(g, '#fbf1e0', 'rgba(0,0,0,0.5)');
	},
};

export const LOOKS: Record<string, Look> = { tube, teletext, demo, saver, vhs, camcorder, xerox, film };
