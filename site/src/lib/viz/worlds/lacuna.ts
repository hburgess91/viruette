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
import { clamp, glow, hash, lerp, smooth, spr, TAU, beam, particles, rng, type Img } from '../kit.ts';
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
type SceneId = 'plain' | 'well' | 'shaft' | 'room' | 'hall' | 'lamp' | 'stairs' | 'lake' | 'sleeve' | 'porch' | 'tv' | 'road' | 'yard' | 'table';
interface Route { name: string; intro: SceneId; verse: SceneId[]; chorus: SceneId[]; bridge: SceneId[]; outro: SceneId; finale?: SceneId }
// three sets of places (out under the sky, inside the house, down the shaft), mixed differently by each route
const ROUTES: Route[] = [
	{ name: 'sky', intro: 'plain', verse: ['plain', 'stairs'], chorus: ['plain', 'stairs', 'plain', 'lake'], bridge: ['room', 'lamp'], outro: 'plain', finale: 'plain' },
	{ name: 'descent', intro: 'well', verse: ['well', 'plain'], chorus: ['shaft', 'shaft', 'plain'], bridge: ['hall', 'room'], outro: 'well', finale: 'shaft' },
	{ name: 'house', intro: 'room', verse: ['room', 'hall'], chorus: ['lamp', 'room', 'lamp', 'hall'], bridge: ['shaft', 'lake'], outro: 'room', finale: 'lamp' },
	{ name: 'night', intro: 'lake', verse: ['lake', 'hall'], chorus: ['lamp', 'shaft', 'lake'], bridge: ['room'], outro: 'lake', finale: 'lake' },
	{ name: 'sleeve', intro: 'sleeve', verse: ['sleeve', 'room', 'plain'], chorus: ['plain', 'shaft', 'sleeve'], bridge: ['lamp', 'hall'], outro: 'sleeve', finale: 'plain' },
	{ name: 'wander', intro: 'plain', verse: ['stairs', 'hall', 'well'], chorus: ['plain', 'lamp', 'shaft'], bridge: ['lake', 'room'], outro: 'plain', finale: 'shaft' },
	{ name: 'climb', intro: 'stairs', verse: ['stairs', 'room'], chorus: ['stairs', 'plain', 'lamp'], bridge: ['well', 'hall'], outro: 'stairs', finale: 'stairs' },
];
// the demo sessions: home video of the same dream; the choruses still go down the shaft and out onto the plain
const HOME_ROUTES: Route[] = [
	{ name: 'porch', intro: 'porch', verse: ['porch', 'yard'], chorus: ['porch', 'plain', 'porch', 'lamp'], bridge: ['tv'], outro: 'porch', finale: 'porch' },
	{ name: 'tv', intro: 'tv', verse: ['tv', 'table'], chorus: ['tv', 'shaft', 'tv', 'plain'], bridge: ['yard'], outro: 'tv', finale: 'tv' },
	{ name: 'drive', intro: 'road', verse: ['road', 'yard'], chorus: ['road', 'plain', 'road', 'well'], bridge: ['table', 'tv'], outro: 'road', finale: 'road' },
	{ name: 'evening', intro: 'yard', verse: ['yard', 'table'], chorus: ['porch', 'lamp', 'yard'], bridge: ['tv', 'room'], outro: 'yard', finale: 'porch' },
	{ name: 'kitchen', intro: 'table', verse: ['table', 'tv', 'yard'], chorus: ['table', 'lamp', 'porch'], bridge: ['road'], outro: 'table', finale: 'lamp' },
];
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/** The song's own version of the dream, chosen once from its number. */
function version(n: number, home: boolean) {
	const r = rng(n * 7919 + 101), pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
	const tone = home ? pick(['tape', 'tape', 'kodak', 'kodak', 'tvblue', 'nightshot', 'sepia'] as const)
		: pick(['paper', 'paper', 'paper', 'sepia', 'cyanotype', 'negative', 'sanguine', 'bruise', 'xerox', 'verdigris'] as const);
	const route = home ? pick(HOME_ROUTES) : pick(ROUTES);
	const moods = { grey: [0, 1, 4, 5, 8, 11, 14, 16, 17, 20, 25, 26, 34, 35, 38, 39, 42, 44, 46, 53, 54, 59, 60, 61], pale: [2, 3, 6, 9, 12, 13, 15, 18, 24, 28, 31, 37, 40, 43, 49, 51, 56, 58, 62], red: [7, 10, 19, 23, 30, 32, 41, 48, 52, 55, 57], blue: [22, 45, 47, 50, 63] };
	const mood = pick(['grey', 'grey', 'pale', 'pale', 'red', 'blue', 'mixed'] as const);
	const pool = mood === 'mixed' ? [...moods.grey, ...moods.pale, ...moods.red] : mood === 'red' || mood === 'blue' ? [...moods[mood], ...moods.grey.slice(0, 4)] : moods[mood];
	const moths = Array.from({ length: 5 }, () => pool[Math.floor(r() * pool.length)]);
	const things = Array.from({ length: 6 }, () => Math.floor(r() * 64));
	return {
		tone, route, mood, moths, things,
		sky: pick(['still', 'drift', 'drift', 'gale', 'ash', 'rain', 'night'] as const),
		eye: pick(['one', 'one', 'many', 'weep', 'sun', 'moon'] as const),
		ros: { petals: 5 + Math.floor(r() * 11), strands: 1 + Math.floor(r() * 3), rings: 2 + Math.floor(r() * 4), step: Math.floor(r() * 4) - 1, amp: 2 + r() * 5, rays: 24 + Math.floor(r() * 4) * 12, spin: (r() < 0.5 ? -1 : 1) * (0.5 + r()) },
		swarm: pick(['orbit', 'swarm', 'spiral'] as const),
		float: pick(['rise', 'rise', 'drift', 'fall', 'orbit'] as const),
		cut: home ? 'tape' as const : pick(['blink', 'blink', 'hard', 'ink'] as const),
		mat: home ? pick(['full', 'full', 'letter'] as const) : pick(['full', 'full', 'plate', 'plate', 'iris', 'letter'] as const),
		cad: pick([2, 4, 4, 8]),
		blinkEvery: pick([2, 4, 4, 8]),
		spin: (r() < 0.5 ? -1 : 1) * (0.2 + r() * 0.6),
		faller: r() < 0.5, figure: r() < 0.6,
		date: { m: Math.floor(r() * 12), d: 1 + Math.floor(r() * 28), h: 1 + Math.floor(r() * 11), min: Math.floor(r() * 60), pm: r() < 0.7 },
		lean: (r() - 0.5) * 2,
	};
}
type Version = ReturnType<typeof version>;
interface Shot { id: SceneId; start: number; len: number; n: number }
interface Cam { x: number; y: number; s: number }

function create(x: Ctx) {
	const { img, anim, a, meta } = x;
	const home = /session/i.test(meta.g ?? '');
	const v: Version = version(x.variant, home);
	const [ramp, acc] = TONES[v.tone] ?? TONES.paper;
	const P = [...ramp, ...(acc ?? PAL.slice(8))];
	// the places this world has pictures for; a route's missing place falls back to the plain
	const have = (id: SceneId) => !!img[({ porch: 'h_porch', tv: 'h_tv', road: 'h_road', yard: 'h_yard', table: 'h_table' } as Record<string, string>)[id] ?? id];
	const or = (id: SceneId): SceneId => (have(id) ? id : home && have('porch') ? 'porch' : 'plain');

	// --- bars and the shot for each one --------------------------------------------------------------------
	const barT: number[] = [];
	for (let i = Math.max(0, a.bar); i < a.b.length; i += 4) barT.push(a.b[i]);
	if (!barT.length) barT.push(0);
	const secAt = (t: number) => { const i = a.s.findIndex(([s0, s1]) => t >= s0 && t < s1); return i < 0 ? (t <= 0 ? 0 : a.s.length - 1) : i; };
	const isCh = (k: string) => k === 'chorus' || k === 'peak';
	const chIdx = a.s.map((_, i) => i).filter((i) => isCh(a.s[i][2])), lastCh = chIdx.length > 1 ? chIdx[chIdx.length - 1] : -1;
	const cls = (si: number) => { const k = a.s[si]?.[2] ?? 'verse'; return isCh(k) ? 'chorus' : k === 'bridge' ? 'bridge' : k === 'intro' ? 'intro' : k === 'outro' ? 'outro' : 'verse'; };
	const ord = a.s.map((_, i) => a.s.slice(0, i).filter((_, j) => cls(j) === cls(i)).length);
	const R = v.route;
	const plan: Shot[] = [];
	{
		let prevSi = -1, j = 0;
		for (let k = 0; k < barT.length; k++) {
			const si = secAt(barT[k] + 0.08); j = si === prevSi ? j + 1 : 0; prevSi = si;
			const c0 = cls(si), [s0, s1] = a.s[si] ?? [0, a.d];
			let id: SceneId;
			if (c0 === 'intro' || (si === 0 && j < 4 && c0 !== 'chorus')) id = R.intro;
			else if (c0 === 'outro') id = R.outro;
			else {
				const list = c0 === 'chorus' ? (si === lastCh && R.finale ? [R.finale, ...R.chorus.filter((s) => s !== R.finale)] : R.chorus) : c0 === 'bridge' ? R.bridge : R.verse;
				const cad = c0 === 'chorus' ? (s1 - s0 > 40 ? Math.max(4, v.cad) : v.cad) : 8;
				id = list[(Math.floor(j / cad) + ord[si]) % list.length];
			}
			plan.push({ id: or(id), start: k, len: 1, n: 0 });
		}
		// runs of the same place make one shot
		let n = 0;
		for (let k = 0; k < plan.length; k++) {
			if (k > 0 && plan[k].id === plan[k - 1].id && secAt(barT[k] + 0.08) === secAt(barT[k - 1] + 0.08)) { plan[k].start = plan[k - 1].start; plan[k].n = plan[k - 1].n; }
			else plan[k].n = n++;
		}
		for (let k = plan.length - 1; k >= 0; k--) plan[k].len = k + 1 < plan.length && plan[k + 1].start === plan[k].start ? plan[k + 1].len : k - plan[k].start + 1;
	}
	const barOf = (f: WG['f']) => clamp(Math.floor(f.bar), 0, plan.length - 1);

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
	const nightK = (f: WG['f']) => (v.sky === 'night' ? 0.55 : 0) + (f.alt ? 0.25 : 0) + (cls(f.secI) === 'outro' ? smooth(0, 1, f.secT / Math.max(4, f.secLen)) * 0.3 : 0);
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
		if (into > 0) { c.fillStyle = C.ink; c.globalAlpha = smooth(0.82, 1, f.runup) * 0.9; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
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
		const [tl, tr, bl] = FRAME, E = eyeAt(open);
		if (E) {
			c.save(); c.translate(-cam.x, -cam.y); c.scale(cam.s, cam.s);
			c.beginPath(); c.moveTo(tl[0], tl[1]); c.lineTo(tr[0], tr[1]); c.lineTo(tr[0] + bl[0] - tl[0], tr[1] + bl[1] - tl[1]); c.lineTo(bl[0], bl[1]); c.closePath(); c.clip();
			c.fillStyle = C.paper; c.fill();
			c.transform(tr[0] - tl[0], tr[1] - tl[1], bl[0] - tl[0], bl[1] - tl[1], tl[0], tl[1]);
			const sw = E.width * 0.42, sx0 = (E.width - sw) / 2;
			c.globalAlpha = clamp(0.35 + open); c.drawImage(E, sx0, 0, sw, E.height, -0.08, 0.06, 1.16, 0.88);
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
		moths(g, bx, by, n, 46 + 30 * cam.s, 30 + 22 * cam.s, { seed: 9, big: f.chorus ? 3 : 1 });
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
		// its reflection on the water, broken by the ripples
		const E = eyeAt(open);
		if (E) {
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
			if (E) { const es = (th * cam.s * 0.9) / E.height * (f.chorus ? 1.6 + f.barKick * 0.1 : 1.1); spr(c, E, X(cam, tx + tw / 2), Y(cam, ty + th / 2), { ax: 0.5, ay: 0.5, s: es }); }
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
			const lid = (H / 2 + 6) * smooth(0, 1, k);
			c.fillStyle = C.ink;
			for (const dir of [1, -1]) {
				c.beginPath();
				const y0 = dir > 0 ? 0 : H, edge = dir > 0 ? lid : H - lid, bulge = dir * H * 0.12 * (1 - k * 0.7);
				c.moveTo(0, y0); c.lineTo(0, edge - bulge); c.quadraticCurveTo(W / 2, edge + bulge, W, edge - bulge); c.lineTo(W, y0); c.closePath(); c.fill();
			}
		} else if (v.cut === 'hard') { if (sinceCut < 0.05) post.fade = 1; }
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
			const kb = barOf(f), sh = plan[kb] ?? { id: 'plain' as SceneId, start: 0, len: 1, n: 0 };
			const t0 = barT[sh.start] ?? 0, t1 = barT[sh.start + sh.len] ?? f.d, k = clamp((f.t - t0) / Math.max(1, t1 - t0));
			const nxt = plan[kb + 1], toCut = nxt && nxt.start !== sh.start ? (barT[kb + 1] ?? 1e9) - f.t : 9, sinceCut = f.t - t0;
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
			post.fade = Math.max(post.fade, smooth(f.d - 4, f.d, f.t));
			post.dither = home ? 0.14 : 0.1;
			post.crt = home ? 0.8 : 0.5;
			if (home && f.hit > 0.95 && f.chorus) post.wobble = [1.2, 3, 6];
		},
	};
}

const world: WorldDef = {
	id: 'lacuna', pal: PAL, short: 192,
	img: {
		plain: 'plain.png', plain_fg: 'plain_fg.png', shaft: 'shaft.png', room: 'room.png', hall: 'hall.png', lamp: 'lamp.png', stairs: 'stairs.png', well: 'well.png', well_fg: 'well_fg.png',
		lake: 'lake.png', sleeve: 'sleeve.png', eye: 'eye.png', eye_wide: 'eye_wide.png',
		h_porch: 'h_porch.png', h_tv: 'h_tv.png', h_road: 'h_road.png', h_yard: 'h_yard.png', h_table: 'h_table.png',
	},
	anim: { eye_blink: ['eye_blink.png', -224], eye_look: ['eye_look.png', -224], moths: ['moths.png', -32], moths_b: ['moths_b.png', -64], moths_s: ['moths_s.png', -16], things: ['things.png', -64], clouds: ['clouds.png', -160], figures: ['figures.png', -48], figure_walks: ['figure_walks.png', -48], fallers: ['fallers.png', -64] },
	create,
};
export default world;
