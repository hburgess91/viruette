// ANNABEL: one table, one night, told as a little film over the song. It starts in the dark: a match, one candle. Moths
// find the light. A hand comes into the candlelight from somewhere off the table, reaches, takes the glass, rests;
// the window has rain and moths pressed to it; the mirror shows the candle a little wrong. The flames gutter in a draught
// and come back; at the last chorus every candle is burning and the moths are everywhere; then they are put out one by
// one and only the window is left. Each section of the song is a chapter (see `chapters`), so it develops rather than
// loops; other songs that borrow the world get the same story told across their own sections.
//
// The song's version (see `version`) picks the light's colour (candle amber, absinthe green, moonlit, rose, a faded
// home movie), the moths, the weather at the window, how the camera is held, the hand's rings and sleeve, how many
// candles burn at the end, and which uncanny thing happens (the mirror's candle out of step, a shadow crossing the
// wall, flames that lean toward the hand).
import type { WorldDef, WG, Ctx } from '../world.ts';
import type { Frame } from '../engine.ts';
import { clamp, glow, hash, lerp, smooth, spr, TAU, particles, rng, flat, type Img } from '../kit.ts';
import { text } from '../font.ts';

const PAL = ['#0b0705', '#1e120b', '#3a2214', '#5e3a1f', '#8c5a2c', '#b8823e', '#e0b060', '#f6dc98', '#fbf1d8', '#2d4a22', '#4f7a34', '#8fbf5a', '#1fa05a', '#7fe0a0', '#9a2a2a', '#cfd6d8'];
const K = { ink: PAL[0], soot: PAL[1], umber: PAL[2], brown: PAL[3], copper: PAL[4], ochre: PAL[5], honey: PAL[6], cream: PAL[7], bone: PAL[8], ivyD: PAL[9], ivy: PAL[10], leaf: PAL[11], green: PAL[12], mint: PAL[13], red: PAL[14], pale: PAL[15] };
// the light's colour: nine-step ramp, the greens, the red, the cold
const TONES: Record<string, string[] | null> = {
	amber: null,
	absinthe: ['#060805', '#111a0c', '#1f2e14', '#33461f', '#52672c', '#7a8c3e', '#b0b860', '#e0e29a', '#f6f6dc', '#1f4a2a', '#3a7a3a', '#8fd05a', '#20b070', '#90f0b0', '#8a3a2a', '#d0e0d0'],
	moonlit: ['#05070c', '#0e1420', '#1a2436', '#2a3a52', '#465a78', '#6c84a0', '#a0b4c8', '#d4e0ea', '#f4f8fb', '#1e3a3a', '#2e5a56', '#6aa094', '#2a9a9a', '#9adada', '#7a2a3a', '#e0d8c0'],
	rose: ['#0a0506', '#1e0c10', '#3a1820', '#5e2a32', '#8c4448', '#b86a62', '#e0a088', '#f6d2b8', '#fbeee4', '#2d3a2a', '#4f6a44', '#8fae6a', '#3a9a6a', '#9ad8b0', '#a8203a', '#d8d0e0'],
	home: ['#100c0a', '#221a14', '#3a2c22', '#584232', '#7c5e44', '#a08060', '#c8a884', '#e6d2b0', '#f4ead8', '#34402e', '#566a46', '#8aa06a', '#4a8a6a', '#9ac8a8', '#9a3a3a', '#c8ccd0'],
};

type Place = 'table' | 'candle' | 'window' | 'mirror' | 'glass';
type Mood = 'light' | 'window' | 'swell' | 'hand' | 'flame' | 'mirror' | 'hold' | 'gutter' | 'rest' | 'build' | 'finale' | 'snuff';
// the flames in each picture: wick x, flame base y, flame height
const FLAMES: Record<Place, [number, number, number][]> = {
	table: [[119, 189, 28], [337, 231, 36]],
	candle: [[257, 186, 92]],
	window: [[303, 318, 20]],
	mirror: [[321, 331, 20]],
	glass: [[250, 140, 34], [456, 170, 30], [505, 176, 28]],
};
type Fr = [number, number, number?];
const FRAMES: Record<Place, Fr[]> = {
	table: [[230, 260], [256, 300], [337, 230, 2], [200, 330], [150, 210, 2], [380, 300]],
	candle: [[257, 200], [257, 150], [257, 240], [257, 170]],
	window: [[255, 230], [255, 150], [255, 330], [300, 300, 2]],
	mirror: [[257, 230], [257, 190], [300, 330], [257, 197, 2]],
	glass: [[256, 260], [210, 300], [380, 200], [256, 180]],
};
const EXTRA: [number, number, number][] = [[214, 300, 22], [70, 330, 26], [420, 300, 18], [290, 318, 14], [470, 350, 24], [385, 262, 16]];
const MIRROR = { cx: 257, cy: 197, rx: 80, ry: 110 };
const WINDOW = { glass: [135, 42, 240, 383] as [number, number, number, number] };

function version(n: number) {
	const r = rng(Math.imul(n + 7, 2246822519) ^ 0x27d4eb2f), pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
	const tone = pick(['amber', 'amber', 'amber', 'absinthe', 'moonlit', 'rose', 'home'] as const);
	return {
		tone,
		moths: pick([[0, 1, 2, 3, 5, 9, 10], [6, 12, 14, 2], [7, 13, 15, 8, 4], [11, 3, 1, 0]] as const),
		big: pick([[0, 4, 8, 12, 14], [2, 5, 9, 11, 15], [1, 3, 6, 10, 13]] as const),
		flap: pick(['flap_a', 'flap_b', 'flap_c'] as const),
		weather: pick(['rain', 'rain', 'moon', 'snow', 'fog'] as const),
		camera: tone === 'home' ? 'tape' : pick(['steady', 'hand', 'hand', 'tape'] as const),
		rest: Math.floor(r() * 4), hold: Math.floor(r() * 4),
		extra: 2 + Math.floor(r() * 5),
		uncanny: pick(['mirror', 'shadow', 'lean'] as const),
		match: r() < 0.85,
		seed: Math.floor(r() * 1e6),
	};
}

function create(x: Ctx) {
	const { img, anim, a } = x, v = version(x.variant);
	const isCh = (k: string) => k === 'chorus' || k === 'peak';
	// the chapters: one for each section, in the order the song gives them
	const nCh = a.s.filter((s) => isCh(s[2])).length;
	let vi = 0, bi = 0, ci = 0;
	const VERSES: Mood[] = ['hand', 'hold', 'rest', 'build'], BRIDGES: Mood[] = ['window', 'mirror', 'gutter'];
	const chapters: Mood[] = a.s.map(([, , kind], i) => {
		if (kind === 'outro' || (i === a.s.length - 1 && !isCh(kind) && i > 0)) return 'snuff';
		if (isCh(kind)) { const n = ci++; return n === nCh - 1 && nCh > 1 ? 'finale' : n % 2 ? 'flame' : 'swell'; }
		if (i === 0 || kind === 'intro') return 'light';
		if (kind === 'bridge') return BRIDGES[bi++ % BRIDGES.length];
		return VERSES[vi++ % VERSES.length];
	});
	const firstChorus = a.s.find((s) => isCh(s[2]))?.[0] ?? a.d * 0.3;
	const moths = anim.moths ?? [], big = anim.moth_big ?? [], flap = anim[v.flap] ?? anim.flap_a ?? [];
	const scene = document.createElement('canvas'), lit = document.createElement('canvas');
	const size = (cv: HTMLCanvasElement, W: number, H: number) => { if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } return cv.getContext('2d')!; };

	/** Which place this moment is shot in: chapters hold one place, or cut between two or more on bar lines. */
	function placeOf(m: Mood, f: Frame): Place {
		const bar = Math.floor(f.bar), ph2 = Math.floor(bar / 2), ph4 = Math.floor(bar / 4);
		switch (m) {
			case 'light': case 'gutter': case 'rest': case 'hand': return m === 'hand' && ph4 % 3 === 2 ? 'glass' : 'table';
			case 'window': return 'window';
			case 'mirror': return ph4 % 4 === 3 ? 'table' : 'mirror';
			case 'hold': return ph4 % 3 === 2 ? 'table' : 'glass';
			case 'swell': return f.dropAge < f.spb * 8 ? 'table' : (['table', 'candle', 'table', 'glass'] as Place[])[ph2 % 4];
			case 'flame': return (['candle', 'candle', 'table', 'window'] as Place[])[ph2 % 4];
			case 'build': return (['table', 'candle', 'window', 'table', 'glass'] as Place[])[ph2 % 5];
			case 'finale': return f.dropAge < f.spb * 8 ? 'table' : (['table', 'candle', 'mirror', 'table', 'window', 'glass'] as Place[])[bar % 6];
			case 'snuff': return f.secT / f.secLen > 0.82 ? 'window' : 'table';
		}
	}

	// --- the state of the night ----------------------------------------------------------------------------------
	/** How many candles burn on the table (0, 1, 2), and how strongly (0..1, for gutters and snuffing). */
	function candles(m: Mood, f: Frame) {
		const k = f.secT / Math.max(1, f.secLen);
		if (m === 'light') { const at = v.match ? Math.min(f.secLen * 0.25, f.spb * 8) : 0; return { n: f.secT >= at ? 1 : 0, strike: v.match ? f.secT - (at - f.spb * 2) : 9, power: 1 }; }
		if (m === 'snuff') return { n: k < 0.3 ? 2 : k < 0.6 ? 1 : 0, strike: 9, power: 1 };
		if (m === 'gutter') return { n: 2, strike: 9, power: 0.35 + 0.25 * Math.abs(Math.sin(f.t * 0.9)) };
		if (f.t < firstChorus) return { n: 1, strike: 9, power: 1 };
		return { n: 2, strike: 9, power: 1 };
	}
	const mothCount = (m: Mood, f: Frame) => m === 'light' ? (f.secT / f.secLen > 0.5 ? 1 : 0) : m === 'snuff' ? Math.round(10 * (1 - f.secT / f.secLen)) : Math.round(clamp(2 + f.progress * 10 + (f.chorus ? 5 : 0) + (m === 'finale' ? 12 : 0), 0, 28));

	// --- drawing pieces ----------------------------------------------------------------------------------------------
	function cam(m: Mood, place: Place, f: Frame, W: number, H: number) {
		const list = FRAMES[place], bar = Math.floor(f.bar), phrase = Math.floor(bar / (f.chorus ? 2 : 4));
		let i = Math.floor(hash(phrase * 7 + f.secI * 13, v.seed % 89) * list.length);
		if ((f.chorus && f.dropAge < f.spb * 4) || m === 'light' || m === 'snuff') i = 0;
		let [px, py, s = 1] = list[i];
		// the first chapter is one slow push in, the last one a slow pull away
		if (m === 'light') { const k = smooth(0, 1, f.secT / f.secLen); px = lerp(190, 240, k); py = lerp(215, 250, k); }
		if (m === 'snuff') { const k = smooth(0, 1, f.secT / f.secLen); py = lerp(255, 300, k); }
		const k = ((f.bar / (f.chorus ? 2 : 4)) % 1 + 1) % 1;
		px += (hash(phrase, 3) - 0.5) * 16 * (k - 0.5) * 2; py += (hash(phrase, 4) - 0.5) * 10 * (k - 0.5) * 2;
		if (v.camera !== 'steady') { px += Math.sin(f.t * 0.7) * 3 + Math.sin(f.t * 1.9) * 1.2; py += Math.sin(f.t * 0.53 + 1) * 2.5; }
		const im = img[place] ?? img.table, iw = (im?.width ?? 512) * s, ih = (im?.height ?? 512) * s;
		const cx = clamp(px * s - W / 2, 0, Math.max(0, iw - W)), cy = clamp(py * s - H / 2, 0, Math.max(0, ih - H));
		const since = (f.bar - phrase * (f.chorus ? 2 : 4)) * 4 * f.spb;
		return { cx: Math.round(cx), cy: Math.round(cy), s, im, since: since < f.secT ? since : 9 };
	}
	/** A candle flame: a flickering teardrop with a pale core, leaning with the draught (or toward the hand). */
	function flame(c: CanvasRenderingContext2D, x: number, base: number, h: number, power: number, lean: number, f: Frame, i: number) {
		const fl = 0.9 + 0.1 * Math.sin(f.t * 17 + i * 3) + 0.06 * Math.sin(f.t * 5.3 + i);
		const hh = h * power * fl * (1 + (f.chorus ? f.kick * 0.25 : 0) + (f.drop > 0 ? f.drop * 0.5 : 0)), w = Math.max(2, h * 0.3) * (0.7 + 0.3 * power);
		const tipX = x + lean * hh * 0.6 + Math.sin(f.t * 9 + i) * hh * 0.05;
		const shape = (k: number, col: string, a = 1) => {
			c.globalAlpha = a; c.fillStyle = col; c.beginPath();
			c.moveTo(tipX * k + x * (1 - k), base - hh * k);
			c.quadraticCurveTo(x + w * k, base - hh * 0.25 * k, x, base);
			c.quadraticCurveTo(x - w * k, base - hh * 0.25 * k, tipX * k + x * (1 - k), base - hh * k);
			c.fill();
		};
		shape(1, K.ochre, 0.9); shape(0.8, K.honey); shape(0.55, K.cream); shape(0.3, K.bone);
		c.globalAlpha = 0.8; c.fillStyle = K.pale; c.fillRect(Math.round(x - w * 0.25), Math.round(base - 2), Math.max(1, Math.round(w * 0.5)), 2);
		c.globalAlpha = 1;
		c.fillStyle = K.soot; c.fillRect(Math.round(x), Math.round(base - 1), 1, 3);
	}
	/** An unlit wick over where the picture's flame was, and a thread of smoke if it has just gone out. */
	function snuffed(c: CanvasRenderingContext2D, x: number, base: number, h: number, outAge: number, f: Frame) {
		c.fillStyle = K.soot; c.globalAlpha = 0.92; c.beginPath(); c.ellipse(x, base - h * 0.5, h * 0.28 + 2, h * 0.58 + 2, 0, 0, TAU); c.fill();
		c.globalAlpha = 1; c.fillStyle = K.ink; c.fillRect(Math.round(x), Math.round(base - 3), 1, 4);
		if (outAge >= 0 && outAge < 6) {
			c.fillStyle = K.copper;
			for (let k = 0; k < 24; k++) { const u = k / 24, age = outAge - u * 0.8; if (age < 0) continue; c.globalAlpha = (1 - outAge / 6) * (1 - u) * 0.7; c.fillRect(Math.round(x + Math.sin(u * 9 + f.t * 2) * (2 + u * 8)), Math.round(base - 4 - u * h * 3), 1, 1); }
			c.globalAlpha = 1;
		}
	}
	/** A moth: small and fluttering in the swarm, near a light it is lit, further off it is a dark shape. */
	function moth(c: CanvasRenderingContext2D, x: number, y: number, i: number, light: number, f: Frame, s = 1) {
		const im = flap.length ? flap[Math.floor(f.t * 18 + i * 3) % flap.length] : moths[v.moths[i % v.moths.length] % Math.max(1, moths.length)];
		const pick = moths.length && i % 3 ? moths[v.moths[i % v.moths.length] % moths.length] : im;
		if (!pick) return;
		const beat = Math.abs(Math.sin(f.t * 20 + i * 1.7)), sx = s * (0.35 + 0.65 * beat);
		spr(c, flat(pick, K.soot), x, y, { ax: 0.5, ay: 0.5, sx, sy: s, a: 1 - light * 0.8 });
		if (light > 0.05) spr(c, pick, x, y, { ax: 0.5, ay: 0.5, sx, sy: s, a: light });
	}

	// --- one picture ---------------------------------------------------------------------------------------------
	function picture(g: WG, m: Mood, place: Place) {
		const { c, W, H, f } = g;
		const cm = cam(m, place, f, W, H), sc = size(scene, W, H), lc = size(lit, W, H);
		const cs = candles(m, f), K2 = cm.s;
		const toScreen = (px: number, py: number) => [px * K2 - cm.cx, py * K2 - cm.cy] as const;
		// 1. the place and what is in it, into the scene layer
		sc.save(); sc.imageSmoothingEnabled = false; sc.fillStyle = K.ink; sc.fillRect(0, 0, W, H);
		sc.translate(-cm.cx, -cm.cy); sc.scale(K2, K2);
		if (cm.im) sc.drawImage(cm.im, 0, 0);
		hands(sc, m, place, f);
		if (place === 'window') windowView(sc, f);
		if (place === 'mirror') mirrorView(sc, m, f, cs.n > 0);
		sc.restore();
		// which flames burn in this picture
		const flames = FLAMES[place].map(([fx, fb, fh], i) => {
			let on = place === 'table' ? i < cs.n : place === 'candle' ? cs.n > 0 : place === 'mirror' ? cs.n > 0 : place === 'glass' ? cs.n > 1 || i === 0 : cs.n > 0;
			if (m === 'light' && place === 'table' && i === 0) on = cs.n > 0;
			if (m === 'snuff' && place === 'table') on = i < cs.n;
			return { fx, fb, fh, on, i, body: 0 };
		});
		// the last chorus: more candles, lit one by one along the table
		if (m === 'finale' && place === 'table') EXTRA.slice(0, v.extra).forEach(([ex, ey, eh], j) => { if (f.chorusBeats >= 4 + j * 4) flames.push({ fx: ex, fb: ey - eh, fh: 13, on: true, i: 10 + j, body: eh }); });
		// 2. darkness, then candlelight lets the picture back in around each flame
		const dark = place === 'window' ? 0.5 : place === 'mirror' ? 0.58 : m === 'gutter' ? 0.9 : m === 'light' ? 0.88 : m === 'snuff' ? 0.8 : 0.72 - (f.chorus ? 0.12 : 0) - (m === 'finale' ? 0.15 : 0);
		c.drawImage(scene, 0, 0);
		c.fillStyle = K.ink; c.globalAlpha = dark; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
		lc.globalCompositeOperation = 'source-over'; lc.clearRect(0, 0, W, H);
		lc.globalCompositeOperation = 'lighter';
		const pools: [number, number, number][] = [];
		for (const fl of flames) if (fl.on) {
			const [sx, sy] = toScreen(fl.fx, fl.fb - fl.fh * 0.5), r = (fl.fh * 4.5 + 40) * K2 * cs.power * (0.94 + 0.06 * Math.sin(f.t * 13 + fl.i)) * (1 + (f.chorus ? f.kick * 0.12 : 0));
			pools.push([sx, sy, r]);
			const gr = lc.createRadialGradient(sx, sy, 0, sx, sy, r); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
			lc.fillStyle = gr; lc.fillRect(sx - r, sy - r, r * 2, r * 2);
		}
		// a match flaring in the dark before the first candle
		if (m === 'light' && cs.strike > -0.5 && cs.strike < f.spb * 2.5 && place === 'table') {
			const [sx, sy] = toScreen(150, 175), r = 70 * Math.min(1, (cs.strike + 0.5) * 3);
			const gr = lc.createRadialGradient(sx, sy, 0, sx, sy, r); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
			lc.fillStyle = gr; lc.fillRect(sx - r, sy - r, r * 2, r * 2);
		}
		lc.globalCompositeOperation = 'source-in'; lc.drawImage(scene, 0, 0); lc.globalCompositeOperation = 'source-over';
		c.drawImage(lit, 0, 0);
		// 3. flames and their warmth
		c.save(); c.translate(-cm.cx, -cm.cy); c.scale(K2, K2);
		const handX = handAt(m, place, f)?.[0];
		for (const fl of flames) {
			if (fl.body) { c.fillStyle = K.cream; c.fillRect(fl.fx - 3, fl.fb, 6, fl.body); c.fillStyle = K.honey; c.fillRect(fl.fx + 1, fl.fb, 2, fl.body); c.fillStyle = K.copper; c.fillRect(fl.fx - 5, fl.fb + fl.body, 10, 2); }
			if (fl.on) {
				let lean = Math.sin(f.t * 0.8 + fl.i) * 0.15 + (m === 'gutter' ? Math.sin(f.t * 1.7) * 0.8 : 0);
				if (v.uncanny === 'lean' && handX != null) lean += clamp((handX - fl.fx) / 200, -0.6, 0.6);
				flame(c, fl.fx, fl.fb, fl.fh, cs.power, lean, f, fl.i);
				glow(c, fl.fx, fl.fb - fl.fh * 0.5, fl.fh * 2.2, K.honey, 0.35 * cs.power + (f.chorus ? f.kick * 0.15 : 0));
			} else {
				const outAt = m === 'snuff' ? f.secLen * (fl.i === 1 ? 0.3 : 0.6) : -99;
				snuffed(c, fl.fx, fl.fb, fl.fh, m === 'snuff' && place === 'table' ? f.secT - outAt : -1, f);
			}
		}
		if (m === 'light' && place === 'table' && cs.strike > -0.3 && cs.strike < f.spb * 2.5) {
			// the match: a stick, a head that flares and burns down
			const k = clamp(cs.strike / (f.spb * 2.5)), mx = lerp(165, 125, smooth(0, 0.6, k)), my = lerp(200, 180, smooth(0, 0.6, k));
			c.strokeStyle = K.ochre; c.lineWidth = 1; c.beginPath(); c.moveTo(mx, my); c.lineTo(mx + 14, my + 12); c.stroke();
			flame(c, mx, my, 10 * (1 - k * 0.5), 1, -0.3, f, 9);
		}
		// the green bottle on the table breathes with the music
		if (place === 'table') glow(c, 255, 235, 60, K.green, (0.1 + f.energy * 0.12 + (f.chorus ? f.kick * 0.15 : 0)) * (m === 'gutter' ? 1.6 : 1));
		if (place === 'window') { glow(c, 276, 80, 40, K.pale, 0.35); glow(c, 255, 200, 150, K.pale, 0.08); }
		if (place === 'glass') glow(c, 355, 260, 90, K.green, 0.12 + (f.chorus ? f.kick * 0.15 : 0));
		c.restore();
		// 4. moths around the lights
		swarm(g, m, place, pools, cm, K2);
		// 5. the uncanny: a shadow crossing the wall
		if (v.uncanny === 'shadow' && (m === 'mirror' || m === 'gutter' || m === 'rest') && place !== 'window') {
			const k = ((f.secT / (f.spb * 32)) % 1);
			if (k < 0.5) { const sx = lerp(-W * 0.6, W * 1.4, k * 2); const gr = c.createLinearGradient(sx - 60, 0, sx + 60, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, 'rgba(11,7,5,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, H); }
		}
		return cm;
	}

	/** Where the hand is (picture pixels), when it is in this picture. */
	function handAt(m: Mood, place: Place, f: Frame): [number, number, Img | undefined, boolean] | null {
		const k = clamp(f.secT / Math.max(1, f.secLen));
		const R = anim.hand_reach, C = anim.hand_curl, Rest = anim.hand_rest, G = anim.hand_glass;
		if (place === 'table' && m === 'hand' && R) {
			// it comes in from the right, slowly, reaching for the candle; at the end its fingers close on nothing
			const enter = smooth(0, 0.55, k), fi = k < 0.6 ? Math.floor(smooth(0, 0.6, k) * 4.99) : 4 + Math.floor(smooth(0.6, 0.95, k) * 4.99);
			return [lerp(600, 410, enter), lerp(300, 262, enter), R[Math.min(R.length - 1, fi)], false];
		}
		if (place === 'table' && (m === 'rest' || (m === 'gutter' && f.progress > 0.4)) && Rest) return [345, 318 + Math.sin(f.t * 0.6) * 1.5, Rest[v.rest % Rest.length], false];
		if (place === 'table' && m === 'finale' && G) { const up = f.chorus ? Math.round(Math.sin(f.bar * Math.PI) * 6) : 0; return [430, 340 - up, G[v.hold % G.length], true]; }
		if (place === 'table' && m === 'snuff' && C && k < 0.5) return [lerp(390, 620, smooth(0.2, 0.5, k)), 300, C[Math.min(C.length - 1, Math.floor(f.beat / 2) % C.length)], false];
		if (place === 'glass' && (m === 'hold' || m === 'hand') && R) {
			// from the left, to the tumbler; it closes around it and holds
			const enter = smooth(0, 0.4, k), fi = k < 0.4 ? Math.floor(smooth(0, 0.4, k) * 4.99) : 5 + Math.floor((f.beat / 4) % 4);
			return [lerp(-80, 80, enter), lerp(240, 262, enter), R[Math.min(R.length - 1, fi)], true];
		}
		if (place === 'glass' && m === 'finale' && C) return [90, 250, C[Math.floor(f.beat) % C.length], false];
		return null;
	}
	function hands(c: CanvasRenderingContext2D, m: Mood, place: Place, f: Frame) {
		const h = handAt(m, place, f); if (!h || !h[2]) return;
		spr(c, h[2], h[0], h[1], { ax: 0.5, ay: 0.5, flip: h[3] });
	}
	/** Outside the window: rain on the glass, snow, fog or a clear moon; moths pressed to the pane. */
	function windowView(c: CanvasRenderingContext2D, f: Frame) {
		const [gx, gy, gw, gh] = WINDOW.glass;
		c.save(); c.beginPath(); c.rect(gx, gy, gw, gh); c.clip();
		if (v.weather === 'rain') { c.fillStyle = K.pale; particles(28, 61, f.t, 2.5, (i, age, r1, r2) => { c.globalAlpha = 1; const xx = gx + r1 * gw, yy = gy + age * age * gh; c.fillRect(Math.round(xx + Math.sin(yy * 0.1) * 1), Math.round(yy), 1, 2 + Math.round(r2 * 3)); }); }
		else if (v.weather === 'snow') { c.fillStyle = K.bone; particles(30, 63, f.t, 7, (i, age, r1, r2) => { c.globalAlpha = 0.8; c.fillRect(Math.round(gx + r1 * gw + Math.sin(age * 5 + i) * 4), Math.round(gy + age * gh), 1, 1); }); }
		else if (v.weather === 'fog') { c.fillStyle = K.pale; c.globalAlpha = 0.12 + 0.05 * Math.sin(f.t * 0.4); c.fillRect(gx, gy + gh * 0.3, gw, gh * 0.7); }
		c.globalAlpha = 1; c.restore();
		// moths on the outside of the glass, crawling, now and then fluttering
		const n = 2 + Math.floor(f.progress * 5);
		for (let i = 0; i < n; i++) {
			const im = big[v.big[i % v.big.length] % Math.max(1, big.length)]; if (!im) continue;
			const crawl = Math.floor(f.t / 3 + i * 7), jump = hash(crawl, i);
			const mx = 150 + ((i * 67 + Math.floor(jump * 40)) % 190), my = 60 + ((i * 97 + Math.floor(hash(crawl, i + 9) * 40)) % 340);
			const flutter = Math.sin(f.t * 22 + i) * (hash(Math.floor(f.t * 2), i) < 0.2 ? 1 : 0.06);
			spr(c, im, mx, my, { ax: 0.5, ay: 0.5, s: 0.5, sx: 0.5 * (0.75 + 0.25 * flutter), a: 0.9 });
		}
	}
	/** The mirror: the room behind, darker; its candle sometimes not in step with the real one. */
	function mirrorView(c: CanvasRenderingContext2D, m: Mood, f: Frame, lit: boolean) {
		const { cx, cy, rx, ry } = MIRROR;
		c.save(); c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, TAU); c.clip();
		// the reflected candle, back in the glass: lit when the real one is out, or flickering on its own beat
		const odd = v.uncanny === 'mirror' || m === 'mirror';
		const on = odd ? (lit ? Math.sin(f.t * 0.7) > -0.3 : true) : lit;
		if (on) {
			const fx = 205, fb = 250, pw = odd ? 0.6 + 0.4 * Math.abs(Math.sin(f.t * 0.37 * TAU)) : 1;
			glow(c, fx, fb - 8, 50, K.honey, 0.25 * pw); flame(c, fx, fb, 14, pw, odd ? -0.25 : 0.1, f, 5);
			c.fillStyle = K.cream; c.globalAlpha = 0.5; c.fillRect(fx - 4, fb, 8, 20); c.globalAlpha = 1;
		}
		// a hand in the glass, resting where no hand is on this side
		const Rest = anim.hand_rest;
		if (Rest && (m === 'mirror' || m === 'finale') && Math.sin(f.t * 0.21) > 0.2) spr(c, flat(Rest[(v.rest + 1) % Rest.length], K.umber), cx + 20, cy + 70, { ax: 0.5, ay: 0.5, a: 0.5, flip: true });
		c.restore();
	}
	/** Moths around the lights: each orbits a flame, wobbling; more as the night goes on. */
	function swarm(g: WG, m: Mood, place: Place, pools: [number, number, number][], cm: { cx: number; cy: number }, s: number) {
		const { c, W, H, f } = g;
		let n = mothCount(m, f);
		if (place === 'window') n = Math.min(n, 4);
		if (!pools.length) { pools = [[W * 0.5, H * 0.4, 80]]; n = Math.min(n, 3); }
		const close = place === 'candle' ? 1 : s > 1 ? 0.8 : 0;
		for (let i = 0; i < n; i++) {
			const [px, py, r] = pools[i % pools.length];
			const sp = (0.5 + hash(i, 1) * 0.9) * (f.chorus ? 1.5 : 1) * (hash(i, 2) < 0.5 ? 1 : -1);
			const rr = r * (0.25 + hash(i, 3) * 0.6) * (m === 'finale' ? 1.2 : 1);
			// a moth that has just arrived spirals in from outside
			const born = hash(i, 4) * 6, age = f.secT - born, inK = m === 'light' ? clamp(age / 4) : 1;
			const ang = f.t * sp + i * 2.4, wob = Math.sin(f.t * 3.3 + i) * rr * 0.2;
			let mx = px + Math.cos(ang) * (rr + wob) + (1 - inK) * W, my = py + Math.sin(ang * 1.3) * (rr * 0.6 + wob) - (1 - inK) * H * 0.3;
			if (m === 'snuff') { const k = f.secT / f.secLen; mx = lerp(mx, W * 1.2, smooth(0.2, 1, k + hash(i, 6) * 0.2)); my = lerp(my, -20, smooth(0.4, 1, k)); }
			const d = Math.hypot(mx - px, my - py) / Math.max(20, r), light = clamp(1.1 - d) * (place === 'window' ? 0.6 : 1);
			const sz = (close ? 1.4 + hash(i, 5) * 0.8 : 0.55 + hash(i, 5) * 0.35) * (m === 'finale' && hash(i, 7) < 0.15 ? 1.6 : 1);
			// the big ones, close up, are the generated big moths
			if (close && big.length && i % 2 === 0) {
				const im = big[v.big[i % v.big.length] % big.length], flapK = Math.abs(Math.sin(f.t * 16 + i));
				spr(c, flat(im, K.soot), mx, my, { ax: 0.5, ay: 0.5, sx: 0.5 + 0.5 * flapK, sy: 1, a: 1 - light * 0.8 });
				spr(c, im, mx, my, { ax: 0.5, ay: 0.5, sx: 0.5 + 0.5 * flapK, sy: 1, a: light });
			} else moth(c, mx, my, i, light, f, sz);
		}
		void cm;
	}

	return {
		pal: TONES[v.tone] ?? undefined,
		draw(g: WG) {
			const { c, W, H, f, post } = g;
			const m = chapters[f.secI] ?? 'swell', place = placeOf(m, f);
			c.fillStyle = K.ink; c.fillRect(0, 0, W, H);
			const cm = picture(g, m, place);
			// the home-movie camera: REC, the tape counter (never a calendar date), a wobble of tracking
			if (v.camera === 'tape') {
				const mins = 20 * 60 + 47 + f.t / 60;
				if (Math.floor(g.time * 1.5) % 2 === 0) { c.fillStyle = K.red; c.fillRect(7, 7, 4, 4); }
				text(c, 'REC', 14, 6, K.bone);
				text(c, `SP  0:${String(Math.floor(f.t / 60)).padStart(2, '0')}:${String(Math.floor(f.t) % 60).padStart(2, '0')}`, 6, H - 12, K.bone);
				const ty = Math.round(H - ((g.time * 7) % (H + 40)));
				c.globalAlpha = 0.16; c.fillStyle = K.bone; for (let xx = 0; xx < W; xx += 2) if (hash(xx, Math.floor(g.time * 10)) < 0.4) c.fillRect(xx, ty, 2, 1); c.globalAlpha = 1;
				post.wobble = [0.6, 2, 3];
			}
			// film grain in the dark
			c.fillStyle = K.brown; particles(40, 71, g.time * 8, 1, (i, age, r1, r2) => { c.globalAlpha = 0.35; c.fillRect(Math.floor(r1 * W), Math.floor(r2 * H), 1, 1); }); c.globalAlpha = 1;
			// a chorus landing: a soft bloom of candlelight; the last one, everything at once
			if (f.drop > 0) post.flash = [f.finale ? K.cream : K.honey, f.drop * f.drop * (f.finale ? 0.4 : 0.25)];
			if (f.runup > 0) post.zoom = 1 + f.runup * 0.05;
			if (f.chorus) post.zoom = 1 + f.barKick * 0.01;
			if (m === 'gutter') post.wobble = [0.8, 1, 1.5];
			// cuts: two frames of black between places, a breath of black on a new framing
			if ((f.secI > 0 && f.secT < 0.06) || cm.since < 0.04) post.fade = 1;
			post.fade = Math.max(post.fade, f.t < 2 ? 1 - f.t / 2 : 0, smooth(f.d - 5, f.d, f.t));
			post.crt = v.camera === 'tape' ? 0.75 : 0.55; post.dither = 0.1;
		},
	};
}

const world: WorldDef = {
	id: 'annabel', pal: PAL, short: 180,
	img: { table: 'table.png', candle: 'candle.png', window: 'window.png', mirror: 'mirror.png', glass: 'glass.png' },
	anim: {
		hand_reach: ['hand_reach.png', 9], hand_curl: ['hand_curl.png', 9], hand_rest: ['hand_rest.png', 4], hand_glass: ['hand_glass.png', 4],
		flap_a: ['flap_a.png', 7], flap_b: ['flap_b.png', 7], flap_c: ['flap_c.png', 7], moths: ['moths.png', 16], moth_big: ['moth_big.png', 16],
	},
	create,
};
export default world;
