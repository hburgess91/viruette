// SHOWROOM: a shop window at night. A boutique's display lit cobalt behind gold-framed glass, across a wet street:
// plaster busts on white plinths under ceiling spotlights, velvet behind them, rain on the glass and the street's
// lights sliding over it. In the middle stands the home page's own bust, and in the choruses its heads change.
//
// Every song gets its own night (see `version`): the colour the window is lit (cobalt, teal, crimson,
// emerald, sodium), the weather on the glass, how the spotlights play the chorus (a chase, a sweep, alternating,
// all of them converging), how the display moves (busts turning to look at you, the heads changing, the busts
// shuffling between plinths, the plinths rising and falling like a meter), what is written on the glass, who walks
// past, and the camera it was shot on: a camcorder held up on the pavement (the songs are demos: home movies),
// a steady film camera, or the shop's own security camera switching between its views.
//
// Sections choose where we stand: across the road for the intro and outro, at the glass for verses, close on one
// bust, and with the eyes focused on the rain on the glass for bridges. The run-up switches the spotlights on one
// by one; the chorus lands in a blackout and every light snaps on at once; the last chorus throws gold.
import type { WorldDef, WG, Ctx } from '../world.ts';
import { clamp, glow, hash, lerp, smooth, spr, TAU, beam, particles, rng, flat, type Img } from '../kit.ts';
import { text, textWidth } from '../font.ts';

const PAL = ['#04060f', '#0a1230', '#10205a', '#1a3290', '#2747c4', '#3f66e0', '#7894ec', '#b8c8f4', '#e6ecfb', '#f7f8fc', '#c9a64a', '#f3dd8a', '#8a8f9a', '#d8dbe0'];
const K = { ink: PAL[0], night: PAL[1], navy: PAL[2], deep: PAL[3], cobalt: PAL[4], blue: PAL[5], sky: PAL[6], pale: PAL[7], ice: PAL[8], white: PAL[9], gold: PAL[10], goldL: PAL[11], grey: PAL[12], silver: PAL[13] };
// the song's light: the same window lit another colour (ten-step ramp, dark to light; gold and silver stay)
const TONES: Record<string, string[] | null> = {
	cobalt: null,
	violet: ['#07040f', '#140a2a', '#22114a', '#371b72', '#5428a6', '#7444cc', '#9a76e0', '#c4b2f0', '#ebe4fb', '#faf8fd'],
	teal: ['#030b0c', '#082024', '#0d363c', '#11525a', '#147482', '#2196a3', '#5cbcc4', '#a6dde0', '#e0f4f4', '#f6fcfc'],
	crimson: ['#0d0406', '#240a10', '#3e0f1a', '#621528', '#8e1c38', '#b8304c', '#d8667a', '#eeaab4', '#fae3e6', '#fdf7f8'],
	emerald: ['#030c07', '#092417', '#0e3a24', '#145634', '#1b7a48', '#2c9c60', '#62bf88', '#a9dfbd', '#e2f6ea', '#f6fcf8'],
	sodium: ['#0c0703', '#22140a', '#3a2210', '#583418', '#7c4a1e', '#a0662a', '#c48c4a', '#e2bb86', '#f7e6cc', '#fdf8f0'],
	cctv: ['#040605', '#0d120f', '#18201b', '#26302a', '#38453d', '#4f5f55', '#6e8075', '#97a89c', '#c6d3c9', '#eef4ef'],
};
// the window picture (front.png) and where its glass is
const GX0 = 46, GY0 = 50, GX1 = 388, GY1 = 405, FLOOR = 394, CEIL = GY0 + 4;
// the shopfront across the road: landscape and portrait pictures, each with its display pane
const STREET = { pic: 'street', pane: [182, 91, 295, 155], feet: 195, road: 205, lamp: [104, 60] };
const TALL = { pic: 'tall', pane: [145, 358, 223, 463], feet: 528, road: 560, lamp: [284, 316] };
const HEAD_N = 6;
// the home page's bust is drawn bigger than the shop's own: in the display it stands at this scale, up close at its own
const HS = 0.72;
type Shot = 'street' | 'window' | 'close' | 'glass';
type Mode = 'turn' | 'heads' | 'shuffle' | 'rise';
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/** The song's own night in the window, chosen once from its number. */
function version(n: number) {
	const r = rng(n * 7919 + 29), pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
	const camera = pick(['camcorder', 'camcorder', 'camcorder', 'film', 'cctv'] as const);
	const tone = camera === 'cctv' ? 'cctv' : pick(['cobalt', 'cobalt', 'cobalt', 'teal', 'crimson', 'emerald', 'sodium']);
	const heads = [-1, 0, 1, 2, 3, 4, 5]; for (let i = heads.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [heads[i], heads[j]] = [heads[j], heads[i]]; }
	// who stands where: the home page's bust in the middle (most nights), turning busts and posing busts either side
	const sideKinds = [pick(['turn', 'tilt', 'pose'] as const), pick(['turn', 'tilt', 'pose'] as const)];
	return {
		tone, camera,
		weather: pick(['rain', 'rain', 'downpour', 'drizzle', 'snow', 'clear'] as const),
		lights: pick(['chase', 'sweep', 'alternate', 'converge'] as const),
		mode: pick(['turn', 'heads', 'heads', 'shuffle', 'rise'] as const) as Mode,
		hero: r() < 0.8, sideKinds, poses: [Math.floor(r() * 6), Math.floor(r() * 6)],
		hats: r() < 0.6, hatPick: [Math.floor(r() * 15), Math.floor(r() * 15)],
		sign: pick(['title', 'title', 'open', 'none'] as const),
		intro: pick(['street', 'street', 'glass', 'close'] as const),
		passers: pick(['umbrellas', 'umbrellas', 'few', 'none'] as const),
		heads, date: [Math.floor(r() * 12), 1 + Math.floor(r() * 28), Math.floor(r() * 4)] as const,
		beamCol: pick(['white', 'white', 'pale', 'gold'] as const),
		push: r() < 0.5, // choruses push in close on the downbeat of every other bar
	};
}

function create(x: Ctx) {
	const { img, anim, a, meta } = x, v = version(x.variant);
	const title = (meta.t || '').toUpperCase();
	const year = meta.y || '';
	const H0 = anim.heads ?? [], TURN = anim.turn ?? [], TILT = anim.tilt ?? [], POSES = anim.poses ?? [], HATS = anim.hats ?? [], WALK = (anim.walk ?? []).slice(1), CAR = anim.car ?? [];
	// the shot for each section, and within it a cut on every few bars
	const isCh = (k: string) => k === 'chorus' || k === 'peak';
	const chs = a.s.filter((s) => isCh(s[2]));
	const base: Shot[] = a.s.map(([s0, s1, kind], i) => {
		if (kind === 'intro' || (i === 0 && !isCh(kind))) return v.intro;
		if (kind === 'outro' || (i === a.s.length - 1 && !isCh(kind))) return 'street';
		if (kind === 'bridge') return 'glass';
		if (isCh(kind)) return 'window';
		return 'window';
	});
	// the display: a slot per plinth. x, plinth width, resting height, what stands on it
	type Slot = { x: number; w: number; h: number; kind: 'hero' | 'turn' | 'tilt' | 'pose'; pose: number; flip: boolean };
	const slots: Slot[] = [
		{ x: 128, w: 64, h: 96, kind: v.sideKinds[0], pose: v.poses[0], flip: true },
		{ x: 217, w: v.hero ? 70 : 64, h: v.hero ? 52 : 70, kind: v.hero ? 'hero' : 'turn', pose: 0, flip: false },
		{ x: 306, w: 64, h: 112, kind: v.sideKinds[1], pose: v.poses[1], flip: false },
	];
	// the three spotlights, over the plinths
	const spots = slots.map((s, i) => ({ x: s.x + (i - 1) * 6, on: 0, aim: 0 }));
	// the home page's bust and its heads brought down to the display's scale: averaged down, then made solid again
	const shrink = (im: Img | undefined) => {
		const cv = document.createElement('canvas'); if (!im) return cv;
		cv.width = Math.round(im.width * HS); cv.height = Math.round(im.height * HS);
		const q = cv.getContext('2d', { willReadFrequently: true })!; q.imageSmoothingEnabled = true; q.drawImage(im, 0, 0, cv.width, cv.height);
		const d = q.getImageData(0, 0, cv.width, cv.height); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 110 ? 255 : 0; q.putImageData(d, 0, 0);
		return cv;
	};
	const heroS = shrink(img.hero), headsS = H0.map(shrink);
	const win = document.createElement('canvas'); win.width = win.height = 512;
	const wc = win.getContext('2d')!; wc.imageSmoothingEnabled = false;
	const blur = document.createElement('canvas'); blur.width = 128; blur.height = 128;
	const bc = blur.getContext('2d')!;
	let lastShot = '', shotAt = 0, camN = 1;
	// where each bust stands (slot index), shuffled on bars in a shuffling chorus
	let order = [0, 1, 2], orderBar = -1, prevOrder = [0, 1, 2], orderAt = -9;
	let blackout = -9;

	/** How lit the window is: dim in quiet verses, full in choruses, closing up at the end. */
	function spotTargets(f: WG['f']) {
		const n = spots.length, beat = Math.floor(f.beat), bar = Math.floor(f.bar);
		const out = spots.map(() => 0);
		const closing = smooth(f.d - 14, f.d - 3, f.t);
		if (f.chorus) {
			for (let i = 0; i < n; i++) {
				switch (v.lights) {
					case 'chase': out[i] = (beat % n) === i || f.inBar === 0 ? 1 : 0.25; break;
					case 'alternate': out[i] = (i + beat) % 2 === 0 ? 1 : 0.3; break;
					case 'sweep': out[i] = 1; break;
					default: out[i] = f.inBar === 0 ? 1 : i === 1 ? 1 : 0.55;
				}
				if (f.finale || f.drop > 0.2) out[i] = 1;
			}
		} else if (f.runup > 0) {
			// switched on one by one through the run-up, flickering as they catch
			for (let i = 0; i < n; i++) { const k = f.runup * (n + 1) - i - 0.5; out[i] = k > 0 ? (k < 0.4 && hash(Math.floor(f.t * 20), i) < 0.5 ? 0.1 : 1) : 0.08; }
		} else {
			// one bust is shown at a time, a new one every four bars; the others keep a little light
			const feat = Math.floor(bar / 4 + f.secI) % n, lvl = f.kind === 'intro' ? 0.6 : f.alt ? 0.7 : 0.85;
			for (let i = 0; i < n; i++) out[i] = i === feat ? lvl : 0.12 + f.level * 0.2;
		}
		for (let i = 0; i < n; i++) out[i] *= 1 - (i === 1 ? smooth(f.d - 6, f.d - 2, f.t) : closing);
		return out;
	}

	/** The display itself, drawn in the window picture's own pixels. */
	function display(g: WG, light: number[]) {
		const { f } = g, c = wc;
		c.clearRect(0, 0, 512, 512);
		c.save(); c.beginPath(); c.rect(GX0, GY0 - 10, GX1 - GX0 + 12, GY1 - GY0 + 30); c.clip();
		// the room behind the glass
		const amb = clamp(0.25 + light.reduce((s, l) => s + l, 0) / light.length * 0.75);
		let gr = c.createLinearGradient(0, GY0, 0, GY1);
		gr.addColorStop(0, K.ink); gr.addColorStop(0.7, amb > 0.5 ? K.navy : K.night); gr.addColorStop(1, K.ink);
		c.fillStyle = gr; c.fillRect(GX0, GY0 - 10, GX1 - GX0 + 12, GY1 - GY0 + 30);
		// velvet, swaying a touch, lit where the spots fall
		const cu = img.curtain;
		if (cu) {
			const sway = Math.round(Math.sin(f.t * 0.4) * 1.5);
			spr(c, cu, (GX0 + GX1) / 2 + sway, FLOOR - 52, { a: 0.55 + amb * 0.45 });
		}
		slots.forEach((s, i) => { glow(c, s.x, FLOOR - s.h - 60, 70, K.blue, 0.22 * light[i]); });
		// the floor: polished, catching the light
		gr = c.createLinearGradient(0, FLOOR - 50, 0, GY1 + 20); gr.addColorStop(0, K.deep); gr.addColorStop(1, K.night);
		c.fillStyle = gr; c.fillRect(GX0, FLOOR - 44, GX1 - GX0 + 12, GY1 - FLOOR + 64);
		c.fillStyle = K.navy; c.fillRect(GX0, FLOOR - 44, GX1 - GX0 + 12, 2);
		// a low step across the back for the hat stands
		if (v.hats) { c.fillStyle = K.night; c.fillRect(GX0, FLOOR - 58, GX1 - GX0 + 12, 14); c.fillStyle = K.deep; c.fillRect(GX0, FLOOR - 58, GX1 - GX0 + 12, 1); }
		if (v.hats) [[70, 0], [364, 1]].forEach(([hx, k]) => {
			const which = (v.hatPick[k] + (f.chorus ? Math.floor(f.bar / 2) : 0)) % Math.max(1, HATS.length);
			spr(c, HATS[which], hx, FLOOR - 57, { flip: k === 1 });
			spr(c, HATS[which] && flat(HATS[which], K.ink), hx, FLOOR - 57, { flip: k === 1, a: 0.5 * (1 - amb) });
		});
		// plinths and busts, each in its own light
		const shuf = v.mode === 'shuffle' && f.chorus, move = clamp((f.t - orderAt) / Math.max(0.1, f.spb * 0.5));
		slots.forEach((s, i) => {
			// the plinth: rises and falls with the bars in a rising chorus, jumps when the chorus lands
			let h = s.h;
			if (f.chorus && (v.mode === 'rise' || f.finale)) h = s.h + Math.round(Math.sin((Math.floor(f.beat) + i * 1.7) * 1.3) * 18 * (i === 1 ? 0.4 : 1));
			if (f.drop > 0) h += Math.round(f.drop * f.drop * 10);
			const L = light[i], top = FLOOR - h, w = s.w;
			// reflection on the floor
			c.globalAlpha = 0.18 + 0.2 * L; c.fillStyle = K.pale; c.fillRect(s.x - w / 2 + 2, FLOOR, w - 4, Math.min(30, h / 3)); c.globalAlpha = 1;
			const face = lerpHex(K.deep, K.ice, 0.3 + 0.7 * L), side = lerpHex(K.night, K.sky, 0.2 + 0.6 * L), lid = lerpHex(K.deep, K.white, 0.35 + 0.65 * L);
			// lit from above: bright under the lid, falling into the dark toward the floor
			const pg = c.createLinearGradient(0, top, 0, FLOOR); pg.addColorStop(0, face); pg.addColorStop(0.55, lerpHex(K.navy, K.pale, 0.15 + 0.5 * L)); pg.addColorStop(1, K.night);
			c.fillStyle = pg; c.fillRect(Math.round(s.x - w / 2), top, w, h);
			const sg = c.createLinearGradient(0, top, 0, FLOOR); sg.addColorStop(0, side); sg.addColorStop(1, K.ink);
			c.fillStyle = sg; c.fillRect(Math.round(s.x + w / 2 - 9), top, 9, h);
			c.fillStyle = lid; c.fillRect(Math.round(s.x - w / 2), top - 4, w, 4);
			c.fillStyle = K.ink; c.globalAlpha = 0.35; c.fillRect(Math.round(s.x - w / 2), FLOOR - 3, w, 3); c.globalAlpha = 1;
			// who stands here: a shuffling chorus slides the busts to new plinths on each bar
			let who = slots[shuf ? order[i] : i], bx = s.x;
			if (shuf && move < 1) { const from = prevOrder.indexOf(order[i]); bx = lerp(slots[from >= 0 ? from : i].x, s.x, smooth(0, 1, move)); }
			bust(g, c, who, bx, top - 3, L, i);
		});
		// the spotlights in the ceiling and their beams
		const col = v.beamCol === 'gold' || f.finale ? K.goldL : v.beamCol === 'pale' ? K.pale : K.white;
		c.fillStyle = K.ink; c.fillRect(GX0, GY0 - 10, GX1 - GX0 + 12, CEIL - GY0 + 14);
		c.fillStyle = K.gold; c.fillRect(GX0, CEIL + 3, GX1 - GX0 + 12, 1);
		spots.forEach((sp, i) => {
			const s = slots[i], L = light[i];
			let ang = -Math.atan2(s.x - sp.x, FLOOR - s.h - 70 - CEIL) * 0.9;
			if (f.chorus && v.lights === 'sweep') ang += Math.sin(f.beat * Math.PI / 2 + i * 1.3) * 0.35;
			if (v.lights === 'converge' && f.chorus && f.inBar === 0) ang = -Math.atan2(217 - sp.x, 220) * 1;
			if (!f.chorus) ang += Math.sin(f.t * 0.3 + i * 2) * 0.06;
			sp.aim = ang;
			c.fillStyle = K.night; c.fillRect(sp.x - 6, CEIL, 12, 6);
			c.fillStyle = L > 0.4 ? K.white : K.deep; c.fillRect(sp.x - 4, CEIL + 6, 8, 2);
			if (L > 0.05) {
				glow(c, sp.x, CEIL + 7, 18 + L * 10, col, 0.5 * L);
				beam(c, sp.x, CEIL + 8, ang, FLOOR - CEIL + 10, 78 + (f.chorus ? f.kick * 14 : 0), col, (f.chorus ? 0.42 : 0.3) * L + (f.chorus ? 0.12 * f.kick : 0));
				// the pool it throws on the floor
				const px = sp.x - Math.tan(ang) * (FLOOR - CEIL);
				glow(c, px, FLOOR + 2, 40, col, 0.18 * L);
			}
		});
		// gold dust in the beams in the last chorus
		if (f.finale) particles(50, 17, f.t, 3, (i, age, r1, r2) => { c.fillStyle = r2 < 0.5 ? K.goldL : K.gold; c.fillRect(Math.round(GX0 + r1 * (GX1 - GX0)), Math.round(CEIL + age * (FLOOR - CEIL)), 1, 1 + (Math.sin(age * 30 + i) > 0.6 ? 1 : 0)); });
		c.restore();
	}

	/** One bust on its plinth: its pose for this moment, darkened when its light is off. */
	function bust(g: WG, c: CanvasRenderingContext2D, s: Slot, x: number, y: number, L: number, slot: number, big = 0) {
		const { f } = g, beat = Math.floor(f.beat);
		let im: Img | undefined, flip = s.flip, head: Img | undefined;
		if (s.kind === 'hero') {
			im = big ? img.hero : heroS;
			// the heads: the bare cut bust in the verses (or the song's first head); in a chorus a new head on every bar,
			// on every beat in the last; in a 'heads' night always on
			const step = f.chorus ? (f.finale ? beat : Math.floor(f.bar)) + f.chorusN * 3 : v.mode === 'heads' ? Math.floor(f.bar / 8) : 0;
			const k = v.heads[((step % v.heads.length) + v.heads.length) % v.heads.length];
			if ((f.chorus || v.mode === 'heads') && k >= 0) head = (big ? H0 : headsS)[k % Math.max(1, HEAD_N)];
		} else if (s.kind === 'turn') {
			const n = TURN.length || 1;
			// at rest the busts look away; in a turning chorus they snap round to a new angle on every beat, to face you on the bar
			let fr = 1;
			if (f.chorus && (v.mode === 'turn' || f.finale)) fr = f.inBar === 0 ? 4 : [2, 6, 8, 0][(beat + slot) % 4];
			else if (f.chorus) fr = f.inBar === 0 ? 4 : 3;
			else fr = Math.round(2 + Math.sin(f.t * 0.15 + slot) * 2);
			im = TURN[clamp(fr, 0, n - 1)];
		} else if (s.kind === 'tilt') {
			const n = TILT.length || 1;
			const fr = f.chorus ? [0, 3, 5, 8][(beat + slot) % 4] : Math.floor(((f.bar / 8 + slot * 0.3) % 1) * n);
			im = TILT[clamp(fr, 0, n - 1)];
		} else {
			const n = POSES.length || 1;
			im = POSES[(s.pose + (f.chorus ? Math.floor(f.bar) : Math.floor(f.bar / 8))) % n];
		}
		if (!im) return;
		const bob = f.chorus && v.mode !== 'shuffle' && f.inBar === 0 ? Math.round(-f.kick * 2) : 0;
		const sc = big || 1, yy = y + bob * sc;
		spr(c, im, x, yy, { flip, s: sc });
		if (head) spr(c, head, x, yy, { flip, s: sc });
		// out of the light the plaster goes the window's own dark blue
		// (multiplied, so the shading stays: a few steps of darkness, each one cached tint)
		const step = Math.round(clamp(1 - L) * 5);
		if (step > 0) {
			const col = SHADE[step];
			c.save(); c.globalCompositeOperation = 'multiply';
			spr(c, flat(im, col), x, yy, { flip, s: sc }); if (head) spr(c, flat(head, col), x, yy, { flip, s: sc });
			c.restore();
		}
	}

	/** The glass: what is written on it, reflections of the street sliding over it. Drawn in the window's pixels. */
	function glassMarks(g: WG) {
		const { f } = g, c = wc;
		c.save(); c.beginPath(); c.rect(GX0, GY0 - 10, GX1 - GX0 + 12, GY1 - GY0 + 30); c.clip();
		// two long glints, and a car's lights sweeping across now and then
		c.globalCompositeOperation = 'lighter';
		c.fillStyle = K.navy; c.globalAlpha = 0.5;
		for (const [x0, w] of [[GX0 + 20, 10], [GX0 + 44, 4]]) { c.beginPath(); c.moveTo(x0, GY0); c.lineTo(x0 + w, GY0); c.lineTo(x0 + w - 90, GY0 + 140); c.lineTo(x0 - 90, GY0 + 140); c.closePath(); c.fill(); }
		const carK = (f.t / (f.spb * 16)) % 1, carOn = hash(Math.floor(f.t / (f.spb * 16)), 9) < 0.55;
		if (carOn) { const cx = lerp(GX1 + 120, GX0 - 160, carK); const gg = c.createLinearGradient(cx - 40, 0, cx + 40, 0); gg.addColorStop(0, 'rgba(0,0,0,0)'); gg.addColorStop(0.5, K.sky); gg.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = 0.22; c.fillStyle = gg; c.fillRect(cx - 40, GY0, 80, GY1 - GY0); }
		c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
		// people passing behind us, mirrored in the glass
		if (v.passers !== 'none') particles(v.passers === 'few' ? 1 : 2, 31, f.t, 9, (i, age, r1) => {
			const fr = WALK[Math.floor(f.t * 6 + i * 3) % Math.max(1, WALK.length)]; if (!fr) return;
			const dir = r1 < 0.5 ? 1 : -1, px = dir > 0 ? lerp(GX0 - 60, GX1 + 60, age) : lerp(GX1 + 60, GX0 - 60, age);
			spr(c, flat(fr, K.sky), px, GY1 + 10, { s: 3, flip: dir < 0, a: 0.12, snap: true });
		});
		// gold leaf on the glass: the song's name, or a neon OPEN that catches when the chorus lands
		if (v.sign === 'title' && title) {
			const k = textWidth(title, 3) <= GX1 - GX0 - 30 ? 3 : textWidth(title, 2) <= GX1 - GX0 - 30 ? 2 : 1, tw = textWidth(title, k);
			const tx = Math.round((GX0 + GX1) / 2 - tw / 2), ty = GY0 + 22;
			text(c, title, tx + 1, ty + 1, K.ink, k);
			text(c, title, tx, ty, K.gold, k);
			// a shine runs across the letters on the bar
			c.save(); c.beginPath(); c.rect(tx + ((f.bar % 1) * 1.6 - 0.3) * tw, ty, 6 * k, 7 * k); c.clip(); text(c, title, tx, ty, K.goldL, k); c.restore();
		} else if (v.sign === 'open') {
			const lit = f.chorus || f.runup > 0.5 ? (f.dropAge < 0.4 && hash(Math.floor(f.t * 25)) < 0.5 ? 0.2 : 1) : 0.15 + 0.1 * Math.sin(f.t * 0.6);
			const ox = GX1 - 70, oy = GY0 + 26;
			c.strokeStyle = K.grey; c.lineWidth = 1; c.beginPath(); c.moveTo(ox + 10, GY0); c.lineTo(ox + 10, oy); c.moveTo(ox + 48, GY0); c.lineTo(ox + 48, oy); c.stroke();
			c.fillStyle = K.night; c.fillRect(ox, oy, 58, 20);
			glow(c, ox + 29, oy + 10, 40, K.goldL, 0.35 * lit);
			text(c, 'OPEN', ox + 6, oy + 3, lit > 0.5 ? K.goldL : K.gold, 2);
		}
		c.restore();
	}

	/** Rain on the glass, in the picture's own pixels so drops stay one pixel at any distance. */
	function glassRain(g: WG, x0: number, y0: number, x1: number, y1: number, near = 1) {
		const { c, f } = g, w = x1 - x0, h = y1 - y0;
		if (w <= 0 || h <= 0) return;
		c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip();
		if (v.weather === 'snow') {
			// frost in the corners, flakes melting on the glass
			c.globalAlpha = 0.35; c.fillStyle = K.ice;
			for (let i = 0; i < 40; i++) { const k = hash(i, 3); c.fillRect(Math.round(x0 + hash(i, 1) * w * 0.25 * k), Math.round(y1 - hash(i, 2) * h * 0.2 * k), 2, 1); c.fillRect(Math.round(x1 - hash(i, 4) * w * 0.2 * k), Math.round(y1 - hash(i, 5) * h * 0.15 * k), 1, 1); }
			c.globalAlpha = 1;
			particles(30, 41, f.t, 6, (i, age, r1, r2) => { if (age > 0.6) return; c.fillStyle = r2 < 0.5 ? K.white : K.ice; const sz = near > 1 && r2 < 0.3 ? 2 : 1; c.fillRect(Math.round(x0 + r1 * w), Math.round(y0 + r2 * h), sz, sz); });
		} else if (v.weather !== 'clear') {
			const n = v.weather === 'downpour' ? 70 : v.weather === 'drizzle' ? 25 : 45;
			// beads that sit, then run
			particles(n, 43, f.t, v.weather === 'downpour' ? 2.5 : 5, (i, age, r1, r2, r3) => {
				const px = Math.round(x0 + r1 * w), sit = r3 * 0.6, run = Math.max(0, age - sit) / (1 - sit);
				const py = Math.round(y0 + r2 * h * 0.8 + run * run * h * 0.6);
				const sz = near > 1 ? (r3 < 0.3 ? 3 : 2) : 1;
				c.fillStyle = r3 < 0.5 ? K.pale : K.sky; c.fillRect(px, py, sz, sz);
				c.fillStyle = K.white; c.fillRect(px, py, 1, 1);
				if (run > 0) { c.globalAlpha = 0.35; c.fillStyle = K.sky; c.fillRect(px, Math.round(py - run * h * 0.3), Math.max(1, sz - 1), Math.round(run * h * 0.3)); c.globalAlpha = 1; }
			});
		}
		c.restore();
	}

	/** Weather out in the street, in front of everything. */
	function weather(g: WG, heavy = 1) {
		const { c, W, H, f } = g;
		if (v.weather === 'snow') {
			particles(Math.round(90 * heavy), 51, f.t, 8, (i, age, r1, r2, r3) => { const px = r1 * W + Math.sin(age * 4 + r3 * 9) * 5, py = -4 + age * (H + 8); c.fillStyle = r2 < 0.3 ? K.ice : K.white; c.fillRect(Math.round(px), Math.round(py), r2 < 0.15 ? 2 : 1, r2 < 0.15 ? 2 : 1); });
			return;
		}
		if (v.weather === 'clear') return;
		const n = Math.round((v.weather === 'downpour' ? 170 : v.weather === 'drizzle' ? 40 : 100) * heavy * (f.chorus ? 1.2 : 1));
		c.fillStyle = K.sky; c.globalAlpha = 0.5;
		particles(n, 53, f.t, 0.55, (i, age, r1, r2) => { const px = r1 * (W + 30) - 10 - age * 12, py = -10 + age / 0.55 * 0.55 * (H + 20) * 1.8; const len = v.weather === 'drizzle' ? 2 : 4; for (let k = 0; k < len; k++) c.fillRect(Math.round(px + k * 0.5), Math.round(py - k * 2), 1, 2); });
		c.globalAlpha = 1;
	}

	/** The window, whole: the display, what is on the glass, the gold frame in front. */
	function paint(g: WG, light: number[]) { display(g, light); glassMarks(g); if (img.front) wc.drawImage(img.front, 0, 0); }

	/** The window from the pavement: the display, the glass, the frame. */
	function shotWindow(g: WG, light: number[], fx: number, fy: number, s: number) {
		const { c, W, H, f } = g;
		paint(g, light);
		// the camera: the window's middle at the view's middle, held to the picture
		const vw = W / s, vh = H / s;
		const ox = clamp(fx - vw / 2, 0, Math.max(0, 512 - vw)), oy = clamp(fy - vh / 2, 0, Math.max(0, 512 - vh));
		c.imageSmoothingEnabled = s < 0.95;
		c.drawImage(win, ox, oy, vw, vh, 0, 0, W, H);
		c.imageSmoothingEnabled = false;
		// the pavement in front catches the window's light
		const gy = (GY1 + 20 - oy) * s;
		if (gy < H) { glow(g.c, (217 - ox) * s, gy + 12 * s, 120 * s, K.blue, 0.25 + 0.15 * (light[0] + light[1] + light[2]) / 3); }
		glassRain(g, (GX0 - ox) * s, (GY0 - oy) * s, (GX1 - ox) * s, (GY1 - oy) * s, s);
	}

	/** Across the road: the whole shopfront, the street, the cars and people passing. */
	function shotStreet(g: WG, light: number[]) {
		const { c, W, H, f } = g, P = W / H < 0.8 ? TALL : STREET, pic = img[P.pic];
		if (!pic) return;
		paint(g, light);
		const s = Math.max(1, Math.ceil(Math.max(W / pic.width, H / pic.height) * 4) / 4);
		const [px0, py0, px1, py1] = P.pane, pcx = (px0 + px1) / 2, pcy = (py0 + py1) / 2;
		// a slow drift along the street over the section
		const drift = Math.sin(f.secT * 0.05 + f.secI) * 12;
		const ox = clamp(pcx + drift - W / s / 2, 0, pic.width - W / s), oy = clamp(pcy - H / s * (P === TALL ? 0.5 : 0.5), 0, pic.height - H / s);
		// sky and road behind the picture
		let gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, K.ink); gr.addColorStop(1, K.night); c.fillStyle = gr; c.fillRect(0, 0, W, H);
		const roadY = (P.road - oy) * s;
		c.fillStyle = K.ink; c.fillRect(0, roadY, W, H - roadY);
		c.save(); c.translate(-ox * s, -oy * s); c.scale(s, s);
		// the display seen from across the road
		const pw = px1 - px0, ph = py1 - py0, k = Math.max(pw / (GX1 - GX0), ph / (GY1 - GY0 - 120));
		const sw = pw / k, sh = ph / k, sx = 217 - sw / 2, sy = clamp(FLOOR + 8 - sh, GY0, 512);
		c.imageSmoothingEnabled = true; c.drawImage(win, sx, sy, sw, sh, px0, py0, pw, ph); c.imageSmoothingEnabled = false;
		// its light on the wet road, broken up by the rain
		for (let i = 0; i < 6; i++) { const yy = P.road + 4 + i * 7, wob = Math.sin(f.t * 2 + i) * 3; c.globalAlpha = 0.25 - i * 0.03; c.fillStyle = i % 2 ? K.blue : K.sky; c.fillRect(Math.round(px0 + 6 + wob), yy, pw - 12, 2); }
		c.globalAlpha = 1;
		c.drawImage(pic, 0, 0);
		glow(c, pcx, pcy, pw * 0.9, K.blue, 0.12 + 0.1 * (light[0] + light[1] + light[2]) / 3);
		// people on the pavement, walking past the window
		if (v.passers !== 'none' && WALK.length) particles(v.passers === 'few' ? 1 : 3, 61, f.t, 14, (i, age, r1, r2) => {
			const dir = r1 < 0.5 ? 1 : -1, wx = dir > 0 ? lerp(-40, pic.width + 40, age) : lerp(pic.width + 40, -40, age);
			const fr = WALK[Math.floor(f.t * 7 + i * 3) % WALK.length];
			spr(c, fr, wx, P.feet + Math.round(r2 * 4), { flip: dir < 0 });
		});
		// a car passing, every so often, on the bar
		const span = 8, slot = Math.floor(f.bar / span), on = hash(slot, 71) < 0.5 && CAR.length;
		if (on) {
			const k2 = (f.bar / span) % 1, dir = hash(slot, 72) < 0.5 ? 1 : -1, cx = dir > 0 ? lerp(-100, pic.width + 100, k2) : lerp(pic.width + 100, -100, k2);
			const cy = P.road + 34;
			spr(c, CAR[slot % CAR.length], cx, cy, { flip: dir < 0 });
			beam(c, cx + dir * 78, cy - 14, dir * -Math.PI / 2, 120, 24, K.pale, 0.3);
			glow(c, cx + dir * 78, cy - 14, 14, K.white, 0.6);
		}
		c.restore();
		weather(g, 1);
	}

	/** Close on one bust: the home page's, when it stands there, its heads changing. */
	function shotClose(g: WG, light: number[], who: number, s: number) {
		const { c, W, H, f } = g;
		paint(g, light);
		const sl = slots[who], top = FLOOR - sl.h, hero = sl.kind === 'hero' && order[who] === who;
		// the home page's bust up close is drawn at its own pixels: the camera's scale is set so they land one to one
		if (hero && s > 1.2) s = 1 / HS;
		const fy = s > 1.2 ? top - (hero ? 125 : 100) : top - (hero ? 95 : 64);
		const vw = W / s, vh = H / s, ox = clamp(sl.x - vw / 2, 0, 512 - vw), oy = clamp(fy - vh / 2, 0, 512 - vh);
		c.drawImage(win, ox, oy, vw, vh, 0, 0, W, H);
		if (hero && s > 1.2) bust(g, c, sl, Math.round((sl.x - ox) * s), Math.round((top - 3 - oy) * s), light[who], who, 1);
		glassRain(g, 0, 0, W, H, 2);
	}

	/** The eyes on the glass: the display soft behind, the rain sharp in front. */
	function shotGlass(g: WG, light: number[]) {
		const { c, W, H, f } = g;
		paint(g, light);
		// soft: the window shrunk and blown up again
		bc.imageSmoothingEnabled = true; bc.clearRect(0, 0, 128, 128);
		bc.drawImage(win, GX0, GY0 + 60, GX1 - GX0, GY1 - GY0 - 60, 0, 0, 128, 128);
		c.imageSmoothingEnabled = true; c.drawImage(blur, 0, 0, 128, 128, -W * 0.05, -H * 0.05, W * 1.1, H * 1.1); c.imageSmoothingEnabled = false;
		// big drops, close: each one a bead of the light behind with a bright edge
		const n = v.weather === 'downpour' ? 34 : v.weather === 'clear' ? 6 : 22;
		particles(n, 81, f.t, v.weather === 'snow' ? 10 : 6, (i, age, r1, r2, r3) => {
			const sit = 0.3 + r3 * 0.5, run = Math.max(0, age - sit) / (1 - sit);
			const px = Math.round(r1 * W), py = Math.round(r2 * H * 0.7 + run * run * H * 0.8), r = 2 + Math.floor(r3 * 3);
			if (v.weather === 'snow') { c.fillStyle = K.white; c.fillRect(px, py - Math.round(run * H * 0.6), r, r); return; }
			c.fillStyle = K.deep; c.beginPath(); c.arc(px, py, r, 0, TAU); c.fill();
			c.fillStyle = K.sky; c.beginPath(); c.arc(px, py + 1, r - 1, 0, TAU); c.fill();
			c.fillStyle = K.white; c.fillRect(px - 1, py - r + 1, 1, 1);
			if (run > 0) { c.fillStyle = K.blue; c.globalAlpha = 0.5; c.fillRect(px - 1, Math.round(py - run * H * 0.35), 2, Math.round(run * H * 0.35)); c.globalAlpha = 1; }
		});
		// the sign, in focus on the glass
		if (v.sign === 'title' && title) { const k = Math.max(1, Math.min(4, Math.floor((W - 20) / Math.max(1, textWidth(title, 1))))); text(c, title, W / 2 + 1, H * 0.16 + 1, K.ink, k, 0.5); text(c, title, W / 2, H * 0.16, K.gold, k, 0.5); }
	}

	/** Somebody walks right past the camera, close, a dark shape against the window. */
	function passerby(g: WG) {
		const { c, W, H, f } = g;
		if (v.passers === 'none' || f.chorus || !WALK.length) return;
		const span = 8, slot = Math.floor(f.bar / span); if (hash(slot, 91 + f.secI) > (v.passers === 'few' ? 0.25 : 0.45)) return;
		const k = ((f.bar / span) % 1) * 2.2; if (k > 1) return;
		const dir = hash(slot, 92) < 0.5 ? 1 : -1, s = Math.max(3, Math.round(H / 40)), wide = 64 * s;
		const px = dir > 0 ? lerp(-wide / 2, W + wide / 2, k) : lerp(W + wide / 2, -wide / 2, k);
		const fr = WALK[Math.floor(f.t * 6) % WALK.length];
		spr(c, flat(fr, K.sky), px + dir * -1, H + 8 * s, { s, flip: dir < 0, snap: true });
		spr(c, flat(fr, K.ink), px, H + 8 * s, { s, flip: dir < 0, snap: true });
	}

	/** The camera it was shot on. */
	function camera(g: WG, shot: Shot) {
		const { c, W, H, f, post } = g;
		if (v.camera === 'camcorder') {
			const blink = Math.floor(g.time * 1.4) % 2 === 0;
			if (blink) { c.fillStyle = '#c8342c'; c.beginPath(); c.arc(10, 10, 3, 0, TAU); c.fill(); }
			text(c, 'REC', 16, 7, K.white);
			// the battery, and the tape's own counter (never a calendar date: that would read as a real one)
			c.strokeStyle = K.white; c.lineWidth = 1; c.strokeRect(W - 22.5, 7.5, 13, 6); c.fillStyle = K.white; c.fillRect(W - 9, 9, 1, 3); c.fillRect(W - 21, 9, 3 + (v.date[2] + 1) * 2, 3);
			text(c, 'SP', 7, H - 23, K.white); text(c, `0:${String(Math.floor(f.t / 60)).padStart(2, '0')}:${String(Math.floor(f.t) % 60).padStart(2, '0')}`, 7, H - 13, K.white);
			// a hand holding it: the picture breathes and sways
			post.wobble = [0.4 + (f.chorus ? 0.3 : 0), 1.2, 1.6];
		} else if (v.camera === 'cctv') {
			const ts = `23:${String(Math.floor(f.t / 60 + 12) % 60).padStart(2, '0')}:${String(Math.floor(f.t) % 60).padStart(2, '0')}`;
			text(c, `CAM ${String(camN).padStart(2, '0')}`, 7, 7, K.white);
			text(c, ts, W - 7, H - 13, K.white, 1, 1);
			// the picture rolls a line now and then
			c.fillStyle = K.white; c.globalAlpha = 0.08; c.fillRect(0, Math.round(((g.time * 0.15) % 1) * H), W, 2); c.globalAlpha = 1;
		} else {
			// film: grain, and a dust speck or a hair now and then
			particles(14, 97, g.time, 0.08, (i, age, r1, r2) => { c.fillStyle = r1 < 0.5 ? K.white : K.ink; c.fillRect(Math.round(r1 * W), Math.round(r2 * H), 1, 1); });
			if (hash(Math.floor(g.time * 3), 5) < 0.15) { c.strokeStyle = K.ink; c.globalAlpha = 0.5; c.beginPath(); const hx = hash(Math.floor(g.time * 3), 6) * W; c.moveTo(hx, H * 0.2); c.quadraticCurveTo(hx + 8, H * 0.4, hx - 3, H * 0.55); c.stroke(); c.globalAlpha = 1; }
		}
	}

	return {
		pal: TONES[v.tone] ? [...TONES[v.tone]!, ...PAL.slice(10)] : undefined,
		draw(g: WG) {
			const { c, W, H, f, post } = g;
			const light = spotTargets(f);
			// lights snap on, fall off a little slower
			spots.forEach((s, i) => { s.on = light[i] > s.on ? light[i] : s.on + (light[i] - s.on) * Math.min(1, f.dt * 10); });
			const lit = spots.map((s) => s.on);
			// the moment a chorus lands: an eighth of a beat of blackout, then every light at once
			if (f.chorus && f.dropAge < f.spb * 0.5) { blackout = f.t; for (let i = 0; i < lit.length; i++) lit[i] = f.dropAge < f.spb * 0.25 ? 0 : 1; }
			// shuffle the busts on each bar of a shuffling chorus
			const bar = Math.floor(f.bar);
			if (v.mode === 'shuffle' && f.chorus && bar !== orderBar) { orderBar = bar; prevOrder = order.slice(); const o = [0, 1, 2]; const sh = hash(bar, 7) * 3 | 0; order = [o[sh % 3], o[(sh + 1 + (bar % 2)) % 3], 0]; order[2] = 3 - order[0] - order[1]; orderAt = f.t; }
			// which shot: the section's, cut on bar lines inside it
			let shot = base[f.secI] ?? 'window', closeWho = 1, s = 1;
			const b4 = Math.floor(f.bar / 4), b2 = Math.floor(f.bar / 2);
			if (f.chorus) {
				const pat = (b2 + f.chorusN) % 4;
				shot = pat === 1 ? 'close' : pat === 3 ? 'street' : 'window';
				if (f.finale && pat === 3) shot = 'close';
				if (f.dropAge < f.spb * 8) shot = v.push ? 'close' : 'window';
				closeWho = v.hero ? 1 : (b2 % 3);
				if (v.camera === 'cctv' && shot === 'close') shot = 'window';
			} else if ((b4 + f.secI) % 3 === 2 && f.t < f.d - 12) {
				// every third four bars, another view of the same moment
				shot = shot === 'window' ? (v.camera === 'cctv' ? 'street' : 'close') : shot === 'street' ? 'window' : 'close';
				closeWho = (b4 + f.secI + 1) % 3;
			}
			if (shot !== lastShot) { lastShot = shot; shotAt = f.t; camN = 1 + Math.floor(hash(f.secI, b4) * 4); }
			c.fillStyle = K.ink; c.fillRect(0, 0, W, H);
			// a held camcorder sways; film and the security camera stay put
			const hand = v.camera === 'camcorder' ? 1 : 0;
			if (hand) c.translate(Math.round(Math.sin(g.time * 0.9) * 2 + Math.sin(g.time * 2.3) * 1) * hand, Math.round(Math.sin(g.time * 1.3) * 1.5) * hand);
			if (shot === 'street') shotStreet(g, lit);
			else if (shot === 'glass') shotGlass(g, lit);
			else if (shot === 'close') {
				// close: whole bust on the off-beats; on the chorus's push-in, the face
				const push = f.chorus && v.push && (b2 % 2 === 0 || f.dropAge < f.spb * 8);
				s = push ? 2 : Math.max(1, Math.floor(Math.min(W, H) / 150));
				shotClose(g, lit, closeWho, s);
			} else {
				// at the glass: the whole display in the landscape picture, one plinth at a time in the portrait one
				const portrait = W < H;
				s = portrait ? Math.max(H / 512, 0.72) : Math.max(W / 512, H / 300);
				let fx = 217;
				if (portrait) fx = f.chorus ? [128, 217, 306][(b2 + 1) % 3] : lerp(150, 284, 0.5 + 0.5 * Math.sin(f.t * 0.05 + f.secI));
				// in a chorus the camera tilts up to take in the lights
				const fy = portrait ? 256 : f.chorus ? 40 + H / s / 2 : lerp(250, 270, 0.5 + 0.5 * Math.sin(f.t * 0.07)) - (f.runup > 0 ? f.runup * 60 : 0);
				shotWindow(g, lit, fx, fy, s * (1 + (f.runup > 0 ? f.runup * 0.08 : 0)));
				weather(g, 0.35);
			}
			c.setTransform(1, 0, 0, 1, 0, 0);
			passerby(g);
			camera(g, shot);
			// the landing: a white flash out of the blackout; the last chorus lands gold
			if (f.chorus && f.dropAge < f.spb * 0.25) post.fade = 0.85;
			else if (f.drop > 0) post.flash = [f.finale ? K.goldL : K.white, f.drop * f.drop * 0.3];
			if (f.chorus) post.zoom = 1 + f.barKick * 0.012;
			// a cut: a couple of frames of black (the security camera switches with a roll instead)
			if (f.t - shotAt < 0.05) post.fade = Math.max(post.fade, v.camera === 'cctv' ? 0.5 : 1);
			post.fade = Math.max(post.fade, f.t < 1.5 ? 1 - f.t / 1.5 : 0, smooth(f.d - 4, f.d, f.t));
			post.crt = v.camera === 'cctv' ? 0.75 : 0.6;
			post.dither = v.camera === 'camcorder' ? 0.12 : 0.1;
		},
	};
}

const SHADE = [0, 1, 2, 3, 4, 5].map((i) => lerpHexRaw('#ffffff', '#1a2a70', i / 5 * 0.85));
function lerpHexRaw(a: string, b: string, k: number) {
	const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b);
	return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('');
}
function lerpHex(a: string, b: string, k: number) {
	const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b), kk = clamp(k);
	return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * kk)).join(',')})`;
}

const world: WorldDef = {
	id: 'showroom', pal: PAL, short: 180,
	img: { front: 'front.png', street: 'street.png', tall: 'tall.png', curtain: 'curtain.png', hero: 'hero.png' },
	anim: { heads: ['heads.png', HEAD_N], turn: ['turn.png', 9], tilt: ['tilt.png', 9], poses: ['poses.png', 6], hats: ['hats.png', 15], walk: ['walk.png', 9], car: ['car.png', 2] },
	create,
};
export default world;
