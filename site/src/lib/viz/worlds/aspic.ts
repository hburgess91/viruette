// ASPIC: a tavern at night, cut in wood and set in jelly. Animal-headed patrons drink, talk, argue, play cards and doze
// (nobody dances: when a chorus lands the room itself sways like a jelly turned out of its mould); lamps swing in time; outside the street shines wet under the sign. The whole
// picture is held in aspic: on every beat it quivers like something turned out of a mould, and when a chorus lands it
// shudders and little moulds of jelly drop onto the counter and wobble along. Nobody here plays an instrument: the
// music is only ever felt, in the lamps, the floor and the jelly.
//
// Every song gets its own night (see `version`): the colour of the print (sepia woodcut, absinthe, claret, gaslight,
// tallow, a faded home-movie tape, stark ink), the hour (early, late with sleepers, closing time when the lamps go
// out), the weather outside, how the jelly moves (quiver, slosh, set, ripple), what is suspended in it, the frame around
// the picture, the lamps, the cast, and the song's own route through fourteen places (bar, taps, booth, card table,
// hearth, floor, kitchen, cellar, guest room, window, street, canal, alley, yard), cut on the bars.
import type { WorldDef, WG, Ctx } from '../world.ts';
import type { Analysis, Frame } from '../engine.ts';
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

type Shot = 'bar' | 'street' | 'booth' | 'floor' | 'window' | 'yard' | 'kitchen' | 'cellar' | 'cards' | 'hearth' | 'room' | 'canal' | 'taps' | 'alley';
const PLACES: Shot[] = ['bar', 'street', 'booth', 'floor', 'window', 'yard', 'kitchen', 'cellar', 'cards', 'hearth', 'room', 'canal', 'taps', 'alley'];
type Who = 'horse' | 'bird' | 'bull' | 'pig' | 'hare' | 'owl' | 'goat' | 'cat' | 'argue';
// what each patron does: drinks, talks, argues, wipes the counter, or (the stills) sits, leans, dozes; nobody dances
const MOVES: Record<Who, { calm: string[]; still: string; poses?: number[] }> = {
	horse: { calm: ['horse_drink', 'horse_drink', 'horse_sway'], still: 's_horse' },
	bird: { calm: ['bird_drink'], still: 's_bird', poses: [0] },
	bull: { calm: ['bull_argue', 'bull_laugh'], still: 's_bull' },
	pig: { calm: ['pig_wipe', 'pig_toast'], still: 's_pig' },
	hare: { calm: ['hare_drink'], still: 's_hare' },
	owl: { calm: [], still: 's_owl' },
	goat: { calm: [], still: 's_goat' },
	cat: { calm: [], still: 's_cat', poses: [0, 1] },
	argue: { calm: [], still: 's_argue' },
};
const SIPS = new Set(['horse_drink', 'bird_drink', 'hare_drink', 'pig_toast']);
const LOOPS = ['horse_drink', 'horse_sway', 'bird_drink', 'bull_argue', 'bull_laugh', 'pig_wipe', 'pig_toast', 'hare_drink', 'walk'];
const STILLS = ['hare', 'argue', 'walker', 'horse', 'bull', 'pig', 'cat', 'goat', 'owl'];

/** The song's own night in the tavern, chosen once from its number. */
function version(n: number) {
	const r = rng(Math.imul(n + 1, 2654435761) ^ 0x5bd1e995), pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
	const tone = pick(['woodcut', 'woodcut', 'absinthe', 'claret', 'gaslight', 'tallow', 'tape', 'ink'] as const);
	const crowd: Who[] = ['horse', 'bird', 'bull', 'hare', 'owl', 'cat'];
	for (let i = crowd.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [crowd[i], crowd[j]] = [crowd[j], crowd[i]]; }
	return {
		tone,
		hour: pick(['early', 'late', 'late', 'closing'] as const),
		outside: pick(['moon', 'moon', 'rain', 'rain', 'fog', 'snow'] as const),
		jelly: pick(['quiver', 'quiver', 'slosh', 'set', 'ripple'] as const),
		bits: pick(['moulds', 'moulds', 'peas', 'both', 'none'] as const),
		talk: pick(['quiet', 'rowdy', 'cards'] as const),
		frame: tone === 'tape' ? 'tape' : pick(['none', 'none', 'mould', 'print', 'print', 'tape'] as const),
		lamp: Math.floor(r() * 14), swing: 0.6 + r() * 0.8,
		// the song's route: it arrives from outside, drinks its way round the house, and goes home
		decks: {
			intro: shuffle(['street', 'canal', 'alley', 'window'] as Shot[], r), outro: shuffle(['street', 'yard', 'alley', 'canal', 'room'] as Shot[], r),
			verse: shuffle(PLACES, r), bridge: shuffle(['cellar', 'room', 'kitchen', 'yard', 'window', 'hearth', 'alley', 'canal'] as Shot[], r),
			chorus: shuffle(['bar', 'floor', 'taps', 'booth', 'cards', 'hearth', 'kitchen', 'street', 'window', 'bar', 'floor'] as Shot[], r),
		},
		chBars: pick([1, 2, 2]), vBars: pick([2, 3, 4]),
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
	kitchen: [[256, 280], [320, 300, 1.5], [110, 300, 1.4], [256, 180]],
	cellar: [[256, 300], [257, 230, 1.4], [120, 300, 1.3], [400, 280, 1.3]],
	cards: [[256, 256], [230, 260, 1.4], [330, 380, 1.3], [400, 150, 1.4]],
	hearth: [[256, 280], [240, 300, 1.45], [90, 330, 1.35], [410, 340, 1.35]],
	room: [[256, 300], [320, 250, 1.4], [120, 350, 1.3], [400, 360, 1.3]],
	canal: [[256, 280], [170, 230, 1.4], [400, 380, 1.3], [256, 420]],
	taps: [[256, 260], [420, 260, 1.4], [300, 330, 1.45], [200, 120, 1.3]],
	alley: [[256, 300], [180, 330, 1.4], [320, 150, 1.35], [420, 400, 1.3]],
};

const osc = (t: number, w = 3.1, d = 4.5) => (t < 0 ? 0 : Math.exp(-t * d) * Math.sin(t * TAU * w));

function create(x: Ctx) {
	const { img, anim, a } = x, v = version(x.variant);
	const isCh = (k: string) => k === 'chorus' || k === 'peak';
	const chs = a.s.map((s, i) => [s, i] as const).filter(([s]) => isCh(s[2]));
	const lastCh = chs.length ? chs[chs.length - 1][1] : -1;
	// the song cut into shots on its bars: every bar or two in a chorus, two to four in a verse; the song's own order
	const okS = (l: Shot[]) => l.filter((p) => !!img[p]);
	const cuts = cutSong(a, { intro: okS(v.decks.intro), outro: okS(v.decks.outro), verse: okS(v.decks.verse), bridge: okS(v.decks.bridge), chorus: okS(v.decks.chorus) }, { chBars: v.chBars, vBars: v.vBars });
	void lastCh;
	// who is in tonight: a barkeep and a rotating crowd
	type Pat = { who: Who; calm: string; off: number; flip: boolean };
	const R = rng(v.seed);
	const mk = (who: Who): Pat => ({ who, calm: MOVES[who].calm.length ? MOVES[who].calm[Math.floor(R() * MOVES[who].calm.length)] : '', off: Math.floor(R() * 16), flip: R() < 0.5 });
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
		// gestures run at their own easy pace, not on the beat
		const seq = n * 2 - 2, i = (((Math.floor(f.t * 3.2 + off * 1.7) % seq) + seq) % seq); void fast;
		return fr[i < n ? i : seq - i];
	}
	/** One patron at (x, y) (feet): drinking, talking, wiping, or still (sitting, leaning, dozing). They breathe; they
	 *  do not move to the beat. */
	function patron(c: CanvasRenderingContext2D, p: Pat, f: Frame, x: number, y: number, _party: boolean, o: { s?: number; doze?: boolean; a?: number } = {}) {
		let im = p.calm && !o.doze ? loopFrame(p.calm, f, p.off, false) : undefined;
		if (!im) { const st = anim[MOVES[p.who].still], poses = MOVES[p.who].poses; im = st?.[poses ? poses[p.off % poses.length] : p.off % Math.max(1, st.length)]; }
		if (!im) return;
		const s = o.s ?? 1, breathe = Math.sin(f.t * (o.doze ? 1.1 : 1.6) + p.off) * (o.doze ? 0.02 : 0.008);
		spr(c, im, x, y, { flip: p.flip, sx: s, sy: s * (1 + breathe), a: o.a });
		if (o.doze) {
			const k = ((f.t * 0.4 + p.off * 0.37) % 1);
			text(c, 'z', x + 8 + k * 6, y - im.height * s - 4 - k * 14, K.parch, 1, 0);
		}
	}

	// --- the camera --------------------------------------------------------------------------------------------------
	/** The framing for this moment: held for a phrase (shorter in a chorus), with a slow drift; a new one is a cut. */
	function frame(shot: Shot, f: Frame, cut: { t0: number; t1: number; cls: string }) {
		const list = FRAMES[shot], phraseLen = f.chorus ? 2 : 4;
		// the opening and the close: each shot one long move, in towards the door, or slowly away
		if (cut.cls === 'intro' || cut.cls === 'outro') {
			const k = smooth(0, 1, (f.t - cut.t0) / Math.max(2, cut.t1 - cut.t0)), A = list[1 % list.length], B = list[0];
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
			patron(c, p, f, sx, sy, party, { doze: p.who === 'goat' });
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
				const p = crowd[i + 1], im = p.calm ? loopFrame(p.calm, f, p.off, false) : anim[MOVES[p.who].still]?.[0];
				if (im) spr(c, flat(im, K.soot), wx + 12 + i * 26 + Math.sin(f.t * 0.3 + i) * 4, wy + wh + 30, { flip: p.flip });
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
		// someone staggers home past the door now and then
		const W2 = anim.p_walk ?? anim.s_walker;
		const lap = Math.floor(f.bar / 8), k = (f.bar / 8) % 1;
		if (W2?.length && hash(lap, 11) < 0.75 && !party) {
			const dir = hash(lap, 12) < 0.5 ? 1 : -1, wx = dir > 0 ? lerp(-60, 560, k) : lerp(560, -60, k);
			const fi = Math.floor(f.t * 6) % W2.length;
			spr(c, W2[fi], wx + Math.sin(f.t * 2.1) * 3, 508, { flip: dir < 0, rot: Math.sin(f.t * 2.1) * 0.05, snap: false });
		}
		// in a chorus the door swings open on the bar and the room's light spills out over the cobbles
		if (party) { const k = Math.exp(-((((f.bar % 1) + 1) % 1) * 3)); beam(c, dx, dy - 10, 0.5, 220, 160, K.gold, 0.12 + k * 0.2); }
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
		// the room: people standing about with their drinks, talking, one asleep by the fire; in a chorus more come in
		const n = Math.min(crowd.length, (party ? crowdN + 2 : crowdN));
		const spots: [number, number][] = [[95, 440], [190, 470], [330, 462], [420, 430], [250, 425], [470, 488]];
		const ppl: [number, number, Pat][] = [];
		for (let i = 0; i < Math.min(n, spots.length); i++) ppl.push([spots[i][0] + Math.sin(f.t * 0.15 + i) * 4, spots[i][1], crowd[i]]);
		ppl.sort((p, q) => p[1] - q[1]);
		if (lateNight(f) || party) sleeper(c, f, 470, 430, 1);
		// two at a table by the wall, arguing over their drinks
		if (anim.s_argue) spr(c, anim.s_argue[v.seed % anim.s_argue.length], 150, 405, { sy: 1 + Math.sin(f.t * 1.4) * 0.01 });
		for (const [px, py, p] of ppl) patron(c, p, f, px, py, party, { s: lerp(0.9, 1.05, (py - 420) / 70) });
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
			const p = crowd[i % crowd.length], fi = p.calm ? loopFrame(p.calm, f, p.off, false) : anim[MOVES[p.who].still]?.[0];
			if (!fi) continue;
			const sx = wx + 20 + ((i * 61 + f.t * 2 * (i % 2 ? 1 : -1)) % (ww + 40) + ww + 40) % (ww + 40) - 20;
			spr(c, flat(fi, K.soot), sx, wy + wh + 26, { a: 0.85, flip: p.flip, s: 1.1 });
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

	// --- the rework's places ------------------------------------------------------------------------------------------
	/** A piece of the picture that quivers like a jelly on its plate: the top slides, the foot stays put. */
	function quiver(c: CanvasRenderingContext2D, im: Img, x0: number, y0: number, w: number, h: number, amp: number, t: number) {
		if (Math.abs(amp) < 0.2) return;
		for (let y = 0; y < h; y += 2) { const u = 1 - y / h, dx = Math.round(amp * u * u * Math.sin(t)); if (dx) c.drawImage(im, x0, y0 + y, w, 2, x0 + dx, y0 + y, w, 2); }
	}
	/** How hard the jellies shake now: a kick on every beat, a big shudder when the chorus lands. */
	const shake = (f: Frame) => { const bf = ((f.beat % 1) + 1) % 1; return osc(bf * f.spb, 3.4, 4) * (f.chorus ? 4 : 2) + (f.dropAge < 3 ? osc(f.dropAge, 2.4, 1.6) * 6 : 0); };
	function lampGlow(c: CanvasRenderingContext2D, x0: number, y0: number, r: number, f: Frame, i = 0, beat = false) {
		const fl = 0.85 + 0.15 * Math.sin(f.t * 13 + i * 3) * Math.sin(f.t * 7.3 + i);
		const pulse = beat && f.chorus ? Math.exp(-((((f.beat - i) % 4) + 4) % 4) * 2) * 0.35 : 0;
		glow(c, x0, y0, r, K.amber, (0.25 + pulse) * fl); glow(c, x0, y0, r * 0.3, K.gold, 0.5 * fl + pulse);
	}
	function steam(c: CanvasRenderingContext2D, f: Frame, x0: number, y0: number, n: number, seed: number, rise = 90) {
		c.fillStyle = K.parch;
		particles(n, seed, f.t, 3, (i, age, r1) => { c.globalAlpha = (1 - age) * 0.35; c.fillRect(Math.round(x0 + (r1 - 0.5) * 30 + Math.sin(age * 5 + i) * 8 * age), Math.round(y0 - age * rise), 2, 2); });
		c.globalAlpha = 1;
	}
	function kitchen(g: WG, fr: ReturnType<typeof frame>) {
		const { c, f } = g, im = img.kitchen; place(g, im, fr.px, fr.py, fr.s); c.drawImage(im, 0, 0);
		// the jellies on the table quiver on every beat; the pots steam harder in a chorus
		quiver(c, im, 290, 275, 110, 70, shake(f), f.t * 20);
		steam(c, f, 90, 270, f.chorus ? 30 : 14, 91); steam(c, f, 160, 275, f.chorus ? 20 : 8, 93);
		glow(c, 127, 360, 50, K.red, 0.2 + (f.chorus ? f.kick * 0.2 : 0.05));
		lampGlow(c, 339, 120, 60, f, 0, true);
		// the cook (the barkeep) wiping a bowl at the end of the table
		patron(c, keep, f, 470, 470, f.chorus, { s: 1.1 });
		c.restore();
	}
	function cellar(g: WG, fr: ReturnType<typeof frame>) {
		const { c, f } = g, im = img.cellar; place(g, im, fr.px, fr.py, fr.s); c.drawImage(im, 0, 0);
		// the lantern on its hook swings with the bar; the floor above thumps on the kick (dust sifts down)
		const ang = swingAng(f, 0);
		lampGlow(c, 257 + Math.sin(ang) * 20, 207, 80, f, 0);
		c.fillStyle = K.tan;
		particles(f.chorus ? 40 : 12, 95, f.t, 2.5, (i, age, r1) => { c.globalAlpha = (1 - age) * (f.chorus ? 0.3 + f.kick * 0.5 : 0.3); c.fillRect(Math.round(60 + r1 * 400), Math.round(30 + age * 200), 1, 1); });
		c.globalAlpha = 1;
		glow(c, 230, 180, 70, K.red, 0.12 + (f.chorus ? f.kick * 0.15 : 0));
		c.restore();
	}
	function cardTable(g: WG, fr: ReturnType<typeof frame>) {
		const { c, f } = g, im = img.cards; place(g, im, fr.px, fr.py, fr.s); c.drawImage(im, 0, 0);
		// a card dealt across the table on every bar (every beat in a chorus), the coins glinting
		const per = f.chorus ? 1 : 4, u = ((f.beat / per) % 1 + 1) % 1, n = Math.floor(f.beat / per);
		const sx = 450, sy = 470, tx = 150 + hash(n, 3) * 220, ty = 210 + hash(n, 4) * 180, k = smooth(0, 0.45, u);
		c.save(); c.translate(lerp(sx, tx, k), lerp(sy, ty, k)); c.rotate(lerp(0.6, (hash(n, 5) - 0.5) * 1.2, k) + (1 - k) * 4);
		c.fillStyle = K.bone; c.fillRect(-12, -17, 24, 34); c.strokeStyle = K.umber; c.lineWidth = 1; c.strokeRect(-11.5, -16.5, 23, 33);
		c.fillStyle = hash(n, 6) < 0.5 ? K.red : K.ink; c.fillRect(-3, -4, 6, 8);
		c.restore();
		for (let i = 0; i < 5; i++) { const on = Math.floor(f.beat) % 5 === i; if (on) glow(c, [210, 270, 330, 250, 300][i], [250, 230, 410, 420, 270][i], 8, K.gold, (1 - (((f.beat % 1) + 1) % 1)) * 0.9); }
		lampGlow(c, 444, 40, 90, f, 1);
		steam(c, f, 345, 110, 10, 97, 60);
		c.restore();
	}
	function hearth(g: WG, fr: ReturnType<typeof frame>) {
		const { c, f } = g, im = img.hearth; place(g, im, fr.px, fr.py, fr.s); c.drawImage(im, 0, 0);
		// the fire leaps on the kick and throws sparks up the chimney
		const fl = 0.75 + 0.25 * Math.sin(f.t * 9) * Math.sin(f.t * 5.1);
		glow(c, 240, 320, 110, K.red, 0.2 * fl + (f.chorus ? f.kick * 0.25 : 0.05)); glow(c, 240, 330, 50, K.gold, 0.4 * fl);
		c.fillStyle = K.gold; particles(f.chorus ? 26 : 12, 99, f.t, 1.8, (i, age, r1) => { c.globalAlpha = 1 - age; c.fillRect(Math.round(200 + r1 * 80 + Math.sin(age * 9 + i) * 4), Math.round(330 - age * 110), 1, 1); }); c.globalAlpha = 1;
		lampGlow(c, 47, 180, 40, f, 0, true); lampGlow(c, 480, 213, 40, f, 2, true);
		// one dozes in the armchair, one warms a drink at the fire
		sleeper(c, f, 405, 400, 1);
		patron(c, crowd[3], f, 95, 420, f.chorus, { s: 1 });
		c.restore();
	}
	function room(g: WG, fr: ReturnType<typeof frame>) {
		const { c, f } = g, im = img.room; place(g, im, fr.px, fr.py, fr.s); c.drawImage(im, 0, 0);
		// a candle by the bed; the noise from downstairs comes up through the boards: the jug rattles on the beat
		lampGlow(c, 329, 290, 70, f, 0);
		quiver(c, im, 420, 380, 60, 60, shake(f) * 0.5, f.t * 24);
		beam(c, 320, 193, 0.35, 260, 120, K.parch, 0.06 + (f.chorus ? f.kick * 0.05 : 0));
		c.restore();
	}
	function canal(g: WG, fr: ReturnType<typeof frame>) {
		const { c, f } = g, im = img.canal; place(g, im, fr.px, fr.py, fr.s); c.drawImage(im, 0, 0);
		// the water: bands of it slide, the lit windows breaking up in it; more in a chorus
		const amp = 1 + (f.chorus ? 1.5 + f.kick * 2 : 0.5);
		for (let y = 330; y < 512; y += 3) { const off = Math.round(Math.sin(f.t * 1.8 + y * 0.2) * amp * (0.4 + (y - 330) / 180)); if (off) c.drawImage(im, 0, y, 512, 3, off, y, 512, 3); }
		lampGlow(c, 24, 173, 40, f, 0, true); lampGlow(c, 249, 211, 40, f, 1, true);
		// someone crosses the bridge on the way home
		const W2 = anim.p_walk, k = ((f.t / 14) % 1);
		if (W2?.length) spr(c, W2[Math.floor(f.t * 6) % W2.length], lerp(60, 290, k), 182 + Math.sin(k * Math.PI) * -10, { s: 0.45 });
		weatherIn(c, f, [0, 0, 512, 512]);
		c.restore();
	}
	function taps(g: WG, fr: ReturnType<typeof frame>) {
		const { c, f } = g, im = img.taps; place(g, im, fr.px, fr.py, fr.s); c.drawImage(im, 0, 0);
		// the tankards on their hooks clink together, the jelly on the counter shivers on the beat
		quiver(c, im, 0, 40, 450, 130, shake(f) * 0.6, f.t * 18);
		quiver(c, im, 250, 300, 100, 60, shake(f) * 1.3, f.t * 22);
		lampGlow(c, 491, 107, 70, f, 0, true);
		if (f.chorus && f.inBar === 0) glow(c, 420, 250, 30, K.bone, Math.max(0, 1 - (((f.beat % 1) + 1) % 1) * 3) * 0.7);
		c.restore();
	}
	function alley(g: WG, fr: ReturnType<typeof frame>) {
		const { c, f } = g, im = img.alley; place(g, im, fr.px, fr.py, fr.s); c.drawImage(im, 0, 0);
		// the back door breathes light with the kick: the room inside is loud
		const k = 0.15 + (f.chorus ? f.kick * 0.35 : f.kick * 0.1);
		glow(c, 173, 340, 80, K.amber, k); beam(c, 173, 330, -0.2, 160, 110, K.gold, k * 0.5);
		// the washing overhead stirs
		quiver(c, im, 260, 140, 130, 60, Math.sin(f.t * 0.8) * 3, f.t * 2);
		const W2 = anim.p_walk, lap = Math.floor(f.t / 12), u = (f.t / 12) % 1;
		if (W2?.length && hash(lap, 21) < 0.7) spr(c, W2[Math.floor(f.t * 6) % W2.length], lerp(560, 300, u), 470 - u * 30, { s: lerp(1, 0.7, u), flip: true });
		weatherIn(c, f, [0, 0, 512, 512]);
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
			const cut = cutAt(cuts, f.t), shot = cut.id;
			post.shot = shot;
			// how full the place is: filling up over the song, fuller in the choruses; late nights start full
			const crowdN = Math.round(clamp((v.hour === 'early' ? 1 + f.progress * 4 : 3 + f.progress * 3) + (f.chorus ? 2 : 0), 1, 6));
			const darkness = v.hour === 'closing' ? 0.6 + 0.4 * smooth(0.7, 1, f.progress) : 0.7;
			const fr = frame(shot, f, cut);
			c.fillStyle = K.ink; c.fillRect(0, 0, W, H);
			if (shot === 'bar') bar(g, fr, crowdN);
			else if (shot === 'street') street(g, fr, darkness);
			else if (shot === 'booth') booth(g, fr, crowdN, v.hour !== 'early');
			else if (shot === 'floor') floor(g, fr, crowdN);
			else if (shot === 'window') windowShot(g, fr);
			else if (shot === 'kitchen') kitchen(g, fr);
			else if (shot === 'cellar') cellar(g, fr);
			else if (shot === 'cards') cardTable(g, fr);
			else if (shot === 'hearth') hearth(g, fr);
			else if (shot === 'room') room(g, fr);
			else if (shot === 'canal') canal(g, fr);
			else if (shot === 'taps') taps(g, fr);
			else if (shot === 'alley') alley(g, fr);
			else yard(g, fr);
			// the night outside darkens a little more in the quiet parts; closing time dims everything
			const dim = (1 - f.level) * 0.12 + (f.alt ? 0.08 : 0) + (f.kind === 'intro' ? 0.2 * (1 - smooth(0, 1, f.secT / Math.max(1, f.secLen))) : 0) + (v.hour === 'closing' ? smooth(0.85, 1, f.progress) * 0.35 : 0);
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
			if ((f.t - cut.t0 < 0.05 && f.t > 1) || fr.since < 0.035) post.fade = 0.45;
			post.fade = Math.max(post.fade, f.t < 1.2 ? 1 - f.t / 1.2 : 0, smooth(f.d - 3, f.d, f.t));
			post.crt = v.frame === 'tape' ? 0.75 : 0.55; post.dither = v.tone === 'ink' ? 0.14 : 0.1;
		},
	};
}

// rooms whose pictures are found by tools/worlds/aspic_prep.py
const FLOOR = { hearth: [256, 215] as [number, number], mid: [256, 432] as [number, number] };
const WIN = { box: [130, 146, 222, 160] as [number, number, number, number] };
const YARD = { sleeper: [304, 462] as [number, number] };

// --- the song cut into shots ------------------------------------------------------------------------------------
type Cls = 'intro' | 'verse' | 'chorus' | 'bridge' | 'outro';
interface Cut<P extends string> { id: P; t0: number; t1: number; n: number; cls: Cls; si: number; first: boolean }
/** Chorus shots of one or two bars, verse shots of two to four (never much over 13 s), intro and outro their own places;
 *  each place not seen again for a minute when it can be helped, in the song's own order. */
function cutSong<P extends string>(a: Analysis, decks: Record<Cls, P[]>, o: { chBars: number; vBars: number }): Cut<P>[] {
	const isCh = (k: string) => k === 'chorus' || k === 'peak';
	const cls = (si: number): Cls => { const k = a.s[si]?.[2] ?? 'verse'; return isCh(k) ? 'chorus' : k === 'bridge' ? 'bridge' : k === 'intro' ? 'intro' : k === 'outro' ? 'outro' : 'verse'; };
	const secAt = (t: number) => { const i = a.s.findIndex(([s0, s1]) => t >= s0 && t < s1); return i < 0 ? (t <= (a.s[0]?.[0] ?? 0) ? 0 : a.s.length - 1) : i; };
	const barT: number[] = [];
	for (let i = Math.max(0, a.bar); i < a.b.length; i += 4) barT.push(a.b[i]);
	const bl0 = barT.length > 1 ? (barT[barT.length - 1] - barT[0]) / (barT.length - 1) : 2;
	// where the beats were not found (a long fade at either end), carry on the bars at the song's pace
	while (barT.length && barT[0] > bl0 * 1.2) barT.unshift(barT[0] - bl0);
	if (!barT.length || barT[0] > 0.5) barT.unshift(0);
	while (barT[barT.length - 1] + bl0 < a.d - bl0 * 0.4) barT.push(barT[barT.length - 1] + bl0);
	barT.push(a.d);
	const barLen = Math.max(0.8, bl0);
	const lenFor = (c: Cls) => {
		let L = c === 'chorus' ? o.chBars : c === 'intro' || c === 'outro' ? 4 : c === 'bridge' ? Math.min(o.vBars, 3) : o.vBars;
		while (L * barLen < (c === 'chorus' ? 2.6 : 4.5) && L < 16) L *= 2;
		while (L > 1 && L * barLen > (c === 'chorus' ? 8 : 13)) L--;
		return L;
	};
	const last: Record<string, number> = {}, ptr: Record<string, number> = {};
	const out: Cut<P>[] = [];
	let k = 0, n = 0;
	while (k < barT.length - 1) {
		const t0 = barT[k], si = secAt(t0 + 0.08), c = cls(si), L = lenFor(c);
		let j = k + 1;
		while (j < barT.length - 1 && j - k < L && secAt(barT[j] + 0.08) === si) j++;
		// a sliver left at the end of a section joins this shot
		if (j < barT.length - 1 && secAt(barT[j] + 0.08) === si && barT[Math.min(barT.length - 1, j + 1)] - barT[j] < barLen * 0.6) j++;
		const t1 = j >= barT.length - 1 ? a.d : barT[j];
		const deck = decks[c].length ? decks[c] : decks.verse, prev = out[out.length - 1]?.id;
		const p0 = ptr[c] ?? 0;
		let pick = -1, best = -1, bestAge = -1;
		for (let q = 0; q < deck.length; q++) {
			const i = (p0 + q) % deck.length, id = deck[i]; if (id === prev) continue;
			const age = t0 - (last[id] ?? -999);
			if (age >= 60) { pick = i; break; }
			if (age > bestAge) { bestAge = age; best = i; }
		}
		if (pick < 0) pick = best < 0 ? p0 % deck.length : best;
		ptr[c] = pick + 1;
		const id = deck[pick];
		out.push({ id, t0, t1, n: n++, cls: c, si, first: !out.length || out[out.length - 1].si !== si });
		last[id] = t1; k = j;
	}
	return out;
}
const cutAt = <T extends { t0: number }>(cuts: T[], t: number) => { let lo = 0, hi = cuts.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (cuts[m].t0 <= t) lo = m; else hi = m - 1; } return cuts[lo]; };
const shuffle = <T,>(xs: T[], r: () => number) => { const o = xs.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };

const world: WorldDef = {
	id: 'aspic', pal: PAL, short: 180,
	img: { kitchen: 'kitchen.png', cellar: 'cellar.png', cards: 'cards.png', hearth: 'hearth.png', room: 'room.png', canal: 'canal.png', taps: 'taps.png', alley: 'alley.png', bar: 'bar.png', bar_front: 'bar_front.png', street: 'street.png', sign: 'sign.png', booth: 'booth.png', booth_front: 'booth_front.png', floor: 'floor.png', window: 'window.png', window_bars: 'window_bars.png', yard: 'yard.png' },
	anim: {
		lamps: ['lamps.png', 14], moulds: ['moulds.png', 24], loose: ['loose.png', 3],
		...Object.fromEntries(LOOPS.map((k) => [`p_${k}`, [`p_${k}.png`, k.endsWith('_drink') ? 9 : 8] as [string, number]])),
		...Object.fromEntries(STILLS.map((k) => [`s_${k}`, [`s_${k}.png`, 4] as [string, number]])),
	},
	create,
};
export default world;
