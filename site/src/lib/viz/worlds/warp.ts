// WARP: a 90s noise-rock video made on a photocopier. The song's own name set in huge pixel letters, photocopied
// until the toner breaks up, bent and wrenched on every beat and blown to pieces when the chorus lands; a molar on a
// thread, an x-ray of a jaw that bites on the kick, a wall of junk-shop televisions, kids dancing in a basement, the
// copier's light bar sweeping out a fresh copy every bar. Hard cuts on the bar lines, red misregistered ink.
//
// Every song gets its own version (see `version`): the ink and paper (xerox grey, blueprint, acid, riso pink,
// bruise, newsprint, heat), the letterforms (block, bold, stencil, hollow, ransom-note cut-outs), how the letters
// bend (waves, shear, melting, squash, ripple), how they break (burst, falling, slicing apart, imploding first),
// what the paper is (copier grey, black, red, a halftone sunburst), the order of the shots, and the film stock.
// The demos and early takes of a song are shot as home movies: a camcorder on a basement tape, PLAY in the corner,
// the date the tape says, tracking noise, a hand holding it.
import type { WorldDef, WG, Ctx } from '../world.ts';
import { clamp, glow, hash, lerp, smooth, spr, TAU, particles, rng, flat, type Img } from '../kit.ts';
import { text, textWidth, glyph } from '../font.ts';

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
// the television wall (tvs.png): the screens, found by tools/worlds/warp_prep.py (two halves of one screen merged)
const SCREENS: [number, number, number, number][] = [[299, 51, 344, 87], [56, 105, 122, 159], [169, 83, 251, 149], [297, 114, 355, 163], [395, 116, 416, 159], [58, 188, 109, 232], [210, 186, 251, 218], [421, 190, 459, 223], [132, 202, 175, 239], [342, 205, 386, 240], [48, 260, 101, 311], [133, 268, 173, 311], [209, 244, 287, 308], [334, 265, 389, 312], [428, 259, 477, 303], [51, 343, 135, 409], [193, 344, 288, 421], [348, 345, 443, 422]];
const JAW = { w: 234, bite: 77 };
type Shot = 'title' | 'tooth' | 'xray' | 'tvs' | 'kids' | 'copier';
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const ORDERS: Shot[][] = [
	['title', 'tooth', 'title', 'xray', 'title', 'copier'],
	['title', 'tvs', 'title', 'kids', 'title', 'tooth'],
	['title', 'xray', 'tvs', 'title', 'copier', 'kids'],
	['title', 'copier', 'title', 'tooth', 'kids', 'tvs'],
	['title', 'kids', 'xray', 'title', 'tvs', 'tooth'],
];

/** The song's own copy run, chosen once from its number. */
function version(n: number, demo: boolean) {
	const r = rng(n * 7919 + 61), pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
	return {
		// (the ink is the same whether or not the song turns out to be a demo: the palette is set before we know)
		tone: pick(['xerox', 'xerox', 'blueprint', 'acid', 'riso', 'bruise', 'news', 'heat', 'vhs']),
		letter: demo ? pick(['ransom', 'ransom', 'block', 'hollow'] as const) : pick(['block', 'bold', 'stencil', 'hollow', 'ransom'] as const),
		warp: pick(['bend', 'shear', 'melt', 'squash', 'ripple'] as const),
		shatter: pick(['burst', 'fall', 'slice', 'implode'] as const),
		paper: pick(['copier', 'copier', 'black', 'red', 'rays'] as const),
		layout: pick(['stack', 'stack', 'line'] as const),
		order: demo ? (['title', 'tvs', 'kids', 'title', 'tvs', 'kids'] as Shot[]) : pick(ORDERS),
		misreg: r() < 0.7, negative: r() < 0.5,
		stock: demo ? 'vhs' : pick(['xerox', 'xerox', 'film'] as const),
		screens: pick(['letters', 'mixed', 'tooth'] as const),
		kidsN: 3 + Math.floor(r() * 3), date: [Math.floor(r() * 12), 1 + Math.floor(r() * 28)] as const,
		hand: r() < 0.5 ? -1 : 1,
	};
}

interface Piece { cv: HTMLCanvasElement; x: number; y: number; vx: number; vy: number; vr: number; d: number }
interface Title { cv: HTMLCanvasElement; dark: HTMLCanvasElement; red: HTMLCanvasElement; w: number; h: number; pieces: Piece[]; key: string }

function create(x: Ctx) {
	const { img, anim, a, meta } = x;
	const title = (meta.t || '').toUpperCase().trim();
	const letters = title.replace(/\s+/g, '') || '?';
	// is this a demo or an early take? The song with the latest year in its group is the record; the rest are home movies
	let v = version(x.variant, false), demo = false;
	const pal = TONES[v.tone] ?? undefined;
	const SPIN = anim.spin ?? [], CRACK = anim.crack ?? [], SHARD = anim.shards ?? [], KID = anim.kid ?? [], SKATE = anim.skater ?? [], PLIERS = anim.pliers ?? [], TEETH = anim.teeth ?? [];
	const isCh = (k: string) => k === 'chorus' || k === 'peak';
	const R = x.rand;
	// toner: a tile of specks, boiled by moving it a little twelve times a second
	const noise = document.createElement('canvas'); noise.width = noise.height = 128;
	{ const q = noise.getContext('2d')!; for (let i = 0; i < 1400; i++) { q.fillStyle = R() < 0.6 ? 'rgba(0,0,0,0.9)' : 'rgba(255,255,255,0.7)'; q.fillRect(Math.floor(R() * 128), Math.floor(R() * 128), R() < 0.15 ? 2 : 1, 1); } for (let i = 0; i < 8; i++) { q.fillStyle = 'rgba(0,0,0,0.5)'; q.fillRect(Math.floor(R() * 128), 0, 1, 128); } }
	let noisePat: CanvasPattern | null = null;
	let T: Title | null = null;
	// light paper takes black toner, dark paper white
	let inkDark = false;
	let lastShot = '', shotAt = 0, lastBar = -1, broke = -9, copies: [string, number][] = [];

	/** The song's name in big letters, photocopied: built once for the picture's size. */
	function makeTitle(W: number, H: number): Title {
		const key = `${W}x${H}:${v.letter}:${v.layout}:${demo}`;
		if (T && T.key === key) return T;
		const rr = rng(x.variant * 31 + 7);
		const maxW = W * 0.9, maxH = H * (W < H ? 0.55 : 0.72);
		// one line only when the letters can still be big on it
		const oneLine = v.layout === 'line' && Math.floor(maxW / Math.max(1, title.length * 6)) >= 4;
		let words = title ? (oneLine ? [title] : title.split(/\s+/)) : ['?'];
		// standing up (a phone), long words break in two so the letters can be big
		if (W < H) words = words.flatMap((w) => w.split(/\s+/)).flatMap((w) => (w.length > 6 ? [w.slice(0, Math.floor(w.length / 2)), w.slice(Math.floor(w.length / 2))] : [w]));
		// every line its own size, so each fills the width (cut-out letters need room for their paper)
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
					// a letter cut from a magazine: its own scrap of paper, tilted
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
		// photocopy grit: toner drop-outs inside the letters, specks around them
		const kmin = Math.min(...ks);
		c.globalCompositeOperation = 'destination-out';
		for (let i = 0; i < cw * ch / 18; i++) c.fillRect(Math.floor(rr() * cw), Math.floor(rr() * ch), rr() < 0.2 ? 2 : 1, 1);
		for (let i = 0; i < 3; i++) { c.fillRect(0, Math.floor(rr() * ch), cw, 1); }
		c.globalCompositeOperation = 'source-atop'; c.fillStyle = K.mid;
		for (let i = 0; i < cw * ch / 60; i++) c.fillRect(Math.floor(rr() * cw), Math.floor(rr() * ch), 1, 1);
		c.globalCompositeOperation = 'source-over';
		// broken into triangles for the drop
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
		if (kind === 'black') { c.fillStyle = K.ink; c.fillRect(0, 0, W, H); }
		else if (kind === 'red') { c.fillStyle = K.red; c.fillRect(0, 0, W, H); c.fillStyle = K.ink; c.globalAlpha = 0.25; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
		else if (kind === 'rays') {
			// a sunburst, stepping round a notch on every beat
			c.fillStyle = K.paper; c.fillRect(0, 0, W, H);
			const n = 18, rot = Math.floor(f.beat) * (Math.PI / n) * (f.chorus ? 1 : 0.5) + f.t * 0.05, R2 = Math.hypot(W, H);
			c.fillStyle = f.chorus && Math.floor(f.beat) % 2 ? K.red : K.dk;
			for (let i = 0; i < n; i++) { const a0 = rot + i * TAU / n; c.beginPath(); c.moveTo(W / 2, H / 2); c.lineTo(W / 2 + Math.cos(a0) * R2, H / 2 + Math.sin(a0) * R2); c.lineTo(W / 2 + Math.cos(a0 + Math.PI / n) * R2, H / 2 + Math.sin(a0 + Math.PI / n) * R2); c.fill(); }
		} else {
			// copier grey: darker at the edges where the lid did not close, a toner smear down the page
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
		// letters arriving one by one (the intro), or worn away (the end)
		let clipW = t.w;
		if (shown < 1) clipW = Math.round(t.w * shown);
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
		// the red plate printed a little off
		if (v.misreg) { const m = 2 + Math.round(kick * 6); layer(t.red, m * (dir > 0 ? 1 : -1), Math.round(m / 2)); }
		layer(inkDark ? t.dark : t.cv, 0, 0);
	}

	/** The title blown apart: the pieces fly on their own from the moment the chorus lands, then fly back. */
	function shatter(g: WG, cx: number, cy: number, age: number) {
		// out fast over two beats, drifting for six, back together over the next eight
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

	/** Bits of enamel (and a few small teeth) thrown out from a point. */
	function debris(g: WG, cx: number, cy: number, age: number, n = 26, s = 1) {
		const { c } = g;
		if (!SHARD.length || age > 2.2) return;
		for (let i = 0; i < n; i++) {
			const ang = hash(i, 11) * TAU, sp = 60 + hash(i, 12) * 200, px = cx + Math.cos(ang) * sp * age * s, py = cy + Math.sin(ang) * sp * age * s + 160 * age * age * s;
			spr(c, SHARD[Math.floor(hash(i, 13) * SHARD.length)], px, py, { ax: 0.5, ay: 0.5, rot: age * (hash(i, 14) - 0.5) * 14, s, snap: false });
		}
	}

	// --- the shots ---------------------------------------------------------------------------------------------------
	function shotTitle(g: WG) {
		const { c, W, H, f } = g;
		paper(g);
		makeTitle(W, H);
		const cx = W / 2 + (f.chorus ? (hash(Math.floor(f.beat), 5) - 0.5) * 6 * f.kick : 0), cy = H / 2 + (W < H ? -H * 0.04 : 0);
		const age = f.t - broke;
		if (f.chorus && age >= 0 && age < f.spb * 16) {
			shatter(g, cx, cy, age);
			debris(g, cx, cy, age, 30, Math.max(1, Math.round(Math.min(W, H) / 180)));
		} else {
			// the intro sets the letters one a beat; the end wears them away
			const intro = f.kind === 'intro' && f.secI === 0 ? clamp((f.beat + 1) / Math.max(4, letters.length * 2)) : 1;
			drawTitle(g, cx, cy, f.chorus ? 1.3 : 0.7, 1, intro * (1 - smooth(f.d - 8, f.d - 2, f.t) * 0.6));
		}
		// on the runup the title is fed through the copier faster and faster: a ghost of it slipping down
		if (f.runup > 0) { c.globalAlpha = 0.4 * f.runup; drawTitle(g, cx, cy + ((f.beat * 2) % 1) * H * 0.3, 1); c.globalAlpha = 1; }
		// the song's group and year, typed small in the corner like a flyer

	}

	function shotTooth(g: WG) {
		const { c, W, H, f } = g;
		paper(g, v.paper === 'rays' ? 'rays' : f.chorus ? 'rays' : 'black');
		const s = Math.max(1, Math.floor(Math.min(W * 0.9, H * 0.72) / 128)), age = f.t - broke;
		// the tooth hangs on a thread from the top of the picture, swinging with the bar
		const swing = Math.sin(f.bar * Math.PI) * (f.chorus ? 0.22 : 0.08);
		const len = Math.max(8, Math.min(H * 0.42, H - 128 * s - 12)), px = W / 2 + Math.sin(swing) * len, py = Math.cos(swing) * len - H * 0.02 + 10;
		const jolt = f.chorus ? (hash(Math.floor(f.beat), 3) - 0.5) * 8 * f.kick : 0;
		c.strokeStyle = K.pale; c.lineWidth = 1; c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(px + jolt, py); c.stroke();
		let fr: Img | undefined;
		if (f.chorus && age >= 0 && age < f.spb * 2) fr = CRACK[Math.min(CRACK.length - 1, Math.floor(age / (f.spb * 2) * CRACK.length * 1.3))];
		else if (f.chorus) fr = CRACK[Math.min(CRACK.length - 1, 1 + (f.chorusN % 3))];
		else fr = SPIN[Math.floor((f.bar / 2) * SPIN.length) % Math.max(1, SPIN.length)];
		if (f.chorus && age >= f.spb * 2 && age < f.spb * 6) debris(g, px, py + 64 * s, age - f.spb * 2, 34, s);
		if (v.misreg && fr) spr(c, flat(fr, K.red), px + jolt + 3, py + 2, { ax: 0.5, ay: 0, s, rot: swing });
		spr(c, fr, px + jolt, py, { ax: 0.5, ay: 0, s, rot: swing });
		// the forceps come for it in the run-up
		if (f.runup > 0 && PLIERS.length) { const k2 = smooth(0, 1, f.runup); spr(c, PLIERS[0], lerp(W + 80, px + 60 * s, k2), py + 50 * s, { ax: 0.2, ay: 0.5, s, rot: -0.6 + Math.sin(f.beat * Math.PI) * 0.1 * k2 }); }
		titleStrip(g);
	}

	function shotXray(g: WG) {
		const { c, W, H, f } = g;
		c.fillStyle = K.ink; c.fillRect(0, 0, W, H);
		const top = img.jaw_top, low = img.jaw_low; if (!top || !low) return;
		const s = Math.max(1, Math.floor(Math.min(W * 0.96 / JAW.w, H * 0.78 / (top.height + low.height)))), jw = JAW.w * s;
		const cx = W / 2, cy = H / 2 - 4 * s;
		// the jaw bites on the beat, chatters in the chorus
		const open = Math.round((f.chorus ? f.kick * 10 + (f.inBar === 0 ? 4 : 0) : f.kick * 3) * s);
		glow(c, cx, cy, jw * 0.6, K.lt, 0.15 + f.energy * 0.1);
		spr(c, top, cx, cy, { s });
		spr(c, low, cx, cy + open, { s, ay: 0 });
		// the scanner's line, down the film once a bar
		const sy = Math.round(((f.bar % 1)) * H);
		glow(c, W / 2, sy, W * 0.4, K.paper, 0.08); c.fillStyle = K.white; c.globalAlpha = 0.35; c.fillRect(0, sy, W, 1); c.globalAlpha = 1;
		// the film's own markings
		text(c, 'R', 8, 8, K.white, 2);
		const lab = title ? `PT: ${title}` : 'PT:';
		text(c, lab.length * 6 < W - 30 ? lab : lab.slice(0, Math.floor((W - 30) / 6)), W - 6, 8, K.pale, 1, 1);

		grit(g, 0.25);
		// the negative on the fourth bar of the chorus, for one beat
		if (f.chorus && v.negative && Math.floor(f.bar) % 4 === 3 && f.inBar === 0) g.post.invert = 1;
	}

	function shotTvs(g: WG) {
		const { c, W, H, f } = g, wall = img.tvs; if (!wall) return;
		c.fillStyle = K.ink; c.fillRect(0, 0, W, H);
		// wide on the first bar of four, then close on a stack of sets, a new one each bar
		const bar = Math.floor(f.bar), wide = bar % 4 === 0 || f.drop > 0.5;
		let s = Math.max(W / 512, H / 512), ox = 0, oy = 0;
		if (!wide) { s = 1; const pick = SCREENS[Math.floor(hash(bar, f.secI) * SCREENS.length)]; ox = clamp((pick[0] + pick[2]) / 2 - W / 2, 0, Math.max(0, 512 - W)); oy = clamp((pick[1] + pick[3]) / 2 - H / 2, 0, Math.max(0, 512 - H)); }
		else { ox = Math.max(0, (512 - W / s) / 2); oy = Math.max(0, (512 - H / s) / 2); }
		c.save(); c.scale(s, s); c.translate(-ox, -oy);
		const beat = Math.floor(f.beat), age = f.t - broke;
		SCREENS.forEach(([x0, y0, x1, y1], i) => {
			const w = x1 - x0, h = y1 - y0;
			c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip();
			let what = v.screens === 'letters' ? 'letter' : v.screens === 'tooth' ? (i % 3 ? 'tooth' : 'letter') : ['letter', 'tooth', 'kid', 'static', 'letter', 'bars'][(i * 7) % 6];
			if (f.chorus && age < f.spb) what = 'static';
			else if (!f.chorus && hash(i, Math.floor(f.bar / 2)) < 0.18) what = 'static';
			else if (f.chorus && f.inBar === 0) what = 'letter';
			const bg = what === 'letter' ? ((i + beat) % 5 === 0 ? K.red : K.ink) : K.coal;
			c.fillStyle = bg; c.fillRect(x0, y0, w, h);
			if (what === 'letter') {
				// one letter of the name to a set; in the chorus they run along the wall on the beat
				const li = ((f.chorus ? i + beat : i + Math.floor(f.bar)) % letters.length + letters.length) % letters.length;
				const k = Math.max(1, Math.floor(Math.min(w / 6, h / 8)));
				text(c, letters[li], x0 + w / 2 + (f.chorus ? Math.round((hash(i, beat) - 0.5) * 2 * f.kick * k) : 0), y0 + h / 2 - 3.5 * k, K.white, k, 0.5);
			} else if (what === 'tooth' && SPIN.length) {
				const fr = SPIN[Math.floor((f.bar / 2 + i * 0.1) * SPIN.length) % SPIN.length]; const ss = Math.min(w, h) / 128;
				c.save(); c.imageSmoothingEnabled = true; spr(c, fr, x0 + w / 2, y0 + h / 2, { ax: 0.5, ay: 0.5, s: ss, snap: false }); c.restore();
			} else if (what === 'kid' && KID.length) {
				const fr = KID[(beat + i) % KID.length]; const ss = Math.min(w, h) / 64;
				c.save(); c.imageSmoothingEnabled = true; spr(c, fr, x0 + w / 2, y0 + h, { s: ss, snap: false }); c.restore();
			} else if (what === 'bars') {
				const cols = [K.white, K.pale, K.lt, K.red, K.grey, K.dk, K.ink];
				cols.forEach((col, k) => { c.fillStyle = col; c.fillRect(x0 + Math.floor(k * w / cols.length), y0, Math.ceil(w / cols.length), h); });
			} else {
				particles(Math.round(w * h / 6), 300 + i, g.time, 0.06, (j, _a, r1, r2, r3) => { c.fillStyle = r3 < 0.5 ? K.pale : K.grey; c.fillRect(x0 + Math.floor(r1 * w), y0 + Math.floor(r2 * h), 1, 1); });
			}
			// the glass: a sheen and scan lines
			c.fillStyle = K.ink; c.globalAlpha = 0.3; for (let yy = y0 + (Math.floor(g.time * 30) % 2); yy < y1; yy += 2) c.fillRect(x0, yy, w, 1); c.globalAlpha = 1;
			c.restore();
		});
		c.drawImage(wall, 0, 0);
		c.restore();
	}

	function shotKids(g: WG) {
		const { c, W, H, f } = g;
		// a wall papered with the song's name, scrolling, and kids dancing in front of it (a new move every beat)
		c.fillStyle = v.paper === 'red' ? K.red : K.paper; c.fillRect(0, 0, W, H);
		if (title) { const tw = textWidth(title + '  ', 1); for (let row = 0, y = -((f.t * 6) % 10); y < H; row++, y += 10) for (let xx = -((row * 23 + f.t * 10) % tw); xx < W; xx += tw) text(c, title, Math.round(xx), Math.round(y), row % 3 === 0 ? K.red : K.grey, 1); }
		grit(g, 0.5);
		const s = Math.max(1, Math.round(H * (W < H ? 0.3 : 0.62) / 64)), n = W < H ? 2 : v.kidsN, beat = Math.floor(f.beat);
		const floor = H - 6;
		c.fillStyle = K.ink; c.fillRect(0, floor, W, H - floor);
		const rows = W < H ? 2 : 1;
		for (let row = 0; row < rows; row++) for (let i = 0; i < n; i++) {
			const fr = KID[((f.chorus ? beat : Math.floor(f.beat / 2)) * (1 + (i % 2)) + i * 5 + row * 3) % Math.max(1, KID.length)]; if (!fr) continue;
			const px = W * (i + 0.5) / n, py = floor - row * H * 0.42 + (f.chorus && (beat + i) % 2 ? -2 * s : 0);
			if (v.misreg) spr(c, flat(fr, K.red), px + 2 * s, py, { s, flip: (i + row) % 2 === 1 });
			spr(c, fr, px, py, { s, flip: (i + row) % 2 === 1 });
		}
		// a skater sails across every other bar of the chorus
		if (SKATE.length && (f.chorus ? Math.floor(f.bar) % 2 === 1 : Math.floor(f.bar) % 8 === 5)) {
			const k = f.bar % 1, ss = Math.max(1, s - 1 + (W < H ? 1 : 0)), px = lerp(-40, W + 40, k), py = H * 0.45 - Math.sin(k * Math.PI) * H * 0.25;
			spr(c, SKATE[Math.floor(k * 8) % SKATE.length], px, py, { s: ss, ax: 0.5, ay: 0.5 });
		}
		titleStrip(g);
	}

	function shotCopier(g: WG) {
		const { c, W, H, f } = g;
		// each bar the light bar sweeps the glass and leaves a fresh copy: the old one below the light, the new above it
		const bar = Math.floor(f.bar), k = f.bar % 1, y = Math.round(k * H);
		const items = ['title', 'tooth', 'kid', 'pliers', 'jaw'];
		const item = (b: number) => items[(b + f.secI) % items.length];
		const drawCopy = (b: number) => {
			paper(g, 'copier');
			const it = item(b), s = Math.max(1, Math.floor(Math.min(W, H) / 110));
			if (it === 'title' && title) { makeTitle(W, H); drawTitle(g, W / 2, H / 2, 0.3); }
			else if (it === 'tooth') spr(c, TEETH[b % Math.max(1, TEETH.length)], W / 2, H / 2, { ax: 0.5, ay: 0.5, s });
			else if (it === 'kid') spr(c, KID[(b * 5) % Math.max(1, KID.length)], W / 2, H / 2 + 32 * s, { s: s + 1 });
			else if (it === 'pliers') spr(c, PLIERS[b % Math.max(1, PLIERS.length)], W / 2, H / 2, { ax: 0.5, ay: 0.5, s: s + 1 });
			else if (img.jaw_top) { spr(c, img.jaw_top, W / 2, H / 2, { s: Math.max(1, s - 1) }); spr(c, img.jaw_low, W / 2, H / 2, { s: Math.max(1, s - 1), ay: 0 }); }
		};
		c.save(); c.beginPath(); c.rect(0, y, W, H - y); c.clip(); drawCopy(bar - 1); c.restore();
		c.save(); c.beginPath(); c.rect(0, 0, W, y); c.clip(); drawCopy(bar); c.restore();
		// the lamp
		glow(c, W / 2, y, W * 0.5, K.white, 0.6); c.fillStyle = K.white; c.fillRect(0, y - 2, W, 4);
		c.fillStyle = K.ink; c.globalAlpha = 0.5; c.fillRect(0, 0, 6, H); c.fillRect(W - 6, 0, 6, H); c.globalAlpha = 1;
	}

	/** A strip of the title along the bottom, like the caption on a video, for the shots that are not the title. */
	function titleStrip(g: WG) {
		const { c, W, H, f } = g;
		if (!title || !f.chorus) return;
		const k = Math.max(1, Math.min(3, Math.floor((W - 12) / Math.max(1, textWidth(title, 1)))));
		const y = H - 7 * k - 8;
		c.fillStyle = K.ink; c.fillRect(0, y - 3, W, 7 * k + 6);
		text(c, title, W / 2 + (Math.floor(f.beat) % 2 ? 1 : -1) * Math.round(f.kick * 3), y, Math.floor(f.beat) % 4 === 0 ? K.red : K.white, k, 0.5);
	}

	/** The film it was shot on. */
	function stock(g: WG) {
		const { c, W, H, f, post } = g;
		if (v.stock === 'vhs') {
			// a home movie: the deck's words, the date on the tape, tracking noise at the bottom, a hand on the camera
			text(c, 'PLAY >', 7, 7, K.white);
			text(c, 'SP', 7, H - 14, K.white);
			const tc = `${String(Math.floor(f.t / 60)).padStart(2, '0')}:${String(Math.floor(f.t % 60)).padStart(2, '0')}`;
			text(c, tc, W - 7, 7, K.white, 1, 1);
			const band = H - 6 - Math.round(Math.abs(Math.sin(g.time * 0.3)) * 4);
			particles(60, 401, g.time, 0.05, (i, _a, r1, r2) => { c.fillStyle = r2 < 0.5 ? K.white : K.pale; c.fillRect(Math.floor(r1 * W), band + Math.floor(r2 * 5), 2 + Math.floor(r2 * 6), 1); });
			post.wobble = [0.8, 2.2, 3];
			post.dither = 0.16;
		} else if (v.stock === 'film') {
			// scratches and a burn at the very end
			if (hash(Math.floor(g.time * 8), 1) < 0.5) { c.fillStyle = K.white; c.globalAlpha = 0.5; c.fillRect(Math.floor(hash(Math.floor(g.time * 8), 2) * W), 0, 1, H); c.globalAlpha = 1; }
			const burn = smooth(f.d - 3, f.d - 0.5, f.t); if (burn > 0) glow(c, W * 0.7, H * 0.3, Math.max(W, H) * burn, K.cream, burn);
		}
	}

	// the shot for each part of the song: the title most of all; cuts on the bar, every bar in the chorus
	function pickShot(f: WG['f']): Shot {
		const bar = Math.floor(f.bar), ord = v.order;
		if (f.kind === 'intro' && f.secI === 0) return f.secT < f.secLen * 0.6 ? 'title' : ord[(Math.floor(bar / 4)) % ord.length];
		if (f.chorus) {
			if (f.dropAge < f.spb * 8) return 'title';
			const k = bar + f.chorusN * 3; return k % 2 === 0 ? 'title' : ord[(Math.floor(k / 2) + 1) % ord.length] === 'title' ? 'tooth' : ord[(Math.floor(k / 2) + 1) % ord.length];
		}
		if (f.runup > 0.5) return 'title';
		if (f.alt) return ord[(Math.floor(bar / 2) + 2) % ord.length];
		if (f.kind === 'outro' || f.t > f.d - 10) return 'title';
		return ord[(Math.floor(bar / 4) + f.secI) % ord.length];
	}

	// find out whether this is a demo: the index says which year each take of the song is from
	if (typeof fetch !== 'undefined') fetch('/viz/index.json').then((r) => (r.ok ? r.json() : null)).then((idx: Record<string, { g: string | null; y: string | null; world?: string; pics: string[] }> | null) => {
		if (!idx || !meta.g) return;
		const same = Object.values(idx).filter((m) => m.g === meta.g && m.world === meta.world);
		const latest = same.reduce((y, m) => (m.y && m.y > y ? m.y : y), '');
		if (meta.y && latest && meta.y < latest) { demo = true; v = version(x.variant, true); T = null; }
	}).catch(() => {});

	const inst: { draw(g: WG): void; pal?: string[] } = {
		pal,
		draw(g: WG) {
			const { c, W, H, f, post } = g;
			const shot = pickShot(f);
			if (shot !== lastShot) { lastShot = shot; shotAt = f.t; }
			// when this chorus landed (also right after a seek into one)
			if (f.chorus && Math.abs(broke - (f.t - f.dropAge)) > 0.05) broke = f.t - f.dropAge;
			const bar = Math.floor(f.bar); if (bar !== lastBar) { lastBar = bar; }
			c.fillStyle = K.ink; c.fillRect(0, 0, W, H);
			// a hand on the camera in the home movies; a jolt on the downbeat in the chorus
			const hand = demo ? 1 : 0;
			const jx = Math.round((demo ? Math.sin(g.time * 1.1) * 2 + Math.sin(g.time * 2.9) : 0) + (f.chorus ? (hash(Math.floor(f.beat), 9) - 0.5) * 4 * f.barKick : 0));
			const jy = Math.round(demo ? Math.sin(g.time * 1.7) * 1.5 * hand : 0);
			c.save(); c.translate(jx, jy);
			if (shot === 'title') shotTitle(g);
			else if (shot === 'tooth') shotTooth(g);
			else if (shot === 'xray') shotXray(g);
			else if (shot === 'tvs') shotTvs(g);
			else if (shot === 'kids') shotKids(g);
			else shotCopier(g);
			c.restore();
			stock(g);
			// the landing: a hard white frame, then the pieces fly; the last chorus lands red
			if (f.drop > 0) post.flash = [f.finale ? K.red : K.white, f.dropAge < f.spb * 0.5 ? 0.7 : f.drop * f.drop * 0.25];
			if (f.chorus) post.zoom = 1 + f.barKick * 0.03;
			if (f.runup > 0) post.zoom = Math.max(post.zoom, 1 + f.runup * 0.06);
			// hard cuts: one frame of black, never a dissolve
			if (f.t - shotAt < 0.034) post.fade = 1;
			post.fade = Math.max(post.fade, f.t < 0.8 ? 1 - f.t / 0.8 : 0, smooth(f.d - 2.5, f.d, f.t));
			post.crt = demo ? 0.7 : 0.5;
			if (!demo) post.dither = 0.08;
		},
	};
	return inst;
}

const world: WorldDef = {
	id: 'warp', pal: PAL, short: 180,
	img: { tvs: 'tvs.png', jaw_top: 'jaw_top.png', jaw_low: 'jaw_low.png' },
	anim: { spin: ['spin.png', 9], crack: ['crack.png', 5], teeth: ['teeth.png', 4], shards: ['shards.png', 27], kid: ['kid.png', 16], skater: ['skater.png', 16], pliers: ['pliers.png', 4] },
	create,
};
export default world;
