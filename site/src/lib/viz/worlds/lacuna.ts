// LACUNA: the record's dream, drawn like the sleeve: black stipple and engraving on off-white paper, and an eye that
// watches. A bare plain under an enormous sky, where the eye hangs; a well on the plain and the endless stone shaft
// beneath it that you fall down through; an empty room whose picture frame holds the eye; a corridor of doors; an
// attic where a bare bulb draws the moths; a staircase into the clouds; a black lake with the eye for a moon.
// The demo sessions get the same dream on home-video tape: a porch light, a television, a car on the plain road,
// a backyard, a kitchen table, with the date burnt into the corner.
//
// Verses keep the eye half shut and the moths few; the run-up into a chorus wakes everything (the eye trembles open,
// the engraved rosette behind it inks itself in, the fall quickens); the chorus is the world opening: the eye wide,
// moths swarming the light, things lifting off the ground, the paper mat around the picture falling away. The last
// chorus brings the red ink. Every song is its own version (see `version`): its ink and paper, its route through the
// places, its sky, how the watcher shows itself, its rosette, its moths, its floating things, how shots cut, the mat.
import type { WorldDef, WG, Ctx } from '../world.ts';
import type { Analysis } from '../engine.ts';
import { clamp, glow, hash, lerp, smooth, spr, TAU, beam, particles, rng, flat, type Img } from '../kit.ts';
import { text } from '../font.ts';

const PAL = ['#0b0a0a', '#2a2726', '#4f4a46', '#7d7671', '#aaa39b', '#d3cdc3', '#efeae0', '#fbf8f1', '#b8322a', '#7a1f1b', '#6f8fa6', '#3b5266', '#e2b04a', '#f6e2a4'];
const C = { ink: PAL[0], soot: PAL[1], dk: PAL[2], mid: PAL[3], lt: PAL[4], pale: PAL[5], paper: PAL[6], white: PAL[7], red: PAL[8], redD: PAL[9], blue: PAL[10], blueD: PAL[11], lamp: PAL[12], lampL: PAL[13] };

// the song's ink and paper: eight steps from darkest to lightest, then (optionally) its own accents
const TONES: Record<string, [string[], string[]?]> = {
	paper: [PAL.slice(0, 8)],
	sepia: [['#140d08', '#33231a', '#57402e', '#806248', '#a88a6a', '#cdb491', '#e9dcc0', '#f8f0de']],
	cyanotype: [['#06122a', '#0d2747', '#1b416c', '#335f8c', '#6489ad', '#9db8cf', '#d0dfe9', '#eef4f6'], ['#e8f0f4', '#9db8cf', '#f2c94c', '#8a6a2e', '#f6e2a4', '#fff6d8']],
	negative: [['#fbf8f1', '#e6e0d5', '#c4bdb2', '#958e86', '#68625c', '#3b3734', '#1c1a19', '#0b0a0a']],
	sanguine: [['#160806', '#3a1410', '#62241b', '#8c3a2b', '#b45f48', '#d38e74', '#ecc3ad', '#f8e8dc'], ['#2a1210', '#160806', '#5f7f94', '#34485a', '#e2b04a', '#f6e2a4']],
	bruise: [['#0e0b14', '#241d31', '#3c3150', '#5c4f72', '#837896', '#aea6bb', '#d8d3df', '#f4f1f6']],
	xerox: [['#060606', '#0b0b0b', '#1d1d1d', '#3a3a3a', '#cfcfcf', '#e8e8e8', '#f6f6f6', '#ffffff']],
	verdigris: [['#07110e', '#14271f', '#24413a', '#3d6157', '#678a7e', '#9db8ab', '#cfe0d6', '#f0f6f1']],
	// home video
	tape: [['#0f1020', '#262238', '#46395a', '#76606e', '#a6898a', '#cfb3a2', '#ecd8c0', '#fff2dc'], ['#d8443a', '#8a2a30', '#5f8fc0', '#2f4a78', '#f0b84a', '#ffe6a8']],
	kodak: [['#120c06', '#2e1f12', '#55391f', '#82603a', '#ad8a5c', '#d4b688', '#efdcb4', '#fff5e0'], ['#d0442e', '#7a2418', '#6f98a8', '#3b5a66', '#f2b440', '#ffe3a0']],
	tvblue: [['#06101a', '#0e2236', '#1c3b58', '#33607e', '#5e8ca4', '#98bccc', '#cde2e6', '#f2fafa'], ['#e05a4a', '#8a2e28', '#8fd0e8', '#3a7090', '#f0c060', '#fff0c0']],
	nightshot: [['#020a04', '#06210d', '#0f3d1a', '#1d6230', '#3a8a4c', '#6cb276', '#a8d8a6', '#e2f6dc'], ['#c8f0b8', '#3f8a45', '#9be08f', '#2d6a3a', '#d8ffc8', '#f0ffe8']],
};
type SceneId = 'plain' | 'well' | 'shaft' | 'room' | 'hall' | 'lamp' | 'stairs' | 'lake' | 'sleeve' | 'field' | 'mirror' | 'parlour' | 'moon' | 'cards' | 'cinema' | 'sheets' | 'train'
	| 'porch' | 'tv' | 'road' | 'yard' | 'table';
// where each kind of section may go: the song shuffles these into its own order (see cutSong)
const DREAM: SceneId[] = ['plain', 'well', 'shaft', 'room', 'hall', 'lamp', 'stairs', 'lake', 'field', 'mirror', 'parlour', 'moon', 'cards', 'cinema', 'sheets', 'train'];
const OPEN: SceneId[] = ['sleeve', 'field', 'plain', 'moon', 'lake', 'train', 'sheets'];
const CLOSE: SceneId[] = ['plain', 'lake', 'field', 'sleeve', 'moon', 'stairs'];
const BIG: SceneId[] = ['plain', 'shaft', 'lamp', 'stairs', 'cinema', 'sheets', 'moon', 'lake', 'mirror', 'parlour', 'cards', 'hall', 'field', 'room'];
const HOME_P: SceneId[] = ['porch', 'tv', 'road', 'yard', 'table'];
// the places where the face from the sleeve can turn up (and how: see the places)
const FACES: SceneId[] = ['plain', 'field', 'mirror', 'parlour', 'moon', 'cards', 'cinema', 'sheets', 'lake', 'lamp', 'train', 'room', 'stairs', 'shaft', 'tv', 'yard'];
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
void MONTHS;

/** The song's own version of the dream, chosen once from its number. */
function version(n: number, home: boolean) {
	const r = rng(n * 7919 + 101), pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
	const tone = home ? pick(['tape', 'tape', 'kodak', 'kodak', 'tvblue', 'nightshot', 'sepia'] as const)
		: pick(['paper', 'paper', 'paper', 'sepia', 'cyanotype', 'negative', 'sanguine', 'bruise', 'xerox', 'verdigris'] as const);
	const moods = { grey: [0, 1, 4, 5, 8, 11, 14, 16, 17, 20, 25, 26, 34, 35, 38, 39, 42, 44, 46, 53, 54, 59, 60, 61], pale: [2, 3, 6, 9, 12, 13, 15, 18, 24, 28, 31, 37, 40, 43, 49, 51, 56, 58, 62], red: [7, 10, 19, 23, 30, 32, 41, 48, 52, 55, 57], blue: [22, 45, 47, 50, 63] };
	const mood = pick(['grey', 'grey', 'pale', 'pale', 'red', 'blue', 'mixed'] as const);
	const pool = mood === 'mixed' ? [...moods.grey, ...moods.pale, ...moods.red] : mood === 'red' || mood === 'blue' ? [...moods[mood], ...moods.grey.slice(0, 4)] : moods[mood];
	const moths = Array.from({ length: 5 }, () => pool[Math.floor(r() * pool.length)]);
	const things = Array.from({ length: 6 }, () => Math.floor(r() * 64));
	// the song's route through the places: its own shuffles for the openings, verses, choruses and the close
	const dream = shuffle(DREAM, r), big = shuffle(BIG, r);
	const decks = home
		? { intro: shuffle(HOME_P, r), outro: shuffle(HOME_P, r), verse: shuffle([...HOME_P, ...dream.slice(0, 7)], r), bridge: shuffle([...HOME_P, ...dream.slice(7, 12)], r), chorus: shuffle([...HOME_P, ...big.slice(0, 7)], r) }
		: { intro: shuffle(OPEN, r), outro: shuffle(CLOSE, r), verse: dream, bridge: shuffle(DREAM, r), chorus: big };
	// the face from the sleeve: where it turns up in this song, and how it comes and goes with the music
	const faces = new Set(shuffle(FACES, r).slice(0, 9 + Math.floor(r() * 5)));
	return {
		tone, decks, mood, moths, things, faces,
		face: pick(['chorus', 'pulse', 'breath', 'grow', 'beat'] as const),
		route: { name: pick(['sky', 'descent', 'house', 'night', 'wander']) },
		chBars: pick([1, 2, 2]), vBars: pick([2, 3, 4]),
		sky: pick(['still', 'drift', 'drift', 'gale', 'ash', 'rain', 'night'] as const),
		eye: pick(['one', 'one', 'many', 'weep', 'sun', 'moon'] as const),
		ros: { petals: 5 + Math.floor(r() * 11), strands: 1 + Math.floor(r() * 3), rings: 2 + Math.floor(r() * 4), step: Math.floor(r() * 4) - 1, amp: 2 + r() * 5, rays: 24 + Math.floor(r() * 4) * 12, spin: (r() < 0.5 ? -1 : 1) * (0.5 + r()) },
		swarm: pick(['orbit', 'swarm', 'spiral'] as const),
		float: pick(['rise', 'rise', 'drift', 'fall', 'orbit'] as const),
		cut: home ? 'tape' as const : pick(['blink', 'blink', 'hard', 'ink'] as const),
		mat: home ? pick(['full', 'full', 'letter'] as const) : pick(['full', 'full', 'plate', 'plate', 'iris', 'letter'] as const),
		blinkEvery: pick([2, 4, 4, 8]),
		spin: (r() < 0.5 ? -1 : 1) * (0.2 + r() * 0.6),
		faller: r() < 0.5, figure: r() < 0.6,
		lean: (r() - 0.5) * 2,
	};
}
type Version = ReturnType<typeof version>;
type Shot = Cut<SceneId>;
interface Cam { x: number; y: number; s: number }

function create(x: Ctx) {
	const { img, anim, a, meta } = x;
	const home = /session/i.test(meta.g ?? '');
	const v: Version = version(x.variant, home);
	const [ramp, acc] = TONES[v.tone] ?? TONES.paper;
	const P = [...ramp, ...(acc ?? PAL.slice(8))];
	// the places this world has pictures for; a route's missing place falls back to the plain
	const have = (id: SceneId) => !!img[({ porch: 'h_porch', tv: 'h_tv', road: 'h_road', yard: 'h_yard', table: 'h_table' } as Record<string, string>)[id] ?? id];

	// --- the song cut into shots: its own order of places, choruses cut every bar or two ----------------------------
	const cls = (si: number) => { const k = a.s[si]?.[2] ?? 'verse'; return k === 'chorus' || k === 'peak' ? 'chorus' : k === 'bridge' ? 'bridge' : k === 'intro' ? 'intro' : k === 'outro' ? 'outro' : 'verse'; };
	const okD = (d: SceneId[]) => d.filter(have);
	const cuts = cutSong(a, { intro: okD(v.decks.intro), outro: okD(v.decks.outro), verse: okD(v.decks.verse), bridge: okD(v.decks.bridge), chorus: okD(v.decks.chorus) }, { chBars: v.chBars, vBars: v.vBars });

	// --- cached pictures ------------------------------------------------------------------------------------------
	const canvas = (w: number, h: number) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return [cv, cv.getContext('2d')!] as const; };
	// the shaft as a disc that fades at its edge, so copies of it nest inside one another for an endless fall
	const disc = (() => {
		const S = img.shaft; if (!S) return null;
		const [cv, q] = canvas(S.width, S.height); q.drawImage(S, 0, 0);
		const gr = q.createRadialGradient(S.width / 2, S.height / 2, 0, S.width / 2, S.height / 2, S.width / 2);
		gr.addColorStop(0, '#000'); gr.addColorStop(0.8, '#000'); gr.addColorStop(0.98, 'rgba(0,0,0,0)');
		q.globalCompositeOperation = 'destination-in'; q.fillStyle = gr; q.fillRect(0, 0, S.width, S.height); return cv;
	})();
	// the song's rosette: woven guilloche bands like the border of a banknote, and engraved rays
	const RS = 220;
	const rosette = (() => {
		const [cv, q] = canvas(RS, RS); q.translate(RS / 2, RS / 2); q.lineWidth = 1;
		for (let ring = 0; ring < v.ros.rings; ring++) {
			const R0 = 62 + ring * 12, A = v.ros.amp + ring, p = Math.max(3, v.ros.petals + ring * v.ros.step);
			for (let m = 0; m < v.ros.strands; m++) {
				q.strokeStyle = (ring + m) % 2 ? C.dk : C.mid; q.beginPath();
				for (let i = 0; i <= 900; i++) { const th = (i / 900) * TAU, rr = R0 + A * Math.sin(p * th + (m * TAU) / v.ros.strands); const px = Math.cos(th) * rr, py = Math.sin(th) * rr; if (i) q.lineTo(px, py); else q.moveTo(px, py); }
				q.stroke();
			}
		}
		return cv;
	})();
	const rays = (() => {
		const [cv, q] = canvas(RS * 2, RS * 2); q.translate(RS, RS);
		for (let i = 0; i < v.ros.rays; i++) {
			const th = (i / v.ros.rays) * TAU, long = i % 2 === 0, r0 = 58, r1 = long ? RS * 0.98 : RS * 0.7;
			q.strokeStyle = long ? C.dk : C.mid; q.lineWidth = long ? 1.4 : 1;
			q.beginPath(); q.moveTo(Math.cos(th) * r0, Math.sin(th) * r0); q.lineTo(Math.cos(th) * r1, Math.sin(th) * r1); q.stroke();
		}
		return cv;
	})();
	// tape noise for the home videos, drawn at a random offset instead of computed per pixel
	const noise = (() => {
		const [cv, q] = canvas(256, 64); const d = q.createImageData(256, 64);
		for (let i = 0; i < d.data.length; i += 4) { const k = Math.random() < 0.5 ? 0 : 255, line = Math.random() < 0.08; d.data[i] = d.data[i + 1] = d.data[i + 2] = line ? 255 : k; d.data[i + 3] = 255; }
		q.putImageData(d, 0, 0); return cv;
	})();
	// one eye from shut to wide: frames of its own blink, then open, then (apart) astonished
	const BL = anim.eye_blink ?? [], LK = anim.eye_look ?? [];
	const eyes = [BL[4], BL[2], BL[1], img.eye].filter(Boolean) as Img[];
	/** The rung of the ladder for how open (0..1) the eye is, for the places that show it still. */
	const eyeAt = (op: number) => eyes[clamp(Math.round(clamp(op) * (eyes.length - 1)), 0, eyes.length - 1)];
	const mothsS = anim.moths_s ?? [], mothsB = anim.moths ?? [], mothsL = anim.moths_b ?? [], things = anim.things ?? [];
	// the great moths (eye-spotted, a hand across) that come close: the song's colour of them
	const bigs = v.mood === 'red' ? [12, 13, 0] : v.mood === 'blue' ? [14, 15, 1] : v.mood === 'pale' ? [5, 6, 7, 9] : v.mood === 'grey' ? [1, 2, 3, 4] : [0, 8, 10, 11, 12];
	const bigAt = (i: number) => mothsL[bigs[i % bigs.length] % Math.max(1, mothsL.length)];
	const mSet = v.moths.map((i) => i % Math.max(1, mothsS.length));
	const tSet = v.things.map((i) => i % Math.max(1, things.length));

	// --- memory kept while the song plays -------------------------------------------------------------------------
	let open = 0.2, fall = 0, lastT = -1, swarmK = 0;

	// --- helpers ------------------------------------------------------------------------------------------------
	/** Point (px, py) of a picture at the middle of the view (or at fx, fy), never showing past its edges. */
	function place(W: number, H: number, iw: number, ih: number, px: number, py: number, s: number, fx = 0.5, fy = 0.5): Cam {
		s = Math.max(s, W / iw, H / ih);
		return { x: Math.round(clamp(px * s - W * fx, 0, iw * s - W)), y: Math.round(clamp(py * s - H * fy, 0, ih * s - H)), s };
	}
	const draw = (c: CanvasRenderingContext2D, im: Img | undefined, cam: Cam) => { if (im) c.drawImage(im, -cam.x, -cam.y, im.width * cam.s, im.height * cam.s); };
	const X = (cam: Cam, px: number) => px * cam.s - cam.x, Y = (cam: Cam, py: number) => py * cam.s - cam.y;
	/** How awake the world is: shut in the intro, half in verses, wide in choruses; the run-up opens it. */
	function target(f: WG['f']) {
		const c0 = cls(f.secI);
		let o = c0 === 'chorus' ? 1 : c0 === 'intro' ? 0.12 : c0 === 'outro' ? 0.3 * (1 - smooth(0, 1, f.secT / Math.max(4, f.secLen))) : c0 === 'bridge' ? 0.22 : 0.4;
		o = Math.max(o, f.runup * 0.85);
		return o;
	}
	/** The eye: shut, half, open and wide pictures, one dissolving into the next. Blinks on the song's bars. */
	function eye(g: WG, x0: number, y0: number, s: number, op: number, o: { red?: number; tremble?: number; blink?: boolean } = {}) {
		const { c, f } = g; if (!eyes.length) return;
		const tr = (o.tremble ?? 0) > 0 ? Math.round(Math.sin(f.t * 40) * o.tremble!) : 0, at = { ax: 0.5, ay: 0.5, s };
		const k = clamp(op), per = v.blinkEvery, since = (((f.bar % per) + per) % per) * f.spb * 4;
		// a blink on the first beat of every few bars (not in a chorus): its own eight frames
		if (o.blink !== false && !f.chorus && k > 0.5 && since < 0.4 && BL.length) { spr(c, BL[Math.min(BL.length - 1, Math.floor((since / 0.4) * BL.length))], x0 + tr, y0, at); return; }
		// now and then in a verse it looks aside for a bar
		const bar = Math.floor(f.bar), gl = hash(bar, 77);
		if (o.blink !== false && !f.chorus && k > 0.6 && gl < 0.3 && LK.length > 1) { spr(c, LK[gl < 0.15 ? 1 : 0], x0 + tr, y0, at); return; }
		const p = k * (eyes.length - 1), i = Math.floor(p), fr = p - i;
		spr(c, eyes[i], x0 + tr, y0, at);
		if (fr > 0.03 && eyes[i + 1]) spr(c, eyes[i + 1], x0 + tr, y0, { ...at, a: fr });
		// astonished, wide, the moment a chorus lands (and all through the last one)
		const wide = f.chorus ? Math.max(f.drop, f.finale ? 0.85 : 0) * k : 0;
		if (wide > 0.03 && img.eye_wide) spr(c, img.eye_wide, x0 + tr, y0, { ...at, a: wide });
		// the last chorus: red ink in the iris
		if (o.red) glow(c, x0 + tr, y0 + 2 * s, 18 * s, C.red, o.red * (0.5 + 0.4 * f.kick));
	}
	/** The rosette and rays behind the eye; the run-up inks them in, the chorus turns them on the beat. */
	function halo(g: WG, x0: number, y0: number, s: number, k: number) {
		const { c, f } = g; if (k <= 0.01) return;
		const step = Math.floor(f.beat) + smooth(0, 0.35, f.beat % 1);
		c.save(); c.translate(Math.round(x0), Math.round(y0));
		c.save(); c.rotate(step * 0.06 * v.ros.spin + f.t * 0.02); c.globalAlpha = clamp(k * (v.eye === 'sun' ? 1 : 0.8)); c.scale(s * (1 + f.barKick * 0.03), s * (1 + f.barKick * 0.03)); c.drawImage(rays, -RS, -RS); c.restore();
		c.save(); c.rotate(-step * 0.04 * v.ros.spin); c.globalAlpha = clamp(k); c.scale(s, s); c.drawImage(rosette, -RS / 2, -RS / 2); c.restore();
		c.restore();
	}
	/** The watcher in a sky: one eye (or a moon with an eye, or many eyes), its rosette, its tears. */
	function watcher(g: WG, x0: number, y0: number, s: number, skyBottom: number) {
		const { c, f, W } = g, fin = f.finale ? 1 : 0;
		const haloK = Math.max(f.chorus ? 1 : 0, smooth(0.1, 1, f.runup)) * (v.eye === 'sun' ? 1 : 0.85);
		if (v.eye === 'moon') {
			const r = 62 * s * (1 + open * 0.15);
			glow(c, x0, y0, r * 2.4, C.white, 0.25 + open * 0.2);
			c.fillStyle = C.pale; c.beginPath(); c.arc(Math.round(x0), Math.round(y0), r + 2, 0, TAU); c.fill();
			c.fillStyle = C.white; c.beginPath(); c.arc(Math.round(x0), Math.round(y0), r, 0, TAU); c.fill();
		}
		halo(g, x0, y0, s * (v.eye === 'moon' ? 1.1 : 1), haloK);
		eye(g, x0, y0, s * (v.eye === 'moon' ? 0.48 : 1), open, { red: fin * smooth(0, 4, f.dropAge), tremble: f.runup > 0.4 ? 1 : 0 });
		if (v.eye === 'many' && (f.chorus || f.runup > 0)) {
			// more eyes open across the sky, one on each beat of the chorus
			const n = f.chorus ? Math.min(9, 2 + Math.floor(f.chorusBeats / 2)) : Math.floor(f.runup * 3);
			for (let i = 0; i < n; i++) {
				const ex = (hash(i, 11) * 0.9 + 0.05) * W, ey = skyBottom * (0.15 + hash(i, 12) * 0.6);
				if (Math.abs(ex - x0) < 70 * s && Math.abs(ey - y0) < 40 * s) continue;
				eye(g, ex, ey, s * (0.28 + hash(i, 13) * 0.18), clamp(open * 0.9 - hash(i, 14) * 0.2), { blink: false, red: fin * 0.6 });
			}
		}
		if (v.eye === 'weep' && f.chorus) {
			// ink tears from the lower lid down to the ground
			c.fillStyle = C.ink;
			particles(10, 31, f.t, 2.2, (i, age, r1) => { const tx = x0 + (r1 - 0.5) * 50 * s, ty = y0 + 22 * s + age * age * (skyBottom - y0); c.fillRect(Math.round(tx), Math.round(ty), 1, 3); });
		}
	}
	/** Moths around a light: orbiting it, swarming it, or spiralling in; a chorus landing blows them outward. */
	function moths(g: WG, cx: number, cy: number, n: number, rx: number, ry: number, o: { big?: number; seed?: number; drop?: number } = {}) {
		const { c, f } = g, sd = o.seed ?? 1; if (!mothsS.length) return;
		for (let i = 0; i < n; i++) {
			const h1 = hash(i, sd), h2 = hash(i, sd + 1), h3 = hash(i, sd + 2), dir = h2 < 0.5 ? -1 : 1;
			let ang = h1 * TAU + f.t * (0.7 + h2 * 1.6) * dir, rad = 0.5 + 0.5 * h3;
			if (v.swarm === 'spiral') { const cyc = (f.t * (0.12 + h2 * 0.1) + h1) % 1; rad = 1 - cyc * 0.9; ang += cyc * 6 * dir; }
			if (v.swarm === 'swarm') { ang += Math.sin(f.t * 2.3 + i) * 0.8; rad *= 0.8 + 0.4 * Math.sin(f.t * 1.7 + i * 1.3); }
			rad *= 1 + (o.drop ?? f.drop) * 2.2 + Math.sin(f.t * 3.1 + i) * 0.08;
			const px = cx + Math.cos(ang) * rx * rad, py = cy + Math.sin(ang) * ry * rad + Math.sin(f.t * 5 + i * 2) * 2;
			const flap = Math.abs(Math.cos(f.t * (13 + h3 * 7) + i));
			const big = i < (o.big ?? 0), fr = big ? bigAt(i) ?? mothsB[v.moths[i % v.moths.length]] : i % 4 === 3 && mothsB.length ? mothsB[v.moths[i % v.moths.length]] : mothsS[mSet[i % mSet.length]];
			const sc = big && mothsL.length ? 0.55 : i % 4 === 3 ? 0.6 : 1;
			spr(c, fr, px, py, { ax: 0.5, ay: 0.5, sx: (0.3 + 0.7 * flap) * sc * (Math.cos(ang) * dir > 0 ? 1 : -1), sy: sc, rot: Math.sin(ang) * 0.4 * dir, snap: true });
		}
	}
	/** Things that float: rising off the ground, drifting by, falling past, or circling the watcher. */
	function floaters(g: WG, n: number, x0: number, x1: number, yTop: number, yBot: number, s: number, seed = 3) {
		const { c, f } = g; if (!things.length || n <= 0) return;
		const mode = v.float, life = mode === 'drift' ? 14 : 9;
		particles(n, seed, f.t, life, (i, age, r1, r2, r3) => {
			const im = things[tSet[i % tSet.length]]; let px: number, py: number;
			if (mode === 'rise') { px = lerp(x0, x1, r1) + Math.sin(age * 5 + i) * 6; py = lerp(yBot, yTop - 40, smooth(0, 1, age)); }
			else if (mode === 'fall') { px = lerp(x0, x1, r1) + Math.sin(age * 4 + i) * 8; py = lerp(yTop - 40, yBot + 40, age); }
			else if (mode === 'orbit') { const th = r1 * TAU + age * TAU * 0.5; px = (x0 + x1) / 2 + Math.cos(th) * (x1 - x0) * 0.45; py = (yTop + yBot) / 2 + Math.sin(th) * (yBot - yTop) * 0.35; }
			else { px = lerp(x0 - 40, x1 + 40, (age + r1 * 0.2) % 1); py = lerp(yTop, yBot, r2) + Math.sin(age * 6 + i) * 5; }
			const a = Math.min(1, age * 6, (1 - age) * 6), bob = Math.sin(f.beat * Math.PI + i) * (f.chorus ? 1.5 : 0.5);
			spr(c, im, px, py + bob, { ax: 0.5, ay: 0.5, s: s * (0.45 + r3 * 0.35), rot: Math.sin(f.t * 0.6 + i * 2) * 0.6 + (mode === 'fall' ? age * 3 : 0), a });
		});
	}
	/** Engraved clouds drifting in a sky band (the wind decides how fast). */
	function clouds(g: WG, top: number, bottom: number, n: number, part = 0) {
		const { c, f, W } = g, CL = anim.clouds; if (!CL?.length || v.sky === 'still') return;
		const sp = v.sky === 'gale' ? 14 : 3;
		for (let i = 0; i < n; i++) {
			const im = CL[i % CL.length], w = im.width + W;
			let px = ((hash(i, 41) * w + f.t * sp * (0.6 + hash(i, 42))) % w) - im.width / 2;
			// the chorus parts the clouds
			px += (px < W / 2 ? -1 : 1) * part * 60;
			spr(c, im, px, lerp(top, bottom, hash(i, 43)), { ax: 0.5, ay: 0.5, s: 0.6 + hash(i, 44) * 0.5, a: 0.9 });
		}
	}
	function weather(g: WG, bottom: number) {
		const { c, W, f } = g;
		if (v.sky === 'ash') particles(Math.round(50 + 50 * open), 51, f.t, 7, (i, age, r1, r2) => { c.fillStyle = r2 < 0.5 ? C.dk : C.mid; c.fillRect(Math.round(r1 * W + Math.sin(age * 4 + i) * 6), Math.round(age * (bottom + 10) - 5), 1, 1); });
		else if (v.sky === 'rain') { c.fillStyle = C.dk; c.globalAlpha = 0.7; particles(f.chorus ? 120 : 60, 53, f.t, 0.7, (i, age, r1) => { const x0 = r1 * (W + 40) - 20 + age * 20, y0 = age / 0.7 * (bottom + 20) - 10; for (let k = 0; k < 4; k++) c.fillRect(Math.round(x0 - k), Math.round(y0 - k * 2), 1, 2); }); c.globalAlpha = 1; }
		else if (v.sky === 'gale') { c.fillStyle = C.mid; particles(30, 55, f.t, 1.2, (i, age, r1) => { const len = 8 + r1 * 14; c.fillRect(Math.round(age * (W + len * 2) - len), Math.round(r1 * bottom * 0.95), Math.round(len), 1); }); }
	}
	function night(g: WG, top: number, bottom: number, k: number) {
		const { c, W } = g; if (k <= 0) return;
		c.fillStyle = C.ink; c.globalAlpha = clamp(k); c.fillRect(0, top, W, bottom - top); c.globalAlpha = 1;
		if (k > 0.3) particles(40, 57, g.time * 0.15, 10, (i, age, r1, r2) => { if (Math.sin(age * TAU) > 0.1) { c.fillStyle = r1 < 0.15 ? C.lampL : C.pale; c.fillRect(Math.round(r1 * W), Math.round(top + r2 * (bottom - top) * 0.85), 1, 1); } });
	}
	const nightK = (f: WG['f']) => Math.min(0.75, (v.sky === 'night' ? 0.55 : 0) + (f.alt ? 0.2 : 0) + (cls(f.secI) === 'outro' ? smooth(0, 1, f.secT / Math.max(4, f.secLen)) * 0.3 : 0));
	/** A tiny figure standing (or walking) far off. People live here; nobody performs. */
	function figure(g: WG, x0: number, y0: number, s: number, walk = 0) {
		const F = walk ? anim.figure_walks : anim.figures; if (!F?.length) return;
		spr(g.c, F[(walk ? Math.floor(g.f.beat) : x.variant) % F.length], x0, y0, { s, snap: true });
	}

	// --- the places -------------------------------------------------------------------------------------------
	function plain(g: WG, sh: Shot, k: number) {
		const { c, W, H, f } = g, P0 = img.plain;
		const py = H > W ? 236 : 262, px = 256 + Math.sin(f.t * 0.025 + sh.n * 2) * 120 + (f.chorus ? (hash(Math.floor(f.bar / 2), sh.n) - 0.5) * 80 : 0);
		const cam = place(W, H, 512, 512, px, py, 1);
		draw(c, P0, cam);
		const hz = Y(cam, 336);
		night(g, 0, hz, nightK(f));
		clouds(g, hz * 0.08, hz * 0.62, 6, f.chorus ? smooth(0, 3, f.dropAge) : f.runup * 0.5);
		// the face in the clouds, as big as the sky
		if (hasFace('plain')) faceAt(c, W / 2 - v.lean * W * 0.2, hz * 0.4, Math.max(W * 1.1, 300), faceK(f, sh) * 0.6, { soft: true, col: C.mid });
		const es = clamp(Math.min(W * 0.62, H * 0.66) / 224, 0.4, 0.9) * (0.85 + open * 0.2);
		const ey = hz * (H > W ? 0.42 : 0.44) + Math.sin(f.t * 0.3) * 2;
		watcher(g, W / 2 + v.lean * W * 0.12, ey, es, hz);
		floaters(g, f.chorus ? 7 : f.runup > 0 ? 4 : 2, 0, W, 0, hz + 40, 1);
		moths(g, W / 2 + v.lean * W * 0.12, ey, f.chorus ? 16 : Math.round(f.runup * 8), 80 * es + 20, 40 * es + 14, { seed: 3 });
		draw(c, img.plain_fg, cam);
		// the house's window lights up at night and in the choruses
		const lit = clamp(nightK(f) * 1.5 + (f.chorus ? 0.5 + f.kick * 0.4 : 0));
		if (lit > 0.05) glow(c, X(cam, 384), Y(cam, 331), 8 + lit * 6, C.lamp, lit * 0.8);
		if (v.figure) figure(g, X(cam, 180), Y(cam, 352), 0.3);
		weather(g, H);
	}
	function well(g: WG, sh: Shot, k: number) {
		const { c, W, H, f } = g;
		// a slow walk up to the well; in the run-up the camera tips down into its mouth
		const into = smooth(0, 1, f.runup), s = lerp(1, 1.3, k) * (1 + into * into * 2.2);
		const px = lerp(300, 335, clamp(k + into)), py = lerp(H > W ? 262 : 268, 358, Math.max(into, k * 0.3));
		const cam = place(W, H, 512, 512, px, py, s);
		draw(c, img.well, cam);
		const hz = Y(cam, 305);
		night(g, 0, hz, nightK(f));
		clouds(g, hz * 0.1, hz * 0.8, 5, f.runup * 0.4);
		const es = clamp(Math.min(W * 0.55, H * 0.8) / 224, 0.35, 0.8);
		if (hz > 40) watcher(g, W * 0.38, hz * 0.45, es, hz);
		floaters(g, f.chorus ? 6 : 2, 0, W, 0, hz, 1);
		draw(c, img.well_fg, cam);
		// moths come up out of the well
		const mx = X(cam, 335), my = Y(cam, 352);
		moths(g, mx, my - 30 - (f.t * 7) % 40, f.chorus ? 14 : 4 + Math.round(f.runup * 8), 50 * s, 30, { seed: 5 });
		if (into > 0) { c.fillStyle = C.ink; c.globalAlpha = smooth(0.82, 1, f.runup) * 0.4; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
		weather(g, H);
	}
	function shaft(g: WG, sh: Shot) {
		const { c, W, H, f } = g, S = img.shaft; if (!S || !disc) return;
		const RATIO = 1.9;
		const cx = W / 2 + Math.sin(f.t * 0.4) * 4, cy = H / 2 + Math.cos(f.t * 0.33) * 4;
		const z = ((fall % 1) + 1) % 1, base = Math.max(W, H) / 400;
		const ang = fall * v.spin * 1.4 + (f.chorus ? Math.sin(f.bar * Math.PI) * 0.05 : 0);
		c.save(); c.translate(cx, cy); c.rotate(ang);
		for (let i = 0; i < 6; i++) {
			const s = base * Math.pow(RATIO, z - i + 1);
			if (s * 512 < 6) break;
			c.drawImage(i === 0 ? S : disc, -256 * s, -256 * s, 512 * s, 512 * s);
		}
		// the walls fly past in a chorus: a dark band of speed at the edges
		c.restore();
		if (hasFace('shaft')) { const fk = faceK(f, sh); glow(c, cx, cy, 40 * base, C.white, 0.4 * fk); faceAt(c, cx, cy, 70 * base * (1 + z * 0.9), fk, {}); }
		const speed = f.chorus ? 1 : f.runup;
		if (speed > 0.05) { const gr = c.createRadialGradient(cx, cy, Math.min(W, H) * 0.2, cx, cy, Math.max(W, H) * 0.7); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, C.ink); c.globalAlpha = 0.45 * speed; c.fillStyle = gr; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
		// the eye at the bottom of the shaft, opening as we fall to it, in the last chorus (and the bridge of a descent)
		if (f.finale || (f.alt && v.route.name === 'descent')) { const k2 = f.finale ? smooth(0, 6, f.dropAge) : 0.5; eye(g, cx, cy, 0.18 + k2 * 0.25, open * k2, { blink: false, red: f.finale ? 0.8 : 0 }); }
		// things falling more slowly than us come up out of the dark and pass us
		const n = f.chorus ? 8 : 3;
		particles(n, 61, f.t, f.chorus ? 1.6 : 3.5, (i, age, r1, r2) => {
			const im = things[tSet[i % tSet.length]]; if (!im) return;
			const d = 1 / (1.02 - age), th = r1 * TAU + age * v.spin, rr = 14 * d * (0.6 + r2);
			spr(c, im, cx + Math.cos(th) * rr, cy + Math.sin(th) * rr, { ax: 0.5, ay: 0.5, s: clamp(0.08 * d, 0, 2.2), rot: age * 4 + i, a: Math.min(1, age * 5) });
		});
		// moths rising past
		particles(f.chorus ? 22 : 6, 63, f.t, 2.2, (i, age, r1, r2) => {
			const d = 1 / (1.05 - age * 0.95), th = r1 * TAU - age * v.spin * 2, rr = 10 * d;
			const fr = mothsS[mSet[i % mSet.length]], flap = Math.abs(Math.cos(f.t * 15 + i));
			spr(c, d > 6 && mothsB.length ? mothsB[v.moths[i % v.moths.length]] : fr, cx + Math.cos(th) * rr, cy + Math.sin(th) * rr, { ax: 0.5, ay: 0.5, sx: (0.3 + 0.7 * flap) * clamp(d / 4, 0.4, 1.6), sy: clamp(d / 4, 0.4, 1.6), rot: th + Math.PI / 2 });
		});
		// someone falls with us, turning over
		if (v.faller && anim.fallers?.length) { const F = anim.fallers; spr(c, F[x.variant % F.length], cx + Math.sin(f.t * 0.7) * 20, cy + Math.cos(f.t * 0.5) * 14, { ax: 0.5, ay: 0.5, s: 0.5 + 0.1 * Math.sin(f.t), rot: f.t * 0.8 * v.spin + f.barKick * 0.2 }); }
	}
	// the room's picture frame, its inner corners (top-left, top-right, bottom-left)
	const FRAME = [[232, 142], [291, 131], [245, 227]] as const;
	function room(g: WG, sh: Shot, k: number) {
		const { c, W, H, f } = g;
		let px: number, py: number, s = 1;
		if (f.chorus) {
			// a new framing on every other bar: the frame, the chair, the window, the whole room
			const which = Math.floor(f.bar / 2 + sh.n) % 4;
			[px, py, s] = [[265, 185, 2], [275, 360, 1.5], [90, 240, 1.4], [256, 256, 1]][which];
		} else {
			// the verses look slowly round the room: the window, the frame, the chair, the door
			const path = [[90, 230], [262, 185], [275, 330], [430, 280]], u = clamp(k) * (path.length - 1) * 0.999, i = Math.floor(u), e = smooth(0, 1, u - i);
			px = lerp(path[i][0], path[i + 1][0], e); py = lerp(path[i][1], path[i + 1][1], e); s = 1.05;
		}
		const tilt = f.chorus ? Math.sin(f.bar * Math.PI * 0.5) * 0.025 : 0;
		c.save(); c.translate(W / 2, H / 2); c.rotate(tilt); c.translate(-W / 2, -H / 2);
		const cam = place(W, H, 512, 512, px, py, s * (1 + f.barKick * 0.01));
		draw(c, img.room, cam);
		// the frame holds the eye
		const [tl, tr, bl] = FRAME, E = hasFace('room') ? img.face_96 : eyeAt(open);
		if (E) {
			c.save(); c.translate(-cam.x, -cam.y); c.scale(cam.s, cam.s);
			c.beginPath(); c.moveTo(tl[0], tl[1]); c.lineTo(tr[0], tr[1]); c.lineTo(tr[0] + bl[0] - tl[0], tr[1] + bl[1] - tl[1]); c.lineTo(bl[0], bl[1]); c.closePath(); c.clip();
			c.fillStyle = C.paper; c.fill();
			c.transform(tr[0] - tl[0], tr[1] - tl[1], bl[0] - tl[0], bl[1] - tl[1], tl[0], tl[1]);
			const sw = E.width * 0.42, sx0 = (E.width - sw) / 2;
			if (hasFace('room')) { c.globalAlpha = clamp(0.25 + faceK(f, sh)); c.drawImage(E, E.width * 0.25, 0, E.width * 0.5, E.height, -0.1, 0.1, 1.2, 0.8); }
			else { c.globalAlpha = clamp(0.35 + open); c.drawImage(E, sx0, 0, sw, E.height, -0.08, 0.06, 1.16, 0.88); }
			c.restore();
			if (f.finale) glow(c, X(cam, 266), Y(cam, 180), 10 * cam.s, C.red, 0.4 + 0.3 * f.kick);
		}
		// window light across the floor, brighter in a chorus
		const L = 0.25 + open * 0.35 + (f.chorus ? f.kick * 0.15 : 0);
		beam(c, X(cam, 95), Y(cam, 140), -0.9, 360 * cam.s, 220 * cam.s, C.white, L * 0.35);
		glow(c, X(cam, 85), Y(cam, 200), 70 * cam.s, C.white, L * 0.4);
		// darkness spills from the door with the kick in the bridge
		if (f.alt) { c.fillStyle = C.ink; c.globalAlpha = 0.25 + f.kick * 0.1; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
		moths(g, X(cam, 90), Y(cam, 200), f.chorus ? 18 : 5 + Math.round(f.runup * 8), 40 * cam.s, 70 * cam.s, { seed: 7, big: f.chorus ? 2 : 0 });
		floaters(g, f.chorus ? 6 : f.runup > 0.3 ? 3 : 1, X(cam, 150), X(cam, 420), Y(cam, 80), Y(cam, 420), cam.s * 0.9, 9);
		c.restore();
	}
	function hall(g: WG, sh: Shot, k: number) {
		const { c, W, H, f } = g;
		// down the corridor: a slow walk in the verses, a rush at the door on every bar of a chorus, cut back
		const VP = [258, 262];
		const s = f.chorus ? 1 + 0.32 * Math.pow(((f.bar % 1) + 1) % 1, 1.6) : 1 + k * 0.15 + f.runup * 0.25;
		const cam = place(W, H, 512, 512, VP[0], VP[1], s);
		draw(c, img.hall, cam);
		const dx = X(cam, VP[0]), dy = Y(cam, VP[1]);
		glow(c, dx, dy, (30 + open * 30 + f.kick * 16) * cam.s, C.white, 0.2 + open * 0.25);
		if (f.alt) { c.fillStyle = C.ink; c.globalAlpha = 0.3; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
		// moths stream to the light
		particles(f.chorus ? 26 : 8, 71, f.t, 3, (i, age, r1, r2) => {
			const th = r1 * TAU, d = 1 - age, rr = (30 + r2 * 220) * d * cam.s;
			const fr = mothsS[mSet[i % mSet.length]], flap = Math.abs(Math.cos(f.t * 14 + i));
			spr(c, fr, dx + Math.cos(th) * rr * 1.3, dy + Math.sin(th) * rr * 0.7, { ax: 0.5, ay: 0.5, sx: (0.3 + 0.7 * flap) * (0.4 + d), sy: 0.4 + d });
		});
		// things come out of the open door at us
		particles(f.chorus ? 6 : 2, 73, f.t, 2.8, (i, age, r1) => {
			const im = things[tSet[(i + 2) % tSet.length]]; if (!im) return;
			const d = 1 / (1.05 - age), th = r1 * TAU;
			spr(c, im, dx + Math.cos(th) * 8 * d, dy + Math.sin(th) * 5 * d, { ax: 0.5, ay: 0.5, s: clamp(0.07 * d, 0, 2), rot: age * 3 + i, a: Math.min(1, age * 4) });
		});
	}
	function lamp(g: WG, sh: Shot, k: number) {
		const { c, W, H, f } = g, B = [255, 250];
		const s = f.chorus ? [1, 1.3, 1.15, 1.5][Math.floor(f.bar + sh.n) % 4] : lerp(1, 1.2, k);
		const cam = place(W, H, 512, 512, B[0], B[1] + 20, s);
		draw(c, img.lamp, cam);
		const bx = X(cam, B[0]), by = Y(cam, B[1]);
		if (f.alt) { c.fillStyle = C.ink; c.globalAlpha = 0.35; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
		const flare = 0.2 + open * 0.25 + (f.chorus ? f.kick * 0.2 : 0) + f.drop * 0.4;
		glow(c, bx, by, (36 + flare * 30) * cam.s, f.finale ? C.lampL : C.pale, flare * 0.35);
		glow(c, bx, by, 9 * cam.s, C.white, 0.7);
		// dust in the light
		particles(30, 81, f.t, 6, (i, age, r1, r2) => { const px = bx + (r1 - 0.5) * 160 * cam.s, py = by + (r2 - 0.4) * 140 * cam.s + age * 20; c.fillStyle = C.pale; if (Math.sin(age * TAU) > 0) c.fillRect(Math.round(px), Math.round(py), 1, 1); });
		const n = f.chorus ? (f.finale ? 40 : 30) : 6 + Math.round(f.runup * 18);
		// in some songs the moths come together into the face around the bulb
		if (hasFace('lamp')) mothFace(g, bx, by + 6, Math.min(W * 0.8, 260), faceK(f, sh));
		moths(g, bx, by, hasFace('lamp') ? Math.round(n * 0.4) : n, 46 + 30 * cam.s, 30 + 22 * cam.s, { seed: 9, big: f.chorus ? 3 : 1 });
		floaters(g, f.chorus ? 4 : 0, 0, W, 0, H, cam.s * 0.8, 11);
	}
	function stairs(g: WG, sh: Shot, k: number) {
		const { c, W, H, f } = g;
		// a slow tilt up the staircase in the verses; the chorus stands at the top, under the eye
		const py = f.chorus ? 128 : lerp(400, 170, smooth(0, 1, k));
		const s = f.chorus ? 1.05 + f.barKick * 0.01 : 1.1;
		const cam = place(W, H, 512, 512, 262, py, s);
		draw(c, img.stairs, cam);
		night(g, 0, Y(cam, 340), nightK(f) * 0.7);
		const ex = X(cam, 250), ey = Y(cam, 82);
		if (hasFace('stairs')) faceAt(c, ex, ey + 30 * cam.s, 330 * cam.s, faceK(f, sh) * 0.5, { soft: true, col: C.mid });
		const es = clamp(Math.min(W * 0.5, H * 0.7) / 224, 0.35, 0.75) * (0.85 + open * 0.2);
		if (ey > -60) watcher(g, ex, ey, es, Y(cam, 340));
		// light down the stairs in a chorus
		if (f.chorus || f.runup > 0) beam(c, ex, ey + 20, 0.08, 400 * cam.s, 90 * cam.s, C.white, (f.chorus ? 0.25 + f.kick * 0.1 : f.runup * 0.2));
		// someone climbing, a step on each beat
		if (v.figure) { const st = ((Math.floor(f.beat) * 0.012 + sh.n * 0.3) % 1), fx = lerp(205, 283, st), fy = lerp(462, 195, st); figure(g, X(cam, fx), Y(cam, fy), 0.22 * cam.s * lerp(1, 0.5, st), 1); }
		floaters(g, f.chorus ? 6 : 2, 0, W, 0, H, 0.9, 13);
		moths(g, ex, ey, f.chorus ? 12 : 3, 70, 40, { seed: 13 });
		weather(g, H);
	}
	function lake(g: WG, sh: Shot, k: number) {
		const { c, W, H, f } = g, L = img.lake;
		if (!L) return plain(g, sh, k);
		const cam = place(W, H, 512, 512, 256 + Math.sin(f.t * 0.03 + sh.n) * 50, H > W ? 230 : 205, 1);
		draw(c, L, cam);
		// the water shimmers: bands of it slide, more in a chorus
		const hz = Y(cam, LAKE_HZ), amp = 0.6 + open * 1.4 + (f.chorus ? f.kick : 0);
		for (let y = Math.max(0, Math.round(hz)); y < H; y += 3) {
			const sy = (y + cam.y) / cam.s, off = Math.round(Math.sin(f.t * 1.7 + sy * 0.21) * amp * (0.5 + (y - hz) / H));
			if (off) c.drawImage(L, 0, sy, 512, 3 / cam.s, -cam.x + off, y, 512 * cam.s, 3);
		}
		const es = clamp(Math.min(W * 0.5, H * 0.62) / 224, 0.32, 0.6) * (0.85 + open * 0.2);
		const ex = X(cam, 256), ey = Y(cam, 155);
		watcher(g, ex, ey, es, hz);
		// its reflection on the water, broken by the ripples: in some songs not the eye but the face
		const E = eyeAt(open);
		if (hasFace('lake')) faceInWater(c, ex, hz + 6, Math.min(W * 0.9, 340 * cam.s), 0.35 + 0.5 * faceK(f, sh), f.t);
		else if (E) {
			const ry = hz + (hz - ey) * 0.7;
			for (let i = 0; i < 12; i++) {
				const sy = (i * E.height) / 12, off = Math.round(Math.sin(f.t * 2 + i * 0.9) * (2 + i * 0.4));
				c.globalAlpha = 0.3; c.drawImage(E, 0, E.height - sy - E.height / 12, E.width, E.height / 12, ex - (E.width * es) / 2 + off, ry - (E.height * es) / 2 + sy * es * 0.7, E.width * es, (E.height / 12) * es * 0.7);
			}
			c.globalAlpha = 1;
		}
		moths(g, ex, ey, f.chorus ? 14 : 3, 60 * es + 20, 30 * es + 10, { seed: 15 });
		floaters(g, f.chorus ? 5 : 1, 0, W, 0, hz, 0.8, 15);
	}
	const LAKE_HZ = 252;
	function sleeve(g: WG, sh: Shot, k: number) {
		// the sleeve: a strip of a face in a ruled box on white paper; it opens to fill the picture in a chorus
		const { c, W, H, f } = g, S = img.sleeve;
		c.fillStyle = C.white; c.fillRect(0, 0, W, H);
		if (!S) return;
		const openK = f.chorus ? smooth(0, 1.5, f.dropAge) : f.runup * 0.3;
		const bw = lerp(W * 0.86, W * 1.4, openK) * (1 + k * 0.05), bh = bw * S.height / S.width;
		const bx = Math.round(W / 2 - bw / 2 + Math.sin(f.t * 0.1) * 4 * openK), by = Math.round(H * 0.46 - bh / 2);
		c.drawImage(S, bx, by, Math.round(bw), Math.round(bh));
		c.strokeStyle = C.ink; c.lineWidth = 1; c.strokeRect(bx + 0.5, by + 0.5, Math.round(bw) - 1, Math.round(bh) - 1);
		halo(g, W / 2, by + bh / 2, Math.min(W, H) / 220, (f.chorus ? 0.5 : 0) * (1 - openK * 0.5));
		moths(g, W / 2, by + bh / 2, f.chorus ? 14 : 2, bw * 0.4, bh * 0.6, { seed: 17 });
	}
	// --- the face from the sleeve ---------------------------------------------------------------------------------
	// it turns up in this song's own set of places (v.faces), and comes and goes with the music in the song's own way
	const hasFace = (id: SceneId) => v.faces.has(id) && !!img.face_96;
	function faceK(f: WG['f'], sh: Shot) {
		const inBar = ((f.bar % 1) + 1) % 1, since = f.t - sh.t0, k = clamp(since / Math.max(1, sh.t1 - sh.t0));
		let o: number;
		switch (v.face) {
			// it surfaces when a chorus lands; in verses only a glimpse on the last bar of four
			case 'chorus': o = f.chorus ? smooth(0, f.spb * 3, since) * (0.85 + 0.15 * f.kick) : Math.max(f.runup * 0.8, Math.floor(f.bar) % 4 === 3 ? 0.8 * (1 - inBar) : 0.3); break;
			// it shows on every downbeat and sinks back through the bar
			case 'pulse': o = (f.chorus ? 0.5 : 0.25) + 0.5 * Math.exp(-inBar * 3.2); break;
			// slowly in and out over four bars
			case 'breath': o = 0.6 - 0.4 * Math.cos(((f.bar / 4) % 1) * TAU); break;
			// it develops over the shot like a photograph
			case 'grow': o = smooth(0.05, 0.6, k) * (f.chorus ? 1 : 0.85); break;
			// on the beats: there, gone, there
			default: o = f.chorus ? (Math.floor(f.beat) % 2 ? 0.95 : 0.35) : Math.floor(f.beat) % 4 === 0 ? 0.8 : 0.15;
		}
		return clamp(o);
	}
	const faceIm = (w: number) => (w > 120 ? img.face_192 : w > 56 ? img.face_96 : img.face_40) ?? img.face_96;
	/** The face, w pixels wide, centred at (x, y): crisp ink, or soft (its darkness as opacity) for skies, moons and water. */
	function faceAt(c: CanvasRenderingContext2D, x: number, y: number, w: number, a: number, o: { col?: string; soft?: boolean; flip?: boolean; flipY?: boolean; rot?: number } = {}) {
		const im0 = o.soft ? img.face_soft : faceIm(w); if (!im0 || a <= 0.01) return;
		const im = o.col ? flat(im0, o.col) : im0, s = w / im0.width;
		c.save(); c.globalAlpha = clamp(a); c.translate(Math.round(x), Math.round(y)); if (o.rot) c.rotate(o.rot);
		c.scale(o.flip ? -s : s, o.flipY ? -s : s); c.drawImage(im, -im0.width / 2, -im0.height / 2); c.restore();
	}
	/** The face as a reflection on water: flipped, squashed and broken into sliding bands. */
	function faceInWater(c: CanvasRenderingContext2D, x: number, y: number, w: number, a: number, t: number) {
		const im0 = img.face_soft; if (!im0 || a <= 0.01) return;
		const im = flat(im0, C.soot), s = w / im0.width, n = 14, bh = im0.height / n;
		c.save(); c.globalAlpha = clamp(a);
		for (let i = 0; i < n; i++) {
			const off = Math.round(Math.sin(t * 2.1 + i * 0.8) * (1 + i * 0.35));
			c.drawImage(im, 0, im0.height - (i + 1) * bh, im0.width, bh, Math.round(x - (im0.width * s) / 2 + off), Math.round(y + i * bh * s * 0.6), im0.width * s, bh * s * 0.6 + 1);
		}
		c.restore();
	}
	// moths that come together into the face: the ink of the small face, sampled
	const facePts: [number, number][] = (() => {
		const F = img.face_40; if (!F) return [];
		const [cv, q] = canvas(F.width, F.height); q.drawImage(F, 0, 0); const d = q.getImageData(0, 0, F.width, F.height).data, out: [number, number][] = [];
		for (let y = 0; y < F.height; y += 1) for (let x = (y % 2); x < F.width; x += 2) if (d[(y * F.width + x) * 4 + 3] > 127) out.push([x / F.width - 0.5, y / F.height - 0.5]);
		void cv; return out;
	})();
	function mothFace(g: WG, cx: number, cy: number, w: number, form: number) {
		const { c, f } = g, h = w * 0.52;
		c.fillStyle = C.ink;
		for (let i = 0; i < facePts.length; i++) {
			const [u, vv] = facePts[i], h1 = hash(i, 91), h2 = hash(i, 92);
			const ang = h1 * TAU + f.t * (0.8 + h2) * (h2 < 0.5 ? -1 : 1), rr = w * (0.35 + h2 * 0.4);
			const ox = cx + Math.cos(ang) * rr, oy = cy + Math.sin(ang) * rr * 0.6;
			const k = smooth(0, 1, clamp(form * 1.3 - h1 * 0.3));
			const px = lerp(ox, cx + u * w, k) + Math.sin(f.t * 9 + i) * (1 - k * 0.8), py = lerp(oy, cy + vv * h, k) + Math.cos(f.t * 7 + i) * (1 - k * 0.8);
			const up = Math.sin(f.t * 24 + i * 1.7) > 0;
			c.fillRect(Math.round(px), Math.round(py), 1, 1);
			c.fillRect(Math.round(px) - 1, Math.round(py) - (up ? 1 : 0), 1, 1); c.fillRect(Math.round(px) + 1, Math.round(py) - (up ? 1 : 0), 1, 1);
		}
	}
	// the papered wall of the parlour with faces in its pattern, made once
	const wallFaces = (() => {
		const M = img.parlour_wall, F = img.face_40; if (!M || !F) return null;
		const [cv, q] = canvas(512, 512);
		for (let row = 0, y = 14; y < 320; y += 30, row++) for (let x = (row % 2) * 24 - 4; x < 520; x += 48) q.drawImage(F, x, y);
		q.globalCompositeOperation = 'destination-in'; q.drawImage(M, 0, 0); return cv;
	})();
	/** A framing from a list: verses drift through the shot, a chorus jumps to the next framing on every bar. */
	function framing<T>(f: WG['f'], sh: Shot, list: T[]) { const bars = Math.floor((f.t - sh.t0) / Math.max(0.5, f.spb * 4)); return list[(f.chorus ? bars + sh.n : sh.n) % list.length]; }

	// --- the new places ---------------------------------------------------------------------------------------------
	function field(g: WG, sh: Shot, k: number) {
		const { c, W, H, f } = g, fk = hasFace('field') ? faceK(f, sh) : 0;
		// wide on the field; a chorus jumps in on the lit window across it and back
		const [px, py, s] = f.chorus ? framing(f, sh, [[300, 250, 1], [333, 288, 2.6], [256, 300, 1.15], [333, 290, 1.8]]) : [lerp(180, 340, k), H > W ? 250 : 270, 1 + k * 0.08];
		const cam = place(W, H, 512, 512, px, py, s);
		draw(c, img.field, cam);
		const hz = Y(cam, 286);
		night(g, 0, hz, Math.min(0.6, nightK(f)));
		clouds(g, hz * 0.1, hz * 0.7, 5, f.chorus ? 0.5 : 0);
		// the face in the clouds: grey as cloud shadow, huge and drifting
		if (fk > 0.02) faceAt(c, W * 0.5 + Math.sin(f.t * 0.05) * 30, hz * 0.42, Math.max(W * 0.9, 260), fk * 0.55, { soft: true, col: C.mid });
		draw(c, img.field_fg, cam);
		// the window across the field: lit, and the face looking out of it
		const wx = X(cam, 333), wy = Y(cam, 292), ws = cam.s;
		const lit = clamp(0.4 + nightK(f) + (f.chorus ? 0.3 + f.kick * 0.3 : 0));
		glow(c, wx, wy, (6 + lit * 10) * ws, C.lamp, lit * 0.7);
		if (fk > 0.02 && ws > 1.5) { c.fillStyle = C.lampL; c.fillRect(Math.round(wx - 4 * ws), Math.round(wy - 3 * ws), Math.round(8 * ws), Math.round(6 * ws)); faceAt(c, wx, wy, 8 * ws, fk, {}); }
		floaters(g, f.chorus ? 5 : 1, 0, W, 0, hz, 0.8, 31);
		weather(g, H);
	}
	const MIR = { cx: 343, cy: 188, rx: 86, ry: 116 };
	function mirror(g: WG, sh: Shot, k: number) {
		const { c, W, H, f } = g, fk = hasFace('mirror') ? faceK(f, sh) : 0;
		const [px, py, s] = f.chorus ? framing(f, sh, [[343, 200, 1.6], [300, 300, 1], [343, 188, 2.1], [400, 380, 1.4]]) : [lerp(250, 343, smooth(0, 1, k)), lerp(330, 220, k), 1.1 + k * 0.3];
		const cam = place(W, H, 512, 512, px, py, s);
		draw(c, img.mirror, cam);
		// the glass: window light drifts across it; the face rises in it like a reflection that isn't yours
		c.save(); c.beginPath(); c.ellipse(X(cam, MIR.cx), Y(cam, MIR.cy), MIR.rx * cam.s, MIR.ry * cam.s, 0, 0, TAU); c.clip();
		beam(c, X(cam, MIR.cx - 120), Y(cam, MIR.cy - 140), -0.5 + Math.sin(f.t * 0.2) * 0.1, 300 * cam.s, 120 * cam.s, C.white, 0.15 + open * 0.1);
		if (fk > 0.02) faceAt(c, X(cam, MIR.cx), Y(cam, MIR.cy - 8) + Math.sin(f.t * 0.7) * 2, MIR.rx * 2.1 * cam.s * (1 + (f.chorus ? f.barKick * 0.03 : 0)), fk, {});
		else if (eyes.length) eye(g, X(cam, MIR.cx), Y(cam, MIR.cy), 0.6 * cam.s, open * 0.8, {});
		c.restore();
		// the candlestick on the dresser
		const fl = 0.25 + open * 0.3 + (f.chorus ? f.kick * 0.3 : 0);
		glow(c, X(cam, 456), Y(cam, 372), (16 + fl * 20) * cam.s, C.lamp, fl * 0.6);
		moths(g, X(cam, 456), Y(cam, 360), f.chorus ? 10 : 3, 30 * cam.s, 24 * cam.s, { seed: 33 });
	}
	function parlour(g: WG, sh: Shot, k: number) {
		const { c, W, H, f } = g, fk = hasFace('parlour') ? faceK(f, sh) : 0;
		const [px, py, s] = f.chorus ? framing(f, sh, [[256, 230, 1], [255, 160, 1.9], [440, 300, 1.5], [150, 180, 1.6]]) : [lerp(140, 380, k), H > W ? 260 : 230, 1.05];
		const cam = place(W, H, 512, 512, px, py, s);
		draw(c, img.parlour, cam);
		// the damask turns into faces: on the beat in a chorus, slowly in a verse
		if (wallFaces && fk > 0.02) { c.save(); c.globalAlpha = fk * (f.chorus ? 0.75 : 0.5); c.drawImage(wallFaces, -cam.x, -cam.y, 512 * cam.s, 512 * cam.s); c.restore(); }
		// the blank picture on the wall holds the face
		c.save(); c.beginPath(); c.rect(X(cam, 223), Y(cam, 115), 66 * cam.s, 93 * cam.s); c.clip();
		c.fillStyle = C.pale; c.globalAlpha = 0.6; c.fillRect(X(cam, 223), Y(cam, 115), 66 * cam.s, 93 * cam.s); c.globalAlpha = 1;
		if (hasFace('parlour')) faceAt(c, X(cam, 256), Y(cam, 160), 64 * cam.s, 0.5 + 0.5 * fk, {}); else eye(g, X(cam, 256), Y(cam, 160), 0.28 * cam.s, open, {});
		c.restore();
		// the standard lamp brightens on the kick
		const L = 0.3 + open * 0.3 + (f.chorus ? f.kick * 0.35 : 0);
		glow(c, X(cam, 440), Y(cam, 200), (40 + L * 40) * cam.s, C.lampL, L * 0.5);
		moths(g, X(cam, 440), Y(cam, 195), f.chorus ? 12 : 3, 34 * cam.s, 26 * cam.s, { seed: 35 });
	}
	const MOON = [310, 219, 84] as const;
	function moonShot(g: WG, sh: Shot, k: number) {
		const { c, W, H, f } = g, fk = hasFace('moon') ? faceK(f, sh) : 0;
		const [px, py, s] = f.chorus ? framing(f, sh, [[300, 240, 1], [310, 222, 1.7], [200, 380, 1.3], [310, 260, 1.25]]) : [lerp(220, 320, k), lerp(330, 240, smooth(0, 1, k)), 1.05];
		const cam = place(W, H, 512, 512, px, py, s);
		draw(c, img.moon, cam);
		const [mx, my, mr] = [X(cam, MOON[0]), Y(cam, MOON[1]), MOON[2] * cam.s];
		glow(c, mx, my, mr * 2.2, C.white, 0.18 + (f.chorus ? f.kick * 0.15 : 0) + f.drop * 0.3);
		// the face on the moon, in its grey seas
		c.save(); c.beginPath(); c.arc(mx, my, mr - 1, 0, TAU); c.clip();
		if (fk > 0.02) faceAt(c, mx, my + mr * 0.05, mr * 2.3, fk * 0.85, { soft: true, col: C.mid });
		c.restore();
		// clouds cross it, and the chimneys smoke
		const CL = anim.clouds;
		if (CL?.length) for (let i = 0; i < 3; i++) { const im = CL[(i + sh.n) % CL.length], wv = W + im.width; spr(c, flat(im, C.soot), ((hash(i, 61) * wv + f.t * (4 + i * 2)) % wv) - im.width / 2, Y(cam, 60 + i * 40), { ax: 0.5, ay: 0.5, a: 0.75, s: 0.8 }); }
		c.fillStyle = C.mid;
		particles(24, 65, f.t, 5, (i, age, r1) => { const [sx, sy] = [[63, 140], [130, 230], [450, 175], [490, 200]][i % 4]; c.globalAlpha = (1 - age) * 0.6; c.fillRect(Math.round(X(cam, sx) + age * 14 + Math.sin(age * 6 + i) * 3), Math.round(Y(cam, sy) - age * 50), 2, 2); });
		c.globalAlpha = 1;
		// windows wake on the beat in a chorus
		if (f.chorus) particles(6, 67, Math.floor(f.beat), 1, (i, age, r1, r2) => glow(c, X(cam, 60 + r1 * 400), Y(cam, 300 + r2 * 180), 6 * cam.s, C.lamp, 0.5 * f.kick));
	}
	const CARDS: [number, number, number, number][] = [[247, 117, 284, 174], [286, 117, 326, 174], [131, 199, 172, 256], [183, 215, 224, 272], [235, 229, 276, 286], [287, 242, 328, 299], [339, 254, 380, 311]];
	function cards(g: WG, sh: Shot, k: number) {
		const { c, W, H, f } = g, fk = hasFace('cards') ? faceK(f, sh) : 0;
		const [px, py, s] = f.chorus ? framing(f, sh, [[256, 230, 1], [256, 250, 1.3], [190, 240, 1.5], [320, 270, 1.4]]) : [256 + Math.sin(f.t * 0.1) * 20, lerp(220, 290, k), lerp(1, 1.15, k)];
		c.save(); c.translate(W / 2, H / 2); c.rotate(f.t * 0.01 + sh.n * 0.3); c.translate(-W / 2, -H / 2);
		const cam = place(W, H, 512, 512, px, py, s * 1.06);
		draw(c, img.cards, cam);
		// the lamp overhead brightens on the kick
		glow(c, X(cam, 256), Y(cam, 210), 200 * cam.s, C.white, 0.08 + (f.chorus ? f.kick * 0.12 : 0) + f.drop * 0.3);
		// the cards turn over one by one (on the beat in a chorus, on the bar otherwise) and show the face
		const step = f.chorus ? Math.floor(f.beat) : Math.floor(f.bar);
		CARDS.forEach(([x0, y0, x1, y1], i) => {
			const turn = (step + i * 3 + sh.n) % (f.chorus ? 4 : 7), fl = f.chorus ? ((f.beat % 1) + 1) % 1 : ((f.bar % 1) + 1) % 1;
			const shown = hasFace('cards') ? (turn === 0 || fk > 0.7 && i % 2 === 0) : false; if (!shown) return;
			const flip = turn === 0 ? Math.abs(Math.cos(Math.min(1, fl * 4) * Math.PI)) : 1, cx = X(cam, (x0 + x1) / 2), cy = Y(cam, (y0 + y1) / 2);
			c.save(); c.translate(cx, cy); c.scale(fl < 0.25 && turn === 0 ? flip : 1, 1);
			c.fillStyle = C.white; c.fillRect(-(x1 - x0) / 2 * cam.s, -(y1 - y0) / 2 * cam.s, (x1 - x0) * cam.s, (y1 - y0) * cam.s);
			c.strokeStyle = C.red; c.lineWidth = 1; c.strokeRect(-(x1 - x0) / 2 * cam.s + 2.5, -(y1 - y0) / 2 * cam.s + 2.5, (x1 - x0) * cam.s - 5, (y1 - y0) * cam.s - 5);
			faceAt(c, 0, -5 * cam.s, (x1 - x0 - 6) * cam.s, 1, {}); faceAt(c, 0, 9 * cam.s, (x1 - x0 - 6) * cam.s, 1, { flipY: true, flip: true });
			c.restore();
		});
		// smoke from the ashtray
		c.fillStyle = C.lt; particles(16, 69, f.t, 4, (i, age, r1) => { c.globalAlpha = (1 - age) * 0.5; c.fillRect(Math.round(X(cam, 366) + Math.sin(age * 5 + r1 * 6) * 8 * age), Math.round(Y(cam, 350) - age * 70), 1, 2); });
		c.globalAlpha = 1;
		c.restore();
	}
	const SCREEN_C = [284, 171, 441, 259] as const;
	function cinema(g: WG, sh: Shot, k: number) {
		const { c, W, H, f } = g, fk = hasFace('cinema') ? faceK(f, sh) : 0;
		const [px, py, s] = f.chorus ? framing(f, sh, [[300, 300, 1], [362, 215, 1.9], [256, 420, 1.15], [362, 230, 1.4]]) : [lerp(240, 340, k), lerp(330, 250, k), 1 + k * 0.25];
		const cam = place(W, H, 512, 512, px, py, s);
		draw(c, img.cinema, cam);
		const [x0, y0, x1, y1] = SCREEN_C, sx = X(cam, x0), sy = Y(cam, y0), sw = (x1 - x0) * cam.s, sh2 = (y1 - y0) * cam.s;
		const flick = 0.9 + 0.1 * Math.sin(f.t * 47) * Math.sin(f.t * 13);
		// the picture: the face, or the eye, flickering; between them the white of an empty reel
		c.save(); c.beginPath(); c.rect(sx, sy, sw, sh2); c.clip();
		c.fillStyle = C.white; c.fillRect(sx, sy, sw, sh2);
		if (fk > 0.02) faceAt(c, sx + sw / 2, sy + sh2 / 2, sw * (f.chorus ? 1.15 + f.barKick * 0.05 : 1), fk * flick, {});
		else eye(g, sx + sw / 2, sy + sh2 / 2, (sh2 * 0.8) / 112, open, {});
		c.fillStyle = C.lt; particles(10, 71, f.t * 8, 1, (i, age, r1, r2) => { c.globalAlpha = 0.6; c.fillRect(Math.round(sx + r1 * sw), Math.round(sy + r2 * sh2), 1, Math.round(1 + r2 * 4)); });
		c.globalAlpha = 1; c.restore();
		// the projector beam over the seats, swelling on the kick
		beam(c, X(cam, 200), Y(cam, -30), -1.05, 380 * cam.s, 120 * cam.s, C.white, (0.12 + (f.chorus ? f.kick * 0.15 : 0.03)) * flick);
		c.fillStyle = C.pale; particles(30, 73, f.t, 6, (i, age, r1, r2) => { const u = r1, px2 = lerp(X(cam, 200), sx + sw / 2, u) + (r2 - 0.5) * 40 * u * cam.s, py2 = lerp(Y(cam, -30), sy + sh2 / 2, u) + Math.sin(age * 6 + i) * 3; if (Math.sin(age * TAU) > 0) c.fillRect(Math.round(px2), Math.round(py2), 1, 1); });
	}
	function sheets(g: WG, sh: Shot, k: number) {
		const { c, W, H, f } = g, fk = hasFace('sheets') ? faceK(f, sh) : 0, S = img.sheets; if (!S) return;
		const [px, py, s] = f.chorus ? framing(f, sh, [[256, 260, 1], [290, 330, 1.7], [400, 160, 1.4], [200, 300, 1.25]]) : [lerp(200, 320, k), lerp(240, 300, k), 1.08];
		const cam = place(W, H, 512, 512, px, py, s);
		draw(c, S, cam);
		// the wind in the sheets: the band of washing slides and billows, harder in a chorus
		const wind = (f.chorus ? 3 : 1.2) + f.kick * (f.chorus ? 2 : 0);
		for (let yy = 205; yy < 410; yy += 3) {
			const off = Math.round(Math.sin(f.t * 2.3 + yy * 0.08) * wind * ((yy - 205) / 205) * cam.s);
			if (off) c.drawImage(S, 60, yy, 300, 3, X(cam, 60) + off, Y(cam, yy), 300 * cam.s, 3 * cam.s);
		}
		// the face printed on the big sheet, rippling with it
		if (fk > 0.02) {
			const F = img.face_96; if (F) {
				const cx = X(cam, 290), cy = Y(cam, 342), w = 150 * cam.s, sc = w / F.width, n = 16, cw = F.width / n;
				c.save(); c.globalAlpha = fk * 0.9;
				for (let i = 0; i < n; i++) c.drawImage(F, i * cw, 0, cw, F.height, cx - w / 2 + i * cw * sc, cy - (F.height * sc) / 2 + Math.sin(f.t * 2.3 + i * 0.5) * wind * 1.5 * cam.s, cw * sc + 1, F.height * sc);
				c.restore();
			}
		}
		clouds(g, Y(cam, 0), Y(cam, 160), 4, 0);
		floaters(g, f.chorus ? 5 : 1, 0, W, 0, H * 0.6, 0.8, 37);
		weather(g, H);
	}
	function train(g: WG, sh: Shot, k: number) {
		const { c, W, H, f } = g, fk = hasFace('train') ? faceK(f, sh) : 0;
		const [px, py, s] = f.chorus ? framing(f, sh, [[256, 300, 1], [256, 250, 1.6], [70, 260, 1.6], [440, 260, 1.6]]) : [256, lerp(330, 270, k), 1 + k * 0.2];
		// the carriage rocks on the rails, a jolt on every bar
		const rock = Math.sin(f.beat * Math.PI) * 0.6 + (f.inBar === 0 ? Math.exp(-(((f.beat % 1) + 1) % 1) * 8) * 1.5 : 0);
		const cam = place(W, H, 512, 512, px, py + rock, s);
		draw(c, img.train, cam);
		// telegraph poles whip past the windows: shadows sweep the carriage, on the beat in a chorus
		const sp = f.chorus ? 2 : 0.7, ph = ((f.t * sp) % 1 + 1) % 1;
		c.fillStyle = C.ink; c.globalAlpha = 0.18;
		const bx = lerp(-W * 0.3, W * 1.3, ph); c.beginPath(); c.moveTo(bx, 0); c.lineTo(bx + 30, 0); c.lineTo(bx - 40, H); c.lineTo(bx - 70, H); c.fill();
		c.globalAlpha = 1;
		// the ceiling lamp flickers with the kick
		glow(c, X(cam, 256), Y(cam, 210), (24 + (f.chorus ? f.kick * 30 : 6)) * cam.s, C.white, 0.4);
		// the face, reflected in the windows on both sides
		if (fk > 0.02) {
			c.save(); c.beginPath(); c.rect(X(cam, 0), Y(cam, 150), 90 * cam.s, 180 * cam.s); c.rect(X(cam, 422), Y(cam, 150), 90 * cam.s, 180 * cam.s); c.clip();
			faceAt(c, X(cam, 40), Y(cam, 230), 170 * cam.s, fk * 0.55, { soft: true, col: C.soot, flip: true });
			faceAt(c, X(cam, 472), Y(cam, 230), 170 * cam.s, fk * 0.55, { soft: true, col: C.soot });
			c.restore();
		}
	}
	// --- home video (the demo sessions) --------------------------------------------------------------------------
	// the tapes' rooms are kept small (352) and blown up, like a camcorder's soft picture; anchors in their pixels
	const HOME: Record<string, { im: string; at: [number, number] }> = {
		porch: { im: 'h_porch', at: [212, 118] }, tv: { im: 'h_tv', at: [277, 177] }, road: { im: 'h_road', at: [163, 172] },
		yard: { im: 'h_yard', at: [59, 160] }, table: { im: 'h_table', at: [182, 84] },
	};
	// the windscreen (top-left, top-right, bottom-right, bottom-left) and the television's glass
	const SCREEN = [[8, 30], [341, 30], [306, 255], [41, 255]] as const, TV = [256, 152, 44, 50] as const;
	function homeShot(g: WG, sh: Shot, k: number) {
		const { c, W, H, f } = g, D = HOME[sh.id], im = img[D.im];
		if (!im) return;
		const [lx, ly] = D.at;
		// the camcorder: a slow push in over the shot, zooming in the run-up, a new framing on the bar in a chorus
		const base = H > W ? 1.18 : 1.0;
		const s = base * (1 + k * 0.12 + f.runup * 0.35) * (f.chorus ? (sh.id === 'road' ? [1, 1.08, 1.04, 1.12] : [1, 1.25, 1.1, 1.4])[Math.floor(f.bar / 2 + sh.n) % 4] : 1);
		let aimX = lerp(im.width / 2, lx, f.chorus ? 0.8 : 0.45) + Math.sin(f.t * 0.17 + sh.n) * 14, aimY = lerp(im.height / 2, ly, f.chorus ? 0.7 : 0.35);
		// in the car the camera stays on the dashboard, looking up the road
		if (sh.id === 'road') { aimX = lx + Math.sin(f.t * 0.17) * 6; aimY = H > W ? 176 : 196; }
		const cam = place(W, H, im.width, im.height, aimX, aimY, s);
		draw(c, im, cam);
		const bx = X(cam, lx), by = Y(cam, ly), fl = 0.25 + open * 0.35 + (f.chorus ? f.kick * 0.3 : 0) + f.drop * 0.4;
		if (sh.id === 'porch' || sh.id === 'table') {
			// a bare bulb and its moths
			glow(c, bx, by, (26 + fl * 30) * cam.s, C.lampL, fl * 0.55);
			glow(c, bx, by, 6 * cam.s, C.white, 0.8);
			moths(g, bx, by + (sh.id === 'table' ? 10 * cam.s : 0), f.chorus ? (f.finale ? 34 : 24) : 4 + Math.round(f.runup * 12), 36 + 18 * cam.s, 26 + 14 * cam.s, { seed: 19, big: f.chorus ? 2 : 1 });
			if (sh.id === 'table') {
				beam(c, bx, by + 4 * cam.s, 0, 140 * cam.s, 120 * cam.s, C.lampL, 0.12 + fl * 0.1);
				// the cup lifts off the table in a chorus
				floaters(g, f.chorus ? 4 : 0, X(cam, 120), X(cam, 300), Y(cam, 60), Y(cam, 200), cam.s * 0.5, 21);
			}
		} else if (sh.id === 'tv') {
			// the television shows the eye, and lights the room with it
			const [tx, ty, tw, th] = TV, E = eyeAt(open);
			c.save(); c.beginPath(); c.rect(X(cam, tx), Y(cam, ty), tw * cam.s, th * cam.s); c.clip();
			c.fillStyle = C.white; c.fillRect(X(cam, tx), Y(cam, ty), tw * cam.s, th * cam.s);
			if (hasFace('tv') && faceK(f, sh) > 0.3) faceAt(c, X(cam, tx + tw / 2), Y(cam, ty + th / 2), tw * cam.s * (f.chorus ? 1.5 : 1.1), 1, {});
			else if (E) { const es = (th * cam.s * 0.9) / E.height * (f.chorus ? 1.6 + f.barKick * 0.1 : 1.1); spr(c, E, X(cam, tx + tw / 2), Y(cam, ty + th / 2), { ax: 0.5, ay: 0.5, s: es }); }
			c.fillStyle = C.ink; c.globalAlpha = 0.35; for (let yy = Math.round(Y(cam, ty)); yy < Y(cam, ty + th); yy += 2) c.fillRect(X(cam, tx), yy, tw * cam.s, 1); c.globalAlpha = 1;
			c.restore();
			const flick = 0.85 + 0.15 * Math.sin(f.t * 23) * Math.sin(f.t * 7);
			glow(c, X(cam, tx + tw / 2), Y(cam, ty + th / 2), (60 + fl * 60) * cam.s, C.blue, fl * 0.35 * flick);
			glow(c, X(cam, tx + tw / 2), Y(cam, ty + th / 2), 30 * cam.s, C.white, 0.3 * flick);
			moths(g, X(cam, tx + tw / 2), Y(cam, ty + th / 2), f.chorus ? 16 : 3, 34 * cam.s, 28 * cam.s, { seed: 23 });
		} else if (sh.id === 'road') {
			// driving: the dashes and the telegraph poles come at us, faster in a chorus; kept inside the windscreen
			c.save(); c.beginPath(); SCREEN.forEach(([px, py], i) => (i ? c.lineTo(X(cam, px), Y(cam, py)) : c.moveTo(X(cam, px), Y(cam, py)))); c.closePath(); c.clip();
			const sp = (f.chorus ? 1.4 : 0.5) + f.runup * 0.8;
			const dist = f.t * sp + f.beat * (f.chorus ? 0.15 : 0);
			for (let i = 0; i < 6; i++) {
				const z = ((i / 6 - dist * 0.5) % 1 + 1) % 1, d = 1 / (1.04 - z), yy = ly + d * 5, half = d * 1.2;
				if (yy > 260) continue;
				c.fillStyle = C.paper; c.fillRect(Math.round(X(cam, lx - half * 0.15)), Math.round(Y(cam, yy)), Math.max(1, Math.round(half * 0.3 * cam.s)), Math.max(1, Math.round(d * 1.6 * cam.s)));
			}
			for (let i = 0; i < 4; i++) {
				const z = ((i / 4 - dist * 0.22) % 1 + 1) % 1, d = 1 / (1.03 - z), px = lx - d * 9, top = ly - d * 9, bot = ly + d * 3;
				c.fillStyle = C.soot; c.fillRect(Math.round(X(cam, px)), Math.round(Y(cam, top)), Math.max(1, Math.round(d * 0.5 * cam.s)), Math.round((bot - top) * cam.s));
				c.fillRect(Math.round(X(cam, px - d * 2)), Math.round(Y(cam, top + d)), Math.round(d * 4 * cam.s), Math.max(1, Math.round(d * 0.3 * cam.s)));
			}
			// the low sun flares on the horizon in a chorus
			glow(c, X(cam, lx + 40), Y(cam, ly - 6), (40 + fl * 40) * cam.s, C.lamp, fl * 0.35);
			c.restore();
			if (f.chorus || f.runup > 0) { const es = clamp(W / 600, 0.25, 0.4); c.save(); c.beginPath(); SCREEN.forEach(([px, py], i) => (i ? c.lineTo(X(cam, px), Y(cam, py)) : c.moveTo(X(cam, px), Y(cam, py)))); c.closePath(); c.clip(); c.globalAlpha = clamp(f.chorus ? 0.8 : f.runup); eye(g, X(cam, lx), Y(cam, 128), es * cam.s, open, { blink: false }); c.globalAlpha = 1; c.restore(); }
		} else {
			// the yard at dusk: the lit window, and fireflies in the long grass that rise in a chorus
			glow(c, bx, by, (34 + fl * 30) * cam.s, C.lampL, fl * 0.5);
			if (hasFace('yard')) faceAt(c, bx, by, 26 * cam.s, faceK(f, sh), {});
			moths(g, bx, by, f.chorus ? 14 : 4, 20 * cam.s, 30 * cam.s, { seed: 25 });
			const n = f.chorus ? 50 : 18;
			particles(n, 27, f.t, 5, (i, age, r1, r2) => {
				const on = Math.sin(age * TAU * 2 + i) > 0.2; if (!on) return;
				const px = r1 * W, py = H * (0.65 + r2 * 0.33) - (f.chorus ? age * H * 0.5 : age * 12);
				glow(c, px, py, 3, C.lamp, 0.8); c.fillStyle = C.lampL; c.fillRect(Math.round(px), Math.round(py), 1, 1);
			});
		}
	}

	// --- around the picture -----------------------------------------------------------------------------------
	/** The mat: a paper border with a ruled line (like the sleeve), a round iris, or letterbox bars; a chorus opens it. */
	function mat(g: WG) {
		const { c, W, H, f } = g; if (v.mat === 'full') return;
		const shut = 1 - (f.chorus ? smooth(0, 1.2, f.dropAge) : f.runup * 0.5);
		if (v.mat === 'plate') {
			const m = Math.round(Math.min(W, H) * 0.07 * shut); if (m < 1) return;
			c.fillStyle = C.white; c.fillRect(0, 0, W, m); c.fillRect(0, H - m, W, m); c.fillRect(0, 0, m, H); c.fillRect(W - m, 0, m, H);
			c.strokeStyle = C.ink; c.lineWidth = 1; c.strokeRect(m - 0.5, m - 0.5, W - 2 * m + 1, H - 2 * m + 1);
		} else if (v.mat === 'letter') {
			const m = Math.round((H > W ? H * 0.16 : H * 0.12) * shut); if (m < 1) return;
			c.fillStyle = C.ink; c.fillRect(0, 0, W, m); c.fillRect(0, H - m, W, m);
		} else {
			const r = lerp(Math.min(W, H) * 0.55, Math.hypot(W, H) * 0.6, 1 - shut);
			const gr = c.createRadialGradient(W / 2, H / 2, r * 0.82, W / 2, H / 2, r);
			gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, C.ink);
			c.fillStyle = gr; c.fillRect(0, 0, W, H);
		}
	}
	/** How a cut looks: the eye blinks (lids close over the old place and open on the new), a hard black frame,
	 *  the new place inking in from bare paper, or (on tape) a burst of noise. */
	function cut(g: WG, sinceCut: number, toCut: number) {
		const { c, W, H, post } = g;
		if (v.cut === 'blink') {
			const k = toCut < 0.16 ? 1 - toCut / 0.16 : sinceCut < 0.22 ? 1 - sinceCut / 0.22 : 0; if (k <= 0) return;
			const lid = (H / 2) * 0.72 * smooth(0, 1, k);
			c.fillStyle = C.ink;
			for (const dir of [1, -1]) {
				c.beginPath();
				const y0 = dir > 0 ? 0 : H, edge = dir > 0 ? lid : H - lid, bulge = dir * H * 0.12 * (1 - k * 0.7);
				c.moveTo(0, y0); c.lineTo(0, edge - bulge); c.quadraticCurveTo(W / 2, edge + bulge, W, edge - bulge); c.lineTo(W, y0); c.closePath(); c.fill();
			}
		} else if (v.cut === 'hard') { if (sinceCut < 0.05) post.fade = 0.5; }
		else if (v.cut === 'ink') { const k = 1 - sinceCut / 0.45; if (k > 0) { c.fillStyle = C.white; c.globalAlpha = k * k; c.fillRect(0, 0, W, H); c.globalAlpha = 1; } }
		else if (sinceCut < 0.18) { for (let i = 0; i < Math.ceil(H / 64); i++) c.drawImage(noise, -Math.floor(Math.random() * 200), i * 64 - Math.floor(Math.random() * 30), 512, 64); post.wobble = [3, 2, 9]; }
	}
	/** The camcorder's words and the tape's wear, for the demo sessions. */
	function tape(g: WG, sinceShot: number) {
		const { c, W, H, f } = g;
		// a band of tracking noise that wanders up the picture now and then
		const band = (f.t * 0.07 + 0.3) % 1.6, by = Math.round(H * (1.05 - band));
		if (band < 1.15) { c.globalAlpha = 0.35; c.drawImage(noise, -((f.t * 300) % 200), by, 512, 3); c.globalAlpha = 1; }
		c.globalAlpha = 0.25; c.drawImage(noise, -((f.t * 431) % 200), H - 4, 512, 4); c.globalAlpha = 1;
		const sh = (s: string, x0: number, y0: number, al = 0) => { text(c, s, x0 + 1, y0 + 1, C.ink, 1, al); text(c, s, x0, y0, C.white, 1, al); };
		const top = v.mat === 'letter' ? Math.round(H > W ? H * 0.16 : H * 0.12) * (f.chorus ? 0 : 1) + 6 : 7;
		if (sinceShot < 3 && Math.floor(g.time * 2) % 2 === 0) sh('PLAY \u25b6', 7, top);
		sh('SP', W - 7, top, 1);
		// the tape counter, never a calendar date (a date would read as when the demo was made)
		sh(`0:${String(Math.floor(f.t / 60)).padStart(2, '0')}:${String(Math.floor(f.t) % 60).padStart(2, '0')}`, W - 7, H - top - 7, 1);
	}

	return {
		pal: v.tone === 'paper' ? undefined : P,
		draw(g: WG) {
			const { c, W, H, f, post } = g;
			const dt = lastT < 0 || Math.abs(f.t - lastT) > 0.5 ? 0 : f.t - lastT; lastT = f.t;
			// the world wakes toward where the song is; the chorus landing snaps it open
			const tgt = target(f);
			open += (tgt - open) * Math.min(1, (f.drop > 0.9 ? 30 : tgt > open ? 2.5 : 0.8) * Math.max(dt, 0.016));
			swarmK += ((f.chorus ? 1 : 0) - swarmK) * Math.min(1, dt * 2);
			fall += dt * ((f.chorus ? 0.55 + f.kick * 0.25 : 0.12) + f.runup * 0.5 + f.drop * 0.8) * (60 / Math.max(60, f.bpm)) * 1.6;
			const sh = cutAt(cuts, f.t), i0 = cuts.indexOf(sh), nxt = cuts[i0 + 1];
			const t0 = sh.t0, t1 = sh.t1, k = clamp((f.t - t0) / Math.max(1, t1 - t0));
			const toCut = nxt ? nxt.t0 - f.t : 9, sinceCut = f.t - t0;
			post.shot = sh.id;
			c.fillStyle = C.paper; c.fillRect(0, 0, W, H);
			// the camcorder is held by hand
			if (home) { c.save(); c.translate(Math.round(Math.sin(f.t * 1.3) * 2 + Math.sin(f.t * 3.1) * 1), Math.round(Math.cos(f.t * 1.1) * 2)); }
			switch (sh.id) {
				case 'plain': plain(g, sh, k); break;
				case 'well': well(g, sh, k); break;
				case 'shaft': shaft(g, sh); break;
				case 'room': room(g, sh, k); break;
				case 'hall': hall(g, sh, k); break;
				case 'lamp': lamp(g, sh, k); break;
				case 'stairs': stairs(g, sh, k); break;
				case 'lake': lake(g, sh, k); break;
				case 'sleeve': sleeve(g, sh, k); break;
				case 'field': field(g, sh, k); break;
				case 'mirror': mirror(g, sh, k); break;
				case 'parlour': parlour(g, sh, k); break;
				case 'moon': moonShot(g, sh, k); break;
				case 'cards': cards(g, sh, k); break;
				case 'cinema': cinema(g, sh, k); break;
				case 'sheets': sheets(g, sh, k); break;
				case 'train': train(g, sh, k); break;
				default: homeShot(g, sh, k);
			}
			if (home) c.restore();
			mat(g);
			cut(g, sinceCut, toCut);
			if (home) tape(g, sinceCut);
			// the song opens on bare paper, the engraving inking in
			if (f.t < 3) { c.fillStyle = C.white; c.globalAlpha = 1 - smooth(0, 3, f.t); c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
			// the chorus lands: the paper flashes; in the last one, red
			if (f.drop > 0) post.flash = [f.finale ? P[8] : P[7], f.drop * f.drop * (f.finale ? 0.3 : 0.45)];
			post.zoom = 1 + f.runup * 0.06 + (f.chorus ? f.barKick * 0.012 : 0) + (home ? 0.03 : 0);
			post.fade = Math.max(post.fade, smooth(f.d - 3, f.d, f.t));
			post.dither = home ? 0.14 : 0.1;
			post.crt = home ? 0.8 : 0.5;
			if (home && f.hit > 0.95 && f.chorus) post.wobble = [1.2, 3, 6];
		},
	};
}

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
	id: 'lacuna', pal: PAL, short: 192,
	img: {
		plain: 'plain.png', plain_fg: 'plain_fg.png', shaft: 'shaft.png', room: 'room.png', hall: 'hall.png', lamp: 'lamp.png', stairs: 'stairs.png', well: 'well.png', well_fg: 'well_fg.png',
		lake: 'lake.png', sleeve: 'sleeve.png', eye: 'eye.png', eye_wide: 'eye_wide.png',
		field: 'field.png', field_fg: 'field_fg.png', mirror: 'mirror.png', parlour: 'parlour.png', parlour_wall: 'parlour_wall.png', moon: 'moon.png', cards: 'cards.png', cinema: 'cinema.png', sheets: 'sheets.png', train: 'train.png',
		face_192: 'face_192.png', face_96: 'face_96.png', face_40: 'face_40.png', face_soft: 'face_soft.png',
		h_porch: 'h_porch.png', h_tv: 'h_tv.png', h_road: 'h_road.png', h_yard: 'h_yard.png', h_table: 'h_table.png',
	},
	anim: { eye_blink: ['eye_blink.png', -224], eye_look: ['eye_look.png', -224], moths: ['moths.png', -32], moths_b: ['moths_b.png', -64], moths_s: ['moths_s.png', -16], things: ['things.png', -64], clouds: ['clouds.png', -160], figures: ['figures.png', -48], figure_walks: ['figure_walks.png', -48], fallers: ['fallers.png', -64] },
	create,
};
export default world;
