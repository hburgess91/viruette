// ASPIC: a tavern at night, cut in wood and set in jelly. Animal-headed patrons drink, sway, argue, doze and, when a
// chorus lands, dance; lamps swing on their chains in time; outside the street shines wet under the sign. The whole
// picture is held in aspic: on every beat it quivers like something turned out of a mould, and when a chorus lands it
// shudders and little moulds of jelly drop onto the counter and wobble along. Nobody here plays an instrument: the
// music is only ever felt, in the lamps, the floor and the jelly.
//
// Every song gets its own night (see `version`): the colour of the print (sepia woodcut, absinthe, claret, gaslight,
// tallow, a faded home-movie tape, stark ink), the hour (early, late with sleepers, closing time when the lamps go
// out), the weather outside, how the jelly moves (quiver, slosh, set, ripple), what is suspended in it, how the room
// dances (ring, pairs, stomp, reel), the frame around the picture, the lamps, the cast and where each section is shot.
import type { WorldDef, WG, Ctx } from '../world.ts';
import type { Frame } from '../engine.ts';
import { clamp, glow, hash, lerp, smooth, spr, TAU, beam, particles, rng, tri, flat, type Img } from '../kit.ts';
import { text } from '../font.ts';

const PAL = ['#0a0807', '#1d1713', '#352a22', '#574536', '#806650', '#ad9175', '#d8c3a3', '#f3e9d2', '#7a1c1a', '#b33a24', '#e0a040', '#f6d27a', '#3f5a4c', '#6f8c6a'];
const K = { ink: PAL[0], soot: PAL[1], umber: PAL[2], brown: PAL[3], oak: PAL[4], tan: PAL[5], parch: PAL[6], bone: PAL[7], wine: PAL[8], red: PAL[9], amber: PAL[10], gold: PAL[11], bottle: PAL[12], sage: PAL[13] };
// the print's colour: the same woodcut inked another way (eight-step ramp, then the accents)
const TONES: Record<string, string[] | null> = {
	woodcut: null,
	absinthe: ['#070a07', '#121a13', '#1f2c20', '#33452f', '#4f6644', '#76905f', '#a9c08c', '#e4ecc8', '#5a1a22', '#9a3a2a', '#c8b040', '#ecdf8a', '#2f6a4c', '#7fb07a'],
	claret: ['#0b0607', '#1c0f12', '#33191e', '#52282d', '#7a3f3f', '#a6655d', '#d09a8a', '#f2dccf', '#6e1424', '#b02a3a', '#e09a50', '#f6d0a0', '#3a3a4c', '#7a6c8c'],
	gaslight: ['#06080b', '#10151c', '#1d2631', '#2f3d4c', '#4a5c6d', '#728697', '#a7b8c3', '#e6eef0', '#5a1e2a', '#a03a3a', '#e0b050', '#f8e09a', '#2c5a5a', '#6aa0a0'],
	tallow: ['#0c0904', '#1f170b', '#382a14', '#5a4520', '#846a33', '#b09752', '#dac58a', '#f8eed0', '#7a2a10', '#c0501c', '#f0b030', '#ffe080', '#4a5a30', '#8a9a50'],
	tape: ['#120d14', '#241a26', '#3a2b38', '#56424e', '#7a6266', '#a48c84', '#cdb9a8', '#efe3d2', '#8a2a4a', '#c8506a', '#e0a860', '#f4d89a', '#3a6070', '#7ab0b0'],
	ink: ['#050404', '#0e0b0a', '#1c1714', '#2e2620', '#4a3e34', '#8a7b6a', '#cfc2ab', '#faf3e3', '#6a1010', '#c02818', '#e09a30', '#f8d870', '#2e4a3e', '#6f8c6a'],
};

type Shot = 'bar' | 'street' | 'booth' | 'floor' | 'window' | 'yard';
type Who = 'horse' | 'bird' | 'bull' | 'dog' | 'pig' | 'hare' | 'fox';
// each patron's loops: calm (verses), party (choruses); a sip holds still most of a phrase, then lifts and lowers
const MOVES: Record<Who, { calm: string[]; party: string[]; still: string }> = {
	horse: { calm: ['horse_drink', 'horse_sway'], party: ['horse_sway'], still: 's_horse' },
	bird: { calm: ['bird_drink', 'bird_drink'], party: ['bird_jig'], still: 's_bird' },
	bull: { calm: ['bull_argue', 'bull_laugh'], party: ['bull_laugh'], still: 's_bull' },
	dog: { calm: ['dog_dance'], party: ['dog_dance', 'dog_stomp'], still: 's_dog' },
	pig: { calm: ['pig_wipe'], party: ['pig_toast'], still: 's_pig' },
	hare: { calm: ['hare_drink'], party: ['hare_jig'], still: 's_hare' },
	fox: { calm: ['fox_sway'], party: ['fox_spin', 'fox_sway'], still: 's_fox' },
};
const SIPS = new Set(['horse_drink', 'bird_drink', 'hare_drink', 'pig_toast']);
const LOOPS = ['horse_drink', 'horse_sway', 'bird_drink', 'bird_jig', 'bull_argue', 'bull_laugh', 'dog_dance', 'dog_stomp', 'pig_wipe', 'pig_toast', 'hare_drink', 'hare_jig', 'fox_spin', 'fox_sway', 'walk'];
const STILLS = ['hare', 'fox', 'argue', 'walker', 'dog', 'bird', 'horse', 'bull', 'pig', 'cat', 'goat', 'owl', 'couple'];

/** The song's own night in the tavern, chosen once from its number. */
function version(n: number) {
	const r = rng(Math.imul(n + 1, 2654435761) ^ 0x5bd1e995), pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
	const tone = pick(['woodcut', 'woodcut', 'absinthe', 'claret', 'gaslight', 'tallow', 'tape', 'ink'] as const);
	const crowd: Who[] = ['horse', 'bird', 'bull', 'dog', 'hare', 'fox'];
	for (let i = crowd.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [crowd[i], crowd[j]] = [crowd[j], crowd[i]]; }
	return {
		tone,
		hour: pick(['early', 'late', 'late', 'closing'] as const),
		outside: pick(['moon', 'moon', 'rain', 'rain', 'fog', 'snow'] as const),
		jelly: pick(['quiver', 'quiver', 'slosh', 'set', 'ripple'] as const),
		bits: pick(['moulds', 'moulds', 'peas', 'both', 'none'] as const),
		dance: pick(['ring', 'pairs', 'stomp', 'reel'] as const),
		frame: tone === 'tape' ? 'tape' : pick(['none', 'none', 'mould', 'print', 'print', 'tape'] as const),
		lamp: Math.floor(r() * 14), swing: 0.6 + r() * 0.8,
		intro: pick(['street', 'street', 'window', 'bar'] as const),
		verse: pick([['bar', 'booth'], ['bar', 'window'], ['booth', 'bar'], ['bar', 'street']] as const),
		chorus: pick(['floor', 'bar', 'alt', 'alt'] as const),
		bridge: pick(['booth', 'window', 'street', 'yard'] as const),
		crowd, seed: Math.floor(r() * 1e6),
	};
}

// where things are in each room (pixels of its picture)
const BAR = { lamps: [[115, 42, 84], [262, 148, 22], [430, 48, 80]] as [number, number, number][], keep: [205, 384] as [number, number], spill: [[150, 362], [330, 352]] };
const STREET = { sign: [340, 112], lantern: [283, 100], door: [385, 330], win: [[440, 215, 72, 115]] as [number, number, number, number][], puddles: [[250, 430, 150], [130, 470, 90], [330, 480, 120]] as [number, number, number][] };
const BOOTH = { candle: [283, 193], win: [362, 90, 108, 86] as [number, number, number, number] };
// framings: the point of the picture to put mid-screen, and how close
type Fr = [number, number, number?];
const FRAMES: Record<Shot, Fr[]> = {
	bar: [[205, 415], [262, 230], [205, 330], [440, 400], [130, 250], [205, 318, 2], [90, 420]],
	street: [[330, 250], [256, 300], [380, 380], [215, 260], [190, 150], [300, 420]],
	booth: [[275, 250], [283, 215, 2], [400, 170], [180, 300], [275, 330]],
	floor: [[256, 372], [256, 290], [140, 385], [372, 385], [256, 420]],
	window: [[240, 240], [240, 330], [150, 250], [330, 250], [300, 420]],
	yard: [[256, 300], [200, 360], [330, 150], [330, 420]],
};

const osc = (t: number, w = 3.1, d = 4.5) => (t < 0 ? 0 : Math.exp(-t * d) * Math.sin(t * TAU * w));

function create(x: Ctx) {
	const { img, anim, a } = x, v = version(x.variant);
	const isCh = (k: string) => k === 'chorus' || k === 'peak';
	const chs = a.s.map((s, i) => [s, i] as const).filter(([s]) => isCh(s[2]));
	const lastCh = chs.length ? chs[chs.length - 1][1] : -1;
	// the shot for each section
	let verseN = 0, chorusN = 0;
	const shots: Shot[] = a.s.map(([s0, s1, kind], i) => {
		if (i === 0 && (kind === 'intro' || s1 - s0 < 20)) return v.intro;
		if (kind === 'outro' || (i === a.s.length - 1 && !isCh(kind))) return v.hour === 'closing' || v.bridge === 'yard' ? 'yard' : 'street';
		if (kind === 'bridge') return v.bridge;
		if (isCh(kind)) {
			const n = chorusN++;
			if (i === lastCh && chs.length > 1) return 'floor';
			return v.chorus === 'alt' ? (n % 2 ? 'bar' : 'floor') : (v.chorus as Shot);
		}
		return v.verse[verseN++ % 2] as Shot;
	});
	// who is in tonight: a barkeep and a rotating crowd
	type Pat = { who: Who; calm: string; party: string; off: number; flip: boolean; hop: number };
	const R = rng(v.seed);
	const mk = (who: Who): Pat => ({ who, calm: MOVES[who].calm[Math.floor(R() * MOVES[who].calm.length)], party: MOVES[who].party[Math.floor(R() * MOVES[who].party.length)], off: Math.floor(R() * 16), flip: R() < 0.5, hop: R() });
	const crowd = [...v.crowd, ...v.crowd].map(mk);
	const keep = mk('pig');
	const bitsOn = v.bits === 'moulds' || v.bits === 'both', peasOn = v.bits === 'peas' || v.bits === 'both';
	const moulds = anim.moulds ?? [], loose = anim.loose ?? [], lamps = anim.lamps ?? [];
	const lampIm = lamps[v.lamp % Math.max(1, lamps.length)];

	const jel = document.createElement('canvas');
	const deco = document.createElement('canvas'); let decoKey = '';

	// --- time and the jelly --------------------------------------------------------------------------------------
	/** How the jelly is moving now: shear (sideways at the top) and squash (shorter and wider), from the beats. */
	function jelly(f: Frame) {
		const bf = ((f.beat % 1) + 1) % 1, t = bf * f.spb, beatI = Math.floor(f.beat);
		const hard = f.chorus ? 1 : f.kind === 'bridge' ? 0.35 : f.kind === 'intro' || f.kind === 'outro' ? 0.25 : 0.5;
		const bar = f.inBar === 0 ? 1.5 : 1;
		let k = hard * bar;
		if (v.jelly === 'set' && !f.chorus) k *= 0.25;
		if (v.jelly === 'set' && f.chorus) k *= 1.5;
		const w = osc(t) + 0.45 * osc(t + f.spb), sq = Math.exp(-t * 6) * Math.cos(t * TAU * 3.1);
		const dir = v.jelly === 'slosh' ? (beatI % 2 ? -1 : 1) : 1;
		let shear = w * k * (v.jelly === 'slosh' ? 4.5 : 2.6) * dir;
		let squash = sq * k * 0.03;
		if (v.jelly === 'slosh') shear += Math.sin(f.bar * Math.PI) * (f.chorus ? 2 : 1);
		// a chorus landing: one big shudder; the run-up presses the jelly down first
		if (f.dropAge < 3) { shear += osc(f.dropAge, 2.4, 1.6) * (f.finale ? 10 : 7); squash += Math.exp(-f.dropAge * 2.5) * Math.cos(f.dropAge * TAU * 2.4) * 0.06; }
		squash += f.runup * f.runup * 0.05;
		return { shear, squash, w };
	}
	/** Redraw the finished frame row by row: the top slides, the bottom stays on the plate, and it squashes. */
	function set(g: WG, shear: number, squash: number) {
		const { c, W, H } = g;
		if (Math.abs(shear) < 0.25 && Math.abs(squash) < 0.002) return;
		if (jel.width !== W || jel.height !== H) { jel.width = W; jel.height = H; }
		const jc = jel.getContext('2d')!; jc.clearRect(0, 0, W, H); jc.drawImage(c.canvas, 0, 0);
		c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
		const z0 = 1 + (Math.abs(shear) * 2 + 2) / W + Math.abs(squash);
		const zy = z0 * (1 - squash), zx = z0 * (1 + squash);
		const sw = W / zx, band = 2;
		for (let y = 0; y < H; y += band) {
			const u = 1 - y / H, dx = shear * u * u * (v.jelly === 'ripple' ? 0.6 : 1);
			const ys = Math.max(0, H + (y - H) / zy), sx = (W - sw) / 2 - dx / zx;
			c.drawImage(jel, clamp(sx, 0, W - sw), ys, sw, band / zy, 0, y, W, band);
		}
		c.restore();
	}

	// --- people ----------------------------------------------------------------------------------------------------
	function loopFrame(key: string, f: Frame, off: number, fast: boolean): Img | undefined {
		const fr = anim['p_' + key]; if (!fr || !fr.length) return undefined;
		const n = fr.length;
		if (SIPS.has(key) && !fast) {
			const per = 16, u = (((f.beat + off) % per) + per) % per;
			if (u < per - 4) return fr[0];
			return fr[Math.min(n - 1, Math.floor(tri((u - (per - 4)) / 8) * (n - 0.01)))];
		}
		const seq = n * 2 - 2, i = (((Math.floor((f.beat + off) * (fast ? 2 : 1)) % seq) + seq) % seq);
		return fr[i < n ? i : seq - i];
	}
	/** One patron at (x, y) (feet), in the mood of the section. */
	function patron(c: CanvasRenderingContext2D, p: Pat, f: Frame, x: number, y: number, party: boolean, o: { s?: number; flipEach?: boolean; doze?: boolean; a?: number } = {}) {
		let im = loopFrame(party ? p.party : p.calm, f, p.off, party);
		if (!im || o.doze) { const st = anim[MOVES[p.who].still]; im = st?.[p.off % Math.max(1, st.length)] ?? im; }
		if (!im) return;
		const bf = ((f.beat % 1) + 1) % 1, s = o.s ?? 1;
		let hop = 0, sq = 0, flip = p.flip;
		if (party) {
			const mine = v.dance === 'stomp' ? 0 : v.dance === 'pairs' ? (p.off % 2) * 0.5 : p.hop * 0.5;
			const ph = (((bf + mine) % 1) + 1) % 1;
			hop = Math.round(Math.sin(ph * Math.PI) * (v.dance === 'stomp' ? 5 : 3) * s);
			sq = Math.exp(-ph * f.spb * 7) * 0.08;
			if (v.dance === 'reel' || o.flipEach) flip = (Math.floor(f.bar * 2) + p.off) % 2 === 0;
		} else if (!o.doze) {
			sq = Math.exp(-bf * f.spb * 6) * 0.025;
		}
		const breathe = o.doze ? Math.sin(f.t * 1.3 + p.off) * 0.02 : 0;
		spr(c, im, x, y - hop, { flip, sx: s * (1 + sq), sy: s * (1 - sq + breathe), a: o.a });
		if (o.doze) {
			// zzz, drifting up
			const k = ((f.t * 0.4 + p.off * 0.37) % 1);
			text(c, 'z', x + 8 + k * 6, y - im.height * s - 4 - k * 14, K.parch, 1, 0);
		}
	}

	// --- the camera --------------------------------------------------------------------------------------------------
	/** The framing for this moment: held for a phrase (shorter in a chorus), with a slow drift; a new one is a cut. */
	function frame(shot: Shot, f: Frame) {
		const list = FRAMES[shot], phraseLen = f.chorus ? 2 : 4;
		// the opening and the close are one long move: in towards the door, or slowly away
		if (f.kind === 'intro' || f.kind === 'outro' || (f.secI === 0 && !f.chorus)) {
			const k = smooth(0, 1, f.secT / Math.max(4, f.secLen)), A = list[1 % list.length], B = list[0];
			const [p0, p1] = f.kind === 'outro' ? [B, A] : [A, B];
			return { since: 9, px: lerp(p0[0], p1[0], k), py: lerp(p0[1], p1[1], k), s: 1 };
		}
		const phrase = Math.floor(f.bar / phraseLen);
		let i = Math.floor(hash(phrase * 3 + f.secI * 17, v.seed % 97) * list.length);
		// the moment a chorus lands is always the wide view; a run-up pushes in on the middle
		if (f.chorus && f.dropAge < f.spb * 4) i = 0;
		const [px, py, s = 1] = list[i];
		const k = ((f.bar / phraseLen) % 1 + 1) % 1, dir = hash(phrase, 5) < 0.5 ? -1 : 1;
		const since = (f.bar - phrase * phraseLen) * 4 * f.spb;
		return { since: since < f.secT ? since : 9, px: px + dir * (k - 0.5) * (f.chorus ? 10 : 18), py: py + (hash(phrase, 6) - 0.5) * 8, s };
	}
	function place(g: WG, im: Img | undefined, px: number, py: number, s: number) {
		const { c, W, H } = g, iw = (im?.width ?? 512) * s, ih = (im?.height ?? 512) * s;
		const cx = Math.round(clamp(px * s - W / 2, 0, Math.max(0, iw - W))), cy = Math.round(clamp(py * s - H / 2, 0, Math.max(0, ih - H)));
		c.save(); c.translate(-cx - Math.max(0, (W - iw) / 2) * -1, -cy); c.scale(s, s);
		return { cx, cy };
	}

	// --- light -------------------------------------------------------------------------------------------------------
	const lampsLit = (f: Frame) => {
		if (v.hour !== 'closing') return 3;
		// closing time: in the last stretch the lamps go out one by one, on bar lines
		const left = f.d - f.t, barS = f.spb * 4;
		return left > barS * 16 ? 3 : left > barS * 12 ? 2 : left > barS * 8 ? 1 : 0;
	};
	function swingAng(f: Frame, i: number) {
		const amp = (f.chorus ? 0.16 : 0.06) * v.swing + (f.dropAge < 3 ? Math.exp(-f.dropAge) * 0.3 : 0) + f.runup * 0.08;
		// a pendulum that crosses the middle on every other beat
		return amp * Math.sin((f.beat / 2 + i * 0.13) * Math.PI);
	}
	function hangLamp(c: CanvasRenderingContext2D, ax: number, ay: number, len: number, ang: number, lit: boolean, f: Frame, scale = 1) {
		const ex = ax + Math.sin(ang) * len, ey = ay + Math.cos(ang) * len;
		c.strokeStyle = K.soot; c.lineWidth = 1; c.beginPath();
		for (let k = 0; k <= len; k += 3) { const xx = ax + Math.sin(ang) * k, yy = ay + Math.cos(ang) * k; c.rect(Math.round(xx), Math.round(yy), 1, 2); }
		c.fillStyle = K.umber; c.fill();
		if (lampIm) spr(c, lampIm, ex, ey - 6 * scale, { ax: 0.5, ay: 0, rot: ang, s: scale });
		if (lit) {
			const fl = 0.85 + 0.15 * Math.sin(f.t * 13 + ax) * Math.sin(f.t * 7.3 + ay);
			glow(c, ex + Math.sin(ang) * 30, ey + 30, 56 * scale, K.amber, 0.28 * fl + (f.chorus ? f.kick * 0.12 : 0));
			glow(c, ex + Math.sin(ang) * 30, ey + 30, 16 * scale, K.gold, 0.5 * fl);
		}
		return [ex, ey] as const;
	}


	/** Little aspic moulds dropped in when a chorus lands, one more every couple of beats, wobbling in time. */
	function dropMoulds(c: CanvasRenderingContext2D, f: Frame, at: (i: number) => [number, number], s = 1) {
		if (!bitsOn || !f.chorus || !moulds.length) return;
		const n = Math.min(7, 2 + Math.floor(f.chorusBeats / 4)), bf = ((f.beat % 1) + 1) % 1;
		for (let i = 0; i < n; i++) {
			const born = i === 0 ? 0 : 1 + i * 2, age = f.chorusBeats - born;
			if (age < 0) continue;
			const fall = Math.max(0, 1 - age / 1.2), [bx, by0] = at(i), by = by0 - fall * fall * 220;
			const sq = fall > 0 ? -0.1 : Math.exp(-bf * 5) * Math.cos(bf * 14) * 0.14 + (age < 2 ? Math.exp(-age * 3) * Math.cos(age * 9) * 0.35 : 0);
			spr(c, moulds[(i * 5 + f.chorusN * 3 + v.seed) % moulds.length], bx, by, { sx: s * (1 + sq), sy: s * (1 - sq) });
		}
	}
	const lateNight = (f: Frame) => v.hour !== 'early' && f.progress > 0.35;
	/** The old goat asleep on his stool, breathing, zzz. */
	function sleeper(c: CanvasRenderingContext2D, f: Frame, x: number, y: number, s: number) {
		const st = anim.s_goat; if (!st?.length) return;
		const b = Math.sin(f.t * 1.1) * 0.025;
		spr(c, st[v.seed % st.length], x, y, { s, sy: s * (1 + b), flip: v.seed % 2 === 0 });
		const k = (f.t * 0.35) % 1;
		c.globalAlpha = 1 - k; text(c, k < 0.5 ? 'z' : 'Z', x + 12 + k * 8, y - 70 * s - k * 16, K.parch, 1, 0); c.globalAlpha = 1;
	}

	// --- rooms -------------------------------------------------------------------------------------------------------
	function bar(g: WG, fr: ReturnType<typeof frame>, crowdN: number) {
		const { c, f } = g, party = f.chorus;
		place(g, img.bar, fr.px, fr.py, fr.s);
		c.drawImage(img.bar, 0, 0);
		const lit = lampsLit(f);
		// the barkeep behind the counter, and a second hand on busy nights
		patron(c, keep, f, BAR.keep[0], BAR.keep[1], party);
		if (crowdN > 4) patron(c, crowd[5], f, 320, 378, party);
		if (img.bar_front) c.drawImage(img.bar_front, 0, 0);
		dropMoulds(c, f, (i) => [40 + ((i * 47 + f.chorusN * 31) % 290), 368]);
		if (lateNight(f) && !party && anim.s_owl) spr(c, anim.s_owl[v.seed % anim.s_owl.length], 462, 440, { sy: 1 + Math.sin(f.t * 1.2) * 0.02 });
		// the crowd: along the counter, and in the back room
		const spots: [number, number][] = [[60, 492], [150, 500], [258, 488], [462, 424], [500, 470], [360, 505]];
		for (let i = 0; i < Math.min(crowdN, spots.length); i++) {
			const p = crowd[i], [sx, sy] = spots[i];
			patron(c, p, f, sx + (party && v.dance === 'ring' ? Math.round(Math.sin(f.bar * Math.PI / 2 + i) * 6) : 0), sy, party);
		}
		// the lamps, swinging, and their light
		BAR.lamps.forEach(([lx, ly, len], i) => hangLamp(c, lx, ly, len, swingAng(f, i), i < lit, f));
		c.restore();
	}

	function street(g: WG, fr: ReturnType<typeof frame>, darkness: number) {
		const { c, f } = g, party = f.chorus;
		place(g, img.street, fr.px, fr.py, fr.s);
		c.drawImage(img.street, 0, 0);
		// silhouettes dancing behind the lit window, the door's light breathing with the kick
		for (const [wx, wy, ww, wh] of STREET.win) {
			c.save(); c.beginPath(); c.rect(wx, wy, ww, wh); c.clip();
			for (let i = 0; i < 3; i++) {
				const p = crowd[i + 1], im = loopFrame(party ? p.party : p.calm, f, p.off, party);
				if (im) spr(c, flat(im, K.soot), wx + 12 + i * 26 + Math.sin(f.t * 0.3 + i) * 4, wy + wh + 30 - (party ? Math.round(Math.abs(Math.sin(f.beat * Math.PI)) * 3) : 0), { flip: (Math.floor(f.bar) + i) % 2 === 0 });
			}
			c.restore();
		}
		const [dx, dy] = STREET.door;
		glow(c, dx, dy, 60, K.amber, 0.2 + (party ? f.kick * 0.25 : 0.05));
		beam(c, dx - 10, dy + 50, 0.9, 140, 90, K.gold, 0.12 + (party ? f.kick * 0.1 : 0));
		// puddles catch the light and shiver on the beat
		for (const [px, py, pw] of STREET.puddles) {
			const bf = ((f.beat % 1) + 1) % 1;
			for (let k = 0; k < 5; k++) {
				const yy = py + k * 3, wv = Math.sin(f.t * 3 + k + px) * 3 + osc(bf * f.spb) * 4;
				c.fillStyle = k % 2 ? K.gold : K.amber; c.globalAlpha = 0.3 + 0.15 * Math.sin(f.t * 2 + k);
				c.fillRect(Math.round(px + wv - pw / 4 + k * 5), yy, Math.round(pw / 3 - k * 4), 1);
			}
			c.globalAlpha = 1;
		}
		// the sign and the lantern on the bracket swing in time
		const sAng = swingAng(f, 4) * 0.7, [sx, sy] = STREET.sign;
		if (img.sign) {
			c.strokeStyle = K.soot; c.lineWidth = 1;
			// two chains from the bracket's hooks; the board swings beneath them
			const sg = img.sign, len = 7, ox = Math.sin(sAng) * len, hw = sg.width / 2 - 4;
			c.beginPath(); c.moveTo(sx - 22, sy); c.lineTo(sx - hw + ox, sy + len); c.moveTo(sx + 22, sy); c.lineTo(sx + hw + ox, sy + len); c.stroke();
			spr(c, sg, sx + ox, sy + len - 1, { ax: 0.5, ay: 0, rot: sAng * 0.5 });
		}
		hangLamp(c, STREET.lantern[0], STREET.lantern[1], 4, swingAng(f, 5) * 0.8, darkness > 0.1, f, 0.8);
		// someone staggers home past the door now and then; in a chorus they tumble out to dance
		const W2 = anim.p_walk ?? anim.s_walker;
		const lap = Math.floor(f.bar / 8), k = (f.bar / 8) % 1;
		if (W2?.length && hash(lap, 11) < 0.75 && !party) {
			const dir = hash(lap, 12) < 0.5 ? 1 : -1, wx = dir > 0 ? lerp(-60, 560, k) : lerp(560, -60, k);
			const fi = anim.p_walk ? Math.floor(f.beat * 2) % W2.length : Math.floor(f.beat) % W2.length;
			spr(c, W2[fi], wx + Math.sin(f.beat * Math.PI) * 3, 508, { flip: dir < 0, rot: Math.sin(f.beat * Math.PI) * 0.05, snap: false });
		}
		if (party) {
			for (let i = 0; i < 3; i++) {
				const p = crowd[(i + f.chorusN) % crowd.length], out = clamp((f.chorusBeats - i * 2) / 6);
				const px = lerp(dx, 260 + i * 70, out), py = lerp(dy + 40, 470 + i * 14, out), s = lerp(0.6, 1, out);
				if (f.chorusBeats > i * 2) patron(c, p, f, px, py, true, { s });
			}
		}
		c.restore();
	}

	function booth(g: WG, fr: ReturnType<typeof frame>, crowdN: number, late: boolean) {
		const { c, f } = g, party = f.chorus;
		place(g, img.booth, fr.px, fr.py, fr.s);
		c.drawImage(img.booth ?? img.bar, 0, 0);
		// rain or snow on the little window
		weatherIn(c, f, BOOTH.win);
		const doze = false && late;
		patron(c, crowd[2], f, 214, 318, party, { doze: doze && f.kind !== 'chorus', s: 1.5 });
		patron(c, crowd[3], f, 340, 314, party, { doze: doze && hash(f.secI, 3) < 0.5, s: 1.5 });
		if (crowdN > 3) patron(c, crowd[4], f, 440, 360, party, { s: 1.5 });
		if (img.booth_front) c.drawImage(img.booth_front, 0, 0);
		dropMoulds(c, f, (i) => [200 + ((i * 41 + f.chorusN * 23) % 150), 262 + (i % 2) * 14]);
		const [cx, cy] = BOOTH.candle, fl = 0.8 + 0.2 * Math.sin(f.t * 11) * Math.sin(f.t * 6.7);
		glow(c, cx, cy, 70, K.amber, 0.22 * fl + (party ? f.kick * 0.1 : 0));
		glow(c, cx, cy, 10, K.gold, 0.7 * fl);
		// a clink of glasses over the table on the chorus downbeats
		if (party && f.inBar === 0) { const bf = ((f.beat % 1) + 1) % 1; if (bf < 0.3) { glow(c, 276, 240, 14, K.bone, (0.3 - bf) * 2.5); } }
		c.restore();
	}

	function floor(g: WG, fr: ReturnType<typeof frame>, crowdN: number) {
		const { c, f } = g, party = f.chorus;
		const im = img.floor ?? img.bar;
		place(g, im, fr.px, fr.py, fr.s);
		c.drawImage(im, 0, 0);
		const [hx, hy] = FLOOR.hearth, fl = 0.75 + 0.25 * Math.sin(f.t * 9) * Math.sin(f.t * 5.1);
		glow(c, hx, hy, 90, K.red, 0.18 * fl + (party ? f.kick * 0.12 : 0));
		glow(c, hx, hy, 40, K.amber, 0.35 * fl);
		particles(18, 31, f.t, 2.2, (i, age, r1) => { c.fillStyle = r1 < 0.5 ? K.gold : K.amber; c.fillRect(Math.round(hx + (r1 - 0.5) * 50 + Math.sin(age * 9 + i) * 4), Math.round(hy - age * 70), 1, 1); });
		// the dancers: a ring turning on the beat, pairs, a stamping line or a reel across the floor
		const n = party ? Math.min(crowd.length, crowdN + 3) : Math.min(3, crowdN);
		const ppl: [number, number, Pat, number][] = [];
		for (let i = 0; i < n; i++) {
			const p = crowd[i];
			let px: number, py: number;
			if (!party) { px = 120 + i * 140 + Math.sin(f.t * 0.2 + i) * 10; py = 455 - (i % 2) * 24; }
			else if (v.dance === 'ring' || f.finale) { const ang = (f.beat / 16) * TAU + (i / n) * TAU; px = FLOOR.mid[0] + Math.cos(ang) * 165; py = FLOOR.mid[1] + Math.sin(ang) * 30; }
			else if (v.dance === 'pairs') { const pr = Math.floor(i / 2), side = i % 2 ? 1 : -1, ang = (f.beat / 8) * TAU * side; px = 110 + pr * 150 + side * 22 + Math.cos(ang) * 6; py = 425 + (pr % 2) * 26 + Math.sin(ang) * 4; }
			else if (v.dance === 'stomp') { px = 70 + i * (380 / Math.max(1, n - 1)); py = 430 + (i % 2) * 18; }
			else { const k = (((f.bar / 4 + i / n) % 1) + 1) % 1; px = lerp(-40, 560, k); py = 418 + (i % 3) * 18; }
			ppl.push([px, py, p, i]);
		}
		ppl.sort((p, q) => p[1] - q[1]);
		if (lateNight(f) && !party) sleeper(c, f, 470, 430, 1);
		if (party && anim.s_couple) { const cp = anim.s_couple, bf = ((f.beat % 1) + 1) % 1; spr(c, cp[Math.floor(f.beat) % cp.length], FLOOR.mid[0] + Math.sin(f.bar * Math.PI / 2) * 40, FLOOR.mid[1] - 8 - Math.round(Math.sin(bf * Math.PI) * 2)); }
		for (const [px, py, p] of ppl) patron(c, p, f, px, py, party, { s: party ? lerp(0.85, 1.05, (py - 400) / 60) : 1 });
		dropMoulds(c, f, (i) => [70 + ((i * 67 + f.chorusN * 29) % 380), 470 + (i % 3) * 12], 1.5);
		c.restore();
	}

	function windowShot(g: WG, fr: ReturnType<typeof frame>) {
		const { c, f } = g, party = f.chorus, im = img.window ?? img.street;
		place(g, im, fr.px, fr.py, fr.s);
		c.drawImage(im, 0, 0);
		// shadows of the crowd thrown on the panes, dancing when the chorus comes
		const [wx, wy, ww, wh] = WIN.box;
		c.save(); c.beginPath(); c.rect(wx, wy, ww, wh); c.clip();
		const pulse = party ? f.kick * 0.25 : 0.06;
		glow(c, wx + ww / 2, wy + wh / 2, ww * 0.7, K.gold, 0.15 + pulse);
		for (let i = 0; i < 5; i++) {
			const p = crowd[i % crowd.length], fi = loopFrame(party ? p.party : p.calm, f, p.off, party);
			if (!fi) continue;
			const sx = wx + 20 + ((i * 61 + f.t * (party ? 6 : 2) * (i % 2 ? 1 : -1)) % (ww + 40) + ww + 40) % (ww + 40) - 20;
			spr(c, flat(fi, K.soot), sx, wy + wh + 26 - (party ? Math.round(Math.abs(Math.sin((f.beat + i * 0.5) * Math.PI)) * 4) : 0), { a: 0.85, flip: (Math.floor(f.bar) + i) % 2 === 0, s: 1.1 });
		}
		c.restore();
		if (img.window_bars) c.drawImage(img.window_bars, 0, 0);
		beam(c, wx + ww / 2, wy + wh, 0, 120, ww * 1.1, K.amber, 0.12 + pulse * 0.4);
		weatherIn(c, f, [0, 0, 512, 512]);
		c.restore();
	}

	function yard(g: WG, fr: ReturnType<typeof frame>) {
		const { c, f } = g, im = img.yard ?? img.street;
		place(g, im, fr.px, fr.py, fr.s);
		c.drawImage(im, 0, 0);
		// a sleeper on the barrels, and the birds of the morning
		sleeper(c, f, YARD.sleeper[0], YARD.sleeper[1], 1);
		for (let i = 0; i < 4; i++) {
			const k = ((f.t * 0.03 + i * 0.27) % 1), bx = lerp(-20, 540, k), by = 80 + i * 18 + Math.sin(f.t * 2 + i) * 6, up = Math.sin(f.t * 9 + i * 2) > 0;
			c.fillStyle = K.soot; c.fillRect(Math.round(bx), Math.round(by), 1, 1); c.fillRect(Math.round(bx) - 2, Math.round(by) - (up ? 1 : -1), 2, 1); c.fillRect(Math.round(bx) + 1, Math.round(by) - (up ? 1 : -1), 2, 1);
		}
		c.restore();
	}

	// --- weather, the jelly's contents, the frame ----------------------------------------------------------------
	function weatherIn(c: CanvasRenderingContext2D, f: Frame, [bx, by, bw, bh]: [number, number, number, number]) {
		if (v.outside === 'moon') return;
		c.save(); c.beginPath(); c.rect(bx, by, bw, bh); c.clip();
		if (v.outside === 'rain') {
			c.fillStyle = K.tan; c.globalAlpha = 0.45;
			particles(Math.round(bw * bh / 900) + 10, 41, f.t, 0.7, (i, age, r1) => { const xx = bx + r1 * bw + age * 10, yy = by - 6 + age / 0.7 * (bh + 12); c.fillRect(Math.round(xx), Math.round(yy), 1, 3); });
		} else if (v.outside === 'snow') {
			c.fillStyle = K.bone;
			particles(Math.round(bw * bh / 1400) + 8, 43, f.t, 8, (i, age, r1, r2) => { const xx = bx + r1 * bw + Math.sin(age * 4 + r2 * 9) * 5, yy = by - 3 + age / 8 * (bh + 6); c.fillRect(Math.round(xx), Math.round(yy), r2 < 0.2 ? 2 : 1, r2 < 0.2 ? 2 : 1); });
		} else if (v.outside === 'fog') {
			for (let i = 0; i < 4; i++) { const yy = by + bh * (0.3 + i * 0.2) + Math.sin(f.t * 0.2 + i) * 6; c.globalAlpha = 0.12; c.fillStyle = K.tan; c.fillRect(bx, Math.round(yy), bw, 10 + i * 3); }
		}
		c.restore();
	}
	function contents(g: WG) {
		const { c, W, H, f } = g;
		// a glaze of light across the jelly's surface
		c.save(); c.globalCompositeOperation = 'lighter';
		c.strokeStyle = K.parch; c.globalAlpha = 0.07 + (f.chorus ? 0.04 : 0); c.lineWidth = 3;
		c.beginPath(); c.ellipse(W * 0.3, H * 0.15, W * 0.55, H * 0.4, -0.35, Math.PI * 1.05, Math.PI * 1.35); c.stroke();
		c.lineWidth = 1; c.globalAlpha = 0.1;
		c.beginPath(); c.ellipse(W * 0.75, H * 0.9, W * 0.4, H * 0.3, -0.3, Math.PI * 1.7, Math.PI * 1.95); c.stroke();
		c.restore();
		// bubbles caught in it, rising very slowly
		c.fillStyle = K.parch;
		particles(10, 51, f.t, 30, (i, age, r1, r2) => { c.globalAlpha = 0.25 + r2 * 0.2; const xx = r1 * W + Math.sin(age * 6 + i) * 3, yy = H * (1.05 - age * 1.1); c.fillRect(Math.round(xx), Math.round(yy), 1, 1); if (r2 < 0.3) { c.fillRect(Math.round(xx) + 1, Math.round(yy) - 1, 1, 1); } });
		c.globalAlpha = 1;
		// the last chorus: jellies tumble down through everything, wobbling as they fall
		if (f.finale && moulds.length && v.bits !== 'none') particles(5, 57, f.t, 3.6, (i, age, r1, r2) => {
			const sq = Math.sin(age * 22 + i) * 0.12;
			spr(g.c, moulds[(i + Math.floor(r2 * 24)) % moulds.length], r1 * W, -24 + age * age * (H + 48), { sx: 1 + sq, sy: 1 - sq, rot: (r2 - 0.5) * age * 2, snap: false });
		});
		// peas and parsley hanging in the aspic, drifting
		if (peasOn && loose.length) particles(6, 53, f.t, 60, (i, age, r1, r2) => {
			const xx = r1 * (W + 40) - 20 + Math.sin(age * 5 + i) * 8, yy = r2 * H + Math.sin(age * 3 + i * 2) * 10 - age * 20;
			spr(g.c, loose[i % loose.length], xx, yy, { ax: 0.5, ay: 0.5, a: 0.75, rot: Math.sin(age * 4 + i) * 0.6 });
		});
	}
	function framing(g: WG) {
		const { c, W, H, f } = g;
		if (v.frame === 'tape') {
			if (Math.floor(g.time * 1.5) % 2 === 0) { c.fillStyle = K.red; c.fillRect(7, 7, 4, 4); }
			text(c, 'REC', 14, 6, K.bone);
			text(c, `SP  0:${String(Math.floor(f.t / 60)).padStart(2, '0')}:${String(Math.floor(f.t) % 60).padStart(2, '0')}`, 6, H - 12, K.bone);
			// a tracking band that creeps up the picture
			const ty = Math.round(H - ((g.time * 9) % (H + 30)));
			c.globalAlpha = 0.18; c.fillStyle = K.bone; for (let xx = 0; xx < W; xx += 3) if (hash(xx, Math.floor(g.time * 12)) < 0.5) c.fillRect(xx, ty, 2, 1); c.globalAlpha = 1;
			return;
		}
		const key = `${v.frame}${W}x${H}`;
		if (decoKey !== key) {
			decoKey = key; deco.width = W; deco.height = H;
			const d = deco.getContext('2d')!; d.clearRect(0, 0, W, H);
			if (v.frame === 'print') {
				// a woodblock's ragged inked edge
				d.fillStyle = K.ink;
				for (let xx = 0; xx < W; xx++) { const t = 2 + Math.floor(hash(xx, 1) * 3 + hash(Math.floor(xx / 5), 2) * 3); d.fillRect(xx, 0, 1, t); d.fillRect(xx, H - 2 - Math.floor(hash(xx, 3) * 4), 1, 6); }
				for (let yy = 0; yy < H; yy++) { const t = 2 + Math.floor(hash(yy, 4) * 3 + hash(Math.floor(yy / 5), 5) * 3); d.fillRect(0, yy, t, 1); d.fillRect(W - 2 - Math.floor(hash(yy, 6) * 4), yy, 6, 1); }
			} else if (v.frame === 'mould') {
				// the curve of the mould: dark at the corners with an amber rim of jelly catching light
				const gr = d.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.hypot(W, H) * 0.56);
				gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.8, 'rgba(10,8,7,0.75)'); gr.addColorStop(1, 'rgba(10,8,7,1)');
				d.fillStyle = gr; d.fillRect(0, 0, W, H);
				d.strokeStyle = K.amber; d.globalAlpha = 0.35; d.lineWidth = 1;
				d.beginPath(); d.ellipse(W / 2, H / 2, W * 0.55, H * 0.56, 0, Math.PI * 1.1, Math.PI * 1.45); d.stroke();
			}
		}
		if (v.frame !== 'none') c.drawImage(deco, 0, 0);
	}

	return {
		pal: TONES[v.tone] ?? undefined,
		draw(g: WG) {
			const { c, W, H, f, post } = g;
			const shot = shots[f.secI] ?? 'bar';
			// how full the place is: filling up over the song, fuller in the choruses; late nights start full
			const crowdN = Math.round(clamp((v.hour === 'early' ? 1 + f.progress * 4 : 3 + f.progress * 3) + (f.chorus ? 2 : 0), 1, 6));
			const darkness = v.hour === 'closing' ? 0.6 + 0.4 * smooth(0.7, 1, f.progress) : 0.7;
			const fr = frame(shot, f);
			c.fillStyle = K.ink; c.fillRect(0, 0, W, H);
			if (shot === 'bar') bar(g, fr, crowdN);
			else if (shot === 'street') street(g, fr, darkness);
			else if (shot === 'booth') booth(g, fr, crowdN, v.hour !== 'early');
			else if (shot === 'floor') floor(g, fr, crowdN);
			else if (shot === 'window') windowShot(g, fr);
			else yard(g, fr);
			// the night outside darkens a little more in the quiet parts; closing time dims everything
			const dim = (1 - f.level) * 0.12 + (f.alt ? 0.08 : 0) + (f.kind === 'intro' ? 0.4 * (1 - smooth(0, 1, f.secT / Math.max(1, f.secLen))) : 0) + (v.hour === 'closing' ? smooth(0.85, 1, f.progress) * 0.35 : 0);
			if (dim > 0.01) { c.fillStyle = K.ink; c.globalAlpha = dim; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
			contents(g);
			// the jelly: quiver, shear and squash, then the frame stays still over it
			const j = jelly(f);
			set(g, j.shear, j.squash);
			if (v.jelly === 'ripple' || (f.chorus && f.hit > 0.85)) post.wobble = [f.chorus ? 1.6 : 0.8, 1.5, 5];
			framing(g);
			// the moment a chorus lands: an amber flash; the last chorus, red
			if (f.drop > 0) post.flash = [f.finale ? K.red : K.gold, f.drop * f.drop * 0.3];
			if (f.runup > 0) post.zoom = 1 + f.runup * 0.04;
			if (f.chorus) post.zoom = 1 + f.barKick * 0.012;
			// a cut is a couple of frames of black, like a splice
			if ((f.secI > 0 && f.secT < 0.05) || fr.since < 0.035) post.fade = 1;
			post.fade = Math.max(post.fade, f.t < 1.2 ? 1 - f.t / 1.2 : 0, smooth(f.d - 3.5, f.d, f.t));
			post.crt = v.frame === 'tape' ? 0.75 : 0.55; post.dither = v.tone === 'ink' ? 0.14 : 0.1;
		},
	};
}

// rooms whose pictures are found by tools/worlds/aspic_prep.py
const FLOOR = { hearth: [256, 215] as [number, number], mid: [256, 432] as [number, number] };
const WIN = { box: [130, 146, 222, 160] as [number, number, number, number] };
const YARD = { sleeper: [304, 462] as [number, number] };

const world: WorldDef = {
	id: 'aspic', pal: PAL, short: 180,
	img: { bar: 'bar.png', bar_front: 'bar_front.png', street: 'street.png', sign: 'sign.png', booth: 'booth.png', booth_front: 'booth_front.png', floor: 'floor.png', window: 'window.png', window_bars: 'window_bars.png', yard: 'yard.png' },
	anim: {
		lamps: ['lamps.png', 14], moulds: ['moulds.png', 24], loose: ['loose.png', 3],
		...Object.fromEntries(LOOPS.map((k) => [`p_${k}`, [`p_${k}.png`, k.endsWith('_drink') ? 9 : 8] as [string, number]])),
		...Object.fromEntries(STILLS.map((k) => [`s_${k}`, [`s_${k}.png`, 4] as [string, number]])),
	},
	create,
};
export default world;
