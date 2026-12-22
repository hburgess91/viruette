// SHOWROOM: the life of the white jewellery-display busts (the band's own bust, from the home page).
// Not only the shop window at night: where the busts go when nobody is looking. The back room under dust sheets,
// the delivery van with its doors open on a wet street, the plaster workshop where they are cast, the department
// store's escalator at closing time, the skip behind the shop, the sculptor's sink, the jeweller's bench, a bus
// stop poster, a hall of mirrors, a theatre dressing room, a pawn shop window, the lost property office, a photo
// studio, a night train, a museum gallery, and the shop's own window across the road. The busts never dance or sing:
// light moves over them, their necklaces catch on the beat, the home page's bust changes its face.
//
// The music shows through the light and the camera: bulbs, neon and strip lights on the beat, headlights and a
// night watchman's torch sweeping, rain, a tap dripping in time, the train's window lights streaming past, flash
// guns firing. Cuts land on bar lines: every two to four bars in verses, every bar or two in choruses, each song
// in its own order. Choruses come home to the window and the bust's changing faces; the drop is a real event (the
// window's blackout and every light at once, the storm's flash on the home bust, the studio's flash guns, the
// dressing room's bulbs blazing).
//
// Every song gets its own version (see `version`): the colour the window is lit, the grade of the places (natural,
// warm, cool, faded, neon, or the security camera's green), the weather, the camera it was shot on (a camcorder held
// up, film, or the shop's security camera), the order of the places, where it starts and ends, the chorus's home
// shots, and the drop's event.
import type { WorldDef, WG, Ctx } from '../world.ts';
import { clamp, glow, hash, lerp, smooth, spr, TAU, beam, particles, rng, flat, hex, rgba, type Img } from '../kit.ts';
import { text } from '../font.ts';

// the window's ramp and gold first (a song's tone recolours the window), then the places' own colours
const BASE = ['#04060f', '#0a1230', '#10205a', '#1a3290', '#2747c4', '#3f66e0', '#7894ec', '#b8c8f4', '#e6ecfb', '#f7f8fc', '#c9a64a', '#f3dd8a', '#8a8f9a', '#d8dbe0'];
// printed by tools/worlds/showroom_prep.py: what the places' pictures are held to
const EXT = ['#0e0a21', '#250713', '#1d1228', '#131b30', '#2c1e27', '#370f5a', '#43181e', '#232c3e', '#392b2c', '#4a322d', '#27425d', '#6c2a29', '#3d3c5f', '#4f3e36', '#384d44', '#a81b27', '#902084', '#7d3e29', '#2c6471', '#635149', '#4a5868', '#8c5830', '#626c7a', '#c63a8c', '#4d8b99', '#ab6e3c', '#7e7b7e', '#f04198', '#d18b3c', '#a9a49c', '#30f16d', '#83c2d1', '#b1b7c7', '#e5b47e', '#c6d0db', '#f6e2a4'];
const PAL = [...BASE, ...EXT];
const K = { ink: PAL[0], night: PAL[1], navy: PAL[2], deep: PAL[3], cobalt: PAL[4], blue: PAL[5], sky: PAL[6], pale: PAL[7], ice: PAL[8], white: PAL[9], gold: PAL[10], goldL: PAL[11], grey: PAL[12], silver: PAL[13] };
// lights in the places
const L = { warm: '#f6e2a4', amber: '#e5b47e', orange: '#d18b3c', cold: '#c6d0db', aqua: '#83c2d1', pink: '#f04198', magenta: '#c63a8c', green: '#30f16d', red: '#a81b27', white: '#f7f8fc' };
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
/** The places' colours, graded for the song: the same pictures, a different film stock. */
function grade(h: string, how: string) {
	let [r, g, b] = hex(h);
	const Y = r * 0.3 + g * 0.59 + b * 0.11;
	if (how === 'warm') { r = r * 1.07 + 8; g = g * 1.0 + 2; b = b * 0.84; }
	else if (how === 'cool') { r = r * 0.86; g = g * 0.97; b = b * 1.1 + 10; }
	else if (how === 'faded') { r = lerp(r, Y, 0.45) + 12; g = lerp(g, Y, 0.45) + 10; b = lerp(b, Y, 0.45) + 16; }
	else if (how === 'neon') { r = Y + (r - Y) * 1.35; g = Y + (g - Y) * 1.35; b = Y + (b - Y) * 1.35; }
	else if (how === 'cctv') { r = Y * 0.8; g = Y * 1.02 + 4; b = Y * 0.86; }
	return '#' + [r, g, b].map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
}
// the window picture (front.png) and where its glass is
const GX0 = 46, GY0 = 50, GX1 = 388, GY1 = 405, FLOOR = 394, CEIL = GY0 + 4;
// the shopfront across the road: landscape and portrait pictures, each with its display pane
const STREET = { pic: 'street', pane: [182, 91, 295, 155], feet: 195, road: 205, lamp: [104, 60] };
const TALL = { pic: 'tall', pane: [145, 358, 223, 463], feet: 528, road: 560, lamp: [284, 316] };
const HEAD_N = 6;
// the home page's bust is drawn bigger than the shop's own: in the display it stands at this scale, up close at its own
const HS = 0.72;
// the home page's picture (home.png: rain, clear night, dawn, snow, the storm's flash) and where its bust's head box sits
const HOME_W = 212, HOME_H = 308, HEAD_X = 53, HEAD_Y = 12;
type Mode = 'turn' | 'heads' | 'shuffle' | 'rise';

// ---- the places ---------------------------------------------------------------------------------------------------
// Every place is one 512 x 288 picture (p_<name>.png). views: where the camera looks [x, y, zoom] (zoom 1 = the whole
// picture on a desktop). The rest is what moves there, all in the picture's pixels.
type Lamp = [number, number, number]; // x, y, radius
interface Place {
	views: [number, number, number][];
	key: string; // the place's own light colour (its glows, its drop flash)
	lamps?: Lamp[]; lampMode?: 'beat' | 'chase' | 'flicker' | 'swing' | 'neon' | 'closing' | 'strobe' | 'twinkle';
	lampsB?: Lamp[]; keyB?: string; // a second group (the pawn shop's other neon)
	glints?: [number, number][];
	rain?: [number, number, number, number] | 'all'; // rain seen through a door / on the glass, or everywhere
	dust?: [number, number, number, number];
	sweep?: 'car' | 'torch' | 'sun';
	drip?: [number, number, number];
	streaks?: [number, number, number, number]; // lights streaming past a window
	poster?: [number, number, number, number];
	walk?: number; // the pavement's line, for someone walking past
}
const PLACES: Record<string, Place> = {
	backroom: { views: [[256, 150, 1], [292, 135, 1.8], [90, 80, 1.6], [255, 110, 1.35]], key: L.amber, lamps: [[255, 61, 6]], lampMode: 'swing', glints: [[294, 160], [300, 146], [288, 129]], dust: [140, 40, 380, 230] },
	van: { views: [[256, 144, 1], [100, 140, 1.6], [290, 110, 1.5], [180, 160, 1.25]], key: L.orange, lamps: [[302, 51, 8], [320, 96, 6]], lampMode: 'flicker', rain: [192, 20, 378, 222], sweep: 'car', glints: [[60, 210], [120, 205], [150, 215]] },
	workshop: { views: [[256, 144, 1], [140, 90, 1.6], [400, 170, 1.5], [256, 60, 1.4]], key: L.cold, lamps: [[214, 19, 26], [178, 12, 24], [244, 24, 22], [134, 5, 16]], lampMode: 'beat', sweep: 'sun', dust: [100, 20, 380, 260] },
	escalator: { views: [[256, 144, 1], [140, 40, 1.8], [240, 170, 1.35], [360, 110, 1.5]], key: L.amber, lamps: [[5, 12, 7], [48, 27, 6], [87, 40, 6], [126, 55, 5], [156, 66, 5], [308, 17, 9], [326, 38, 6], [360, 10, 6], [429, 73, 5], [299, 72, 4]], lampMode: 'closing', glints: [[48, 24], [130, 130], [162, 122], [182, 67], [294, 76]] },
	skip: { views: [[256, 144, 1], [380, 160, 1.7], [120, 120, 1.6], [300, 200, 1.3]], key: L.orange, lamps: [[117, 73, 10]], lampMode: 'flicker', rain: 'all', glints: [[340, 98], [378, 132], [441, 125], [304, 124]] },
	sink: { views: [[256, 144, 1], [345, 170, 1.7], [300, 70, 1.8], [200, 150, 1.3]], key: L.aqua, lamps: [[260, 4, 14], [319, 4, 12]], lampMode: 'beat', drip: [306, 112, 178], dust: [200, 10, 360, 150], sweep: 'sun' },
	bench: { views: [[256, 144, 1], [420, 115, 1.6], [290, 150, 1.7], [140, 120, 1.4]], key: L.warm, lamps: [[113, 26, 16]], lampMode: 'beat', glints: [[403, 150], [419, 156], [428, 137], [435, 166], [226, 173], [302, 132], [322, 139], [361, 147], [91, 171], [171, 148], [271, 150], [240, 151], [148, 171], [254, 176]] },
	busstop: { views: [[256, 144, 1], [276, 140, 1.6], [110, 170, 1.5], [350, 160, 1.3]], key: L.red, lamps: [[158, 17, 9], [17, 171, 6], [70, 166, 5]], lampMode: 'beat', rain: 'all', poster: [240, 88, 311, 202], walk: 262 },
	mirrors: { views: [[256, 144, 1], [140, 150, 1.6], [310, 130, 1.8], [420, 120, 1.5]], key: L.pink, lamps: [[23, 56, 3], [52, 57, 3], [155, 48, 3], [164, 47, 3], [184, 46, 3], [205, 46, 3], [229, 40, 3], [248, 33, 3], [269, 23, 3], [296, 3, 3], [321, 11, 3], [348, 19, 3], [376, 24, 3], [402, 61, 3], [426, 68, 3], [444, 67, 3], [465, 34, 3], [493, 36, 3]], lampMode: 'twinkle', glints: [[171, 124], [102, 130], [441, 132], [267, 137]] },
	dressing: { views: [[256, 144, 1], [292, 145, 1.6], [215, 120, 1.5], [322, 155, 1.9]], key: L.warm, lamps: [[93, 66, 4], [93, 96, 4], [92, 126, 4], [92, 157, 4], [92, 185, 4], [116, 187, 5], [116, 158, 5], [117, 127, 5], [117, 96, 5], [117, 65, 5], [121, 37, 5], [138, 18, 5], [162, 8, 5], [187, 5, 5], [212, 13, 5], [232, 28, 5], [246, 48, 5], [251, 72, 5], [251, 99, 5], [251, 127, 5], [251, 153, 5], [251, 178, 5]], lampMode: 'chase', glints: [[315, 165], [328, 172], [334, 160], [229, 163]] },
	pawn: { views: [[256, 144, 1], [250, 150, 1.7], [95, 180, 1.5], [420, 170, 1.5]], key: L.green, lamps: [[70, 60, 16], [90, 105, 18], [110, 80, 12]], lampsB: [[425, 80, 18], [415, 110, 12]], keyB: L.red, lampMode: 'neon', rain: [10, 10, 502, 250], glints: [[154, 222], [210, 86], [296, 86], [277, 105], [268, 158], [250, 175], [236, 165]], walk: 300 },
	lostprop: { views: [[256, 144, 1], [440, 120, 1.6], [110, 110, 1.6], [260, 90, 1.4]], key: L.cold, lamps: [[279, 22, 22], [332, 60, 12], [398, 41, 10], [438, 35, 8]], lampMode: 'flicker', dust: [150, 30, 380, 200], glints: [[433, 96], [403, 146], [119, 154], [153, 143]] },
	studio: { views: [[256, 144, 1], [253, 112, 1.9], [420, 70, 1.5], [120, 90, 1.5]], key: L.white, lamps: [[96, 30, 26], [434, 44, 24], [380, 77, 20]], lampMode: 'strobe', glints: [[253, 113], [256, 96]] },
	train: { views: [[256, 144, 1], [345, 200, 1.7], [450, 150, 1.6], [180, 170, 1.4]], key: L.amber, lamps: [[150, 49, 10], [306, 39, 10], [246, 69, 8], [50, 26, 8]], lampMode: 'flicker', streaks: [395, 60, 512, 205] },
	gallery: { views: [[256, 144, 1], [460, 190, 1.6], [260, 150, 1.8], [80, 180, 1.5]], key: L.cold, lamps: [[37, 60, 26], [37, 128, 20], [259, 121, 5]], lampMode: 'beat', sweep: 'torch', glints: [[423, 166], [341, 148], [167, 112], [460, 191]] },
};
const PLACE_NAMES = Object.keys(PLACES);
// what a drop cuts to
const DROP_SHOT = { lights: 'window', storm: 'home', strobe: 'studio', bulbs: 'dressing' } as const;

/** The song's own version, chosen once from its number. */
function version(n: number) {
	const r = rng(n * 7919 + 29), pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
	const camera = pick(['camcorder', 'camcorder', 'film', 'film', 'cctv'] as const);
	const tone = camera === 'cctv' ? 'cctv' : pick(['cobalt', 'violet', 'teal', 'crimson', 'emerald', 'sodium']);
	const look = camera === 'cctv' ? 'cctv' : pick(['natural', 'natural', 'warm', 'cool', 'faded', 'neon']);
	const heads = [-1, 0, 1, 2, 3, 4, 5]; for (let i = heads.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [heads[i], heads[j]] = [heads[j], heads[i]]; }
	const deck = [...PLACE_NAMES, 'street', 'window']; for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
	// who stands where in the window: the home page's bust in the middle (most nights), turning busts either side
	const sideKinds = [pick(['turn', 'tilt', 'pose'] as const), pick(['turn', 'tilt', 'pose'] as const)];
	return {
		tone, camera, look, deck,
		weather: pick(['rain', 'rain', 'downpour', 'drizzle', 'snow', 'clear'] as const),
		dawn: r() < 0.25,
		lights: pick(['chase', 'sweep', 'alternate', 'converge'] as const),
		mode: pick(['turn', 'heads', 'heads', 'shuffle', 'rise'] as const) as Mode,
		hero: r() < 0.8, sideKinds, poses: [Math.floor(r() * 6), Math.floor(r() * 6)],
		hats: r() < 0.6, hatPick: [Math.floor(r() * 15), Math.floor(r() * 15)],
		sign: pick(['open', 'open', 'none'] as const),
		intro: pick(['street', 'van', 'busstop', 'home', 'workshop'] as const),
		outro: pick(['backroom', 'skip', 'street', 'gallery', 'home'] as const),
		home: pick([['window', 'close'], ['home', 'window'], ['close', 'home'], ['window', 'home']] as const),
		drop: pick(['lights', 'storm', 'strobe', 'bulbs'] as const),
		passers: pick(['umbrellas', 'umbrellas', 'few', 'none'] as const),
		heads, battery: Math.floor(r() * 4),
		beamCol: pick(['white', 'white', 'pale', 'gold'] as const),
	};
}

function create(x: Ctx) {
	const { img, anim, a } = x, v = version(x.variant);
	const H0 = anim.heads ?? [], TURN = anim.turn ?? [], TILT = anim.tilt ?? [], POSES = anim.poses ?? [], HATS = anim.hats ?? [], WALK = (anim.walk ?? []).slice(1), CAR = anim.car ?? [], HOME = anim.home ?? [];
	const isCh = (k: string) => k === 'chorus' || k === 'peak';
	// the display: a slot per plinth. x, plinth width, resting height, what stands on it
	type Slot = { x: number; w: number; h: number; kind: 'hero' | 'turn' | 'tilt' | 'pose'; pose: number; flip: boolean };
	const slots: Slot[] = [
		{ x: 128, w: 64, h: 96, kind: v.sideKinds[0], pose: v.poses[0], flip: true },
		{ x: 217, w: v.hero ? 70 : 64, h: v.hero ? 52 : 70, kind: v.hero ? 'hero' : 'turn', pose: 0, flip: false },
		{ x: 306, w: 64, h: 112, kind: v.sideKinds[1], pose: v.poses[1], flip: false },
	];
	// the three spotlights, over the plinths
	const spots = slots.map((s, i) => ({ x: s.x + (i - 1) * 6, on: 0, aim: 0 }));
	// the home page's bust and its heads brought down to a smaller scale: averaged down, then made solid again
	const shrink = (im: Img | undefined, k = HS) => {
		const cv = document.createElement('canvas'); if (!im) return cv;
		cv.width = Math.max(1, Math.round(im.width * k)); cv.height = Math.max(1, Math.round(im.height * k));
		const q = cv.getContext('2d', { willReadFrequently: true })!; q.imageSmoothingEnabled = true; q.drawImage(im, 0, 0, cv.width, cv.height);
		const d = q.getImageData(0, 0, cv.width, cv.height); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 110 ? 255 : 0; q.putImageData(d, 0, 0);
		return cv;
	};
	const heroS = shrink(img.hero), headsS = H0.map((h) => shrink(h));
	// on the bus stop's poster: the same bust, smaller still
	const PK = 0.4, heroP = shrink(img.hero, PK), headsP = H0.map((h) => shrink(h, PK));
	const win = document.createElement('canvas'); win.width = win.height = 512;
	const wc = win.getContext('2d')!; wc.imageSmoothingEnabled = false;
	const blur = document.createElement('canvas'); blur.width = 128; blur.height = 128;
	const bc = blur.getContext('2d')!;
	let camN = 1;
	// where each bust stands (slot index), shuffled on bars in a shuffling chorus
	let order = [0, 1, 2], orderBar = -1, prevOrder = [0, 1, 2], orderAt = -9;

	// ---- the cuts: worked out once for the whole song, on its bar lines ----------------------------------------------
	type Cut = { t0: number; t1: number; shot: string; n: number; view: number; ch: boolean; drop: boolean };
	const cuts: Cut[] = [];
	{
		const beats = a.b ?? [], barT: number[] = [];
		for (let k = Math.max(0, a.bar ?? 0); k < beats.length; k += 4) barT.push(beats[k]);
		const spbar = barT.length > 1 ? (barT[barT.length - 1] - barT[0]) / (barT.length - 1) : 2;
		const chs = a.s.filter((s) => isCh(s[2])), lastCh = chs[chs.length - 1];
		const last: Record<string, number> = {};
		let di = 0, hi = 0, prev = '', n = 0;
		const take = (t: number) => {
			const D = v.deck.filter((d) => d !== DROP_SHOT[v.drop] || !chs.length); let best = '', bestT = 1e9;
			for (let k = 0; k < D.length; k++) {
				const s = D[(di + k) % D.length]; if (s === prev) continue;
				const lt = last[s] ?? -1e3;
				if (t - lt >= 40) { di = (di + k + 1) % D.length; return s; }
				if (lt < bestT) { bestT = lt; best = s; }
			}
			return best || D[di++ % D.length];
		};
		// bars to a cut: slow songs cut on fewer bars, fast ones on more
		const slow = spbar > 2.4, fast = spbar < 1.5;
		// the longest a verse holds one picture: shorter in a short song, so even it passes through many places
		const hold = clamp(a.d / 24 * 1.7, 5.2, 9);
		// the drop's own place is kept for the drop
		a.s.forEach(([s0, s1, kind], si) => {
			const ch = isCh(kind), fin = ch && lastCh && s0 === lastCh[0] && chs.length > 1;
			let pat = ch ? (fin ? [1, 1, 2, 1] : [2, 1, 1, 2, 1, 2]) : kind === 'bridge' ? [2, 3, 2] : kind === 'intro' || kind === 'outro' ? [4, 3, 4, 2] : [4, 2, 3, 2, 4];
			if (slow) pat = pat.map((p) => Math.max(1, Math.round(p * 0.6)));
			if (fast && !ch) pat = pat.map((p) => p + 1);
			const bars = barT.filter((t) => t > s0 + 0.4 && t < s1 - 0.4);
			let idx = 0, p = 0, t0 = s0, k = 0;
			while (t0 < s1 - 0.05) {
				let step = ch && k === 0 ? 2 : pat[p++ % pat.length];
				if (step > 1 && step * spbar > hold) step = Math.max(1, Math.floor(hold / spbar));
				idx += step;
				let t1 = idx - 1 < bars.length ? bars[idx - 1] : s1;
				// never more than ~13 s on one picture
				if (t1 - t0 > 13) {
					const mid = bars.filter((b) => b > t0 + 4 && b <= t0 + 12);
					if (mid.length) { t1 = mid[mid.length - 1]; idx = bars.indexOf(t1) + 1; } else t1 = t0 + 10;
				}
				if (t1 <= t0 + 0.5) t1 = Math.min(s1, t0 + Math.max(1, spbar));
				if (s1 - t1 < 1.2) t1 = s1;
				let shot: string;
				const lastCut = t1 >= a.d - 0.5;
				if (si === 0 && k === 0 && !ch) shot = v.intro;
				else if (lastCut && !ch && t1 - t0 > 2) shot = v.outro;
				else if (ch && k === 0) shot = DROP_SHOT[v.drop];
				else if (ch && k % 2 === 1) shot = v.home[hi++ % 2];
				else if (kind === 'bridge' && k === 0) shot = 'glass';
				else shot = take(t0);
				if (shot === prev) shot = take(t0);
				cuts.push({ t0, t1, shot, n: n++, view: Math.floor(hash(n, si) * 97), ch, drop: ch && k === 0 });
				last[shot] = t0; prev = shot; t0 = t1; k++;
			}
		});
		if (!cuts.length) cuts.push({ t0: 0, t1: a.d || 1e9, shot: 'window', n: 0, view: 0, ch: false, drop: false });
	}
	const cutAt = (t: number) => { let lo = 0, hi = cuts.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (cuts[m].t0 <= t) lo = m; else hi = m - 1; } return cuts[lo]; };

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
		// a neon OPEN on the glass that catches when the chorus lands
		if (v.sign === 'open') {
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
	}

	/** The camera it was shot on. */
	function camera(g: WG) {
		const { c, W, H, f, post } = g;
		if (v.camera === 'camcorder') {
			const blink = Math.floor(g.time * 1.4) % 2 === 0;
			if (blink) { c.fillStyle = '#c8342c'; c.beginPath(); c.arc(10, 10, 3, 0, TAU); c.fill(); }
			text(c, 'REC', 16, 7, K.white);
			// the battery, and the tape's own counter (never a calendar date: that would read as a real one)
			c.strokeStyle = K.white; c.lineWidth = 1; c.strokeRect(W - 22.5, 7.5, 13, 6); c.fillStyle = K.white; c.fillRect(W - 9, 9, 1, 3); c.fillRect(W - 21, 9, 3 + (v.battery + 1) * 2, 3);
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


	/** A glint: a little four-pointed star where a necklace catches the light. */
	function glint(c: CanvasRenderingContext2D, x: number, y: number, k: number, col: string) {
		if (k <= 0.05) return;
		const r = Math.round(1 + k * 3), xx = Math.round(x), yy = Math.round(y);
		glow(c, xx, yy, 3 + k * 7, col, 0.45 * k);
		c.fillStyle = col; c.fillRect(xx - r, yy, r * 2 + 1, 1); c.fillRect(xx, yy - r, 1, r * 2 + 1);
		c.fillStyle = L.white; c.fillRect(xx, yy, 1, 1);
	}

	/** One of the places: its picture under a slowly moving camera, and everything that moves there with the music. */
	function shotPlace(g: WG, name: string, cut: Cut) {
		const { c, W, H, f, post } = g, P = PLACES[name], pic = img['p_' + name];
		if (!P || !pic) return false;
		const portrait = W < H, cover = Math.max(W / pic.width, H / pic.height);
		// views[1] is the place's subject: the drop always looks at it, and the phone (a narrow slice) mostly does
		const nv = P.views.length, vi = cut.drop ? 1 : portrait ? (cut.view % 3 === 0 ? 1 : 1 + (cut.view % (nv - 1))) : cut.view % nv;
		const vw = P.views[vi];
		const k = clamp((f.t - cut.t0) / Math.max(0.5, cut.t1 - cut.t0));
		// the camera creeps: a slow drift and a little push across the cut (the phone sees a slice, so it pans further)
		const z = (portrait ? 1 + (vw[2] - 1) * 0.35 : vw[2]) * (1 + (cut.ch ? 0.06 : 0.04) * smooth(0, 1, k));
		const s = cover * z, vW = W / s, vH = H / s;
		const drift = (hash(cut.n, 3) - 0.5) * 2 * (portrait ? 24 : 14) * (k - 0.5);
		const bump = name === 'train' && f.beat % 1 < 0.08 ? 1 : 0; // the rail joints, on the beat
		const ox = clamp(vw[0] + drift - vW / 2, 0, pic.width - vW), oy = clamp(vw[1] - vH / 2, 0, pic.height - vH) - bump / s;
		c.imageSmoothingEnabled = s < 0.98;
		c.drawImage(pic, -ox * s, -oy * s, pic.width * s, pic.height * s);
		c.imageSmoothingEnabled = false;
		const X = (px: number) => (px - ox) * s, Y = (py: number) => (py - oy) * s;
		const beat = Math.floor(f.beat), bf = f.beat - beat, pulse = Math.exp(-bf * 5), drop = cut.drop && f.dropAge < f.spb * 8;
		// the poster at the bus stop: the home page's bust, its face changing on the bar
		if (P.poster) {
			const [px0, py0, px1, py1] = P.poster, back = 0.85 + 0.15 * pulse * (f.chorus ? 1 : 0.4);
			const flick = f.dropAge < 0.5 && hash(Math.floor(f.t * 25), 3) < 0.5 ? 0.4 : 1;
			c.fillStyle = L.red; c.globalAlpha = 1; c.fillRect(X(px0), Y(py0), (px1 - px0) * s, (py1 - py0) * s);
			glow(c, X((px0 + px1) / 2), Y((py0 + py1) / 2), (py1 - py0) * s * 0.7, L.red, 0.35 * back * flick);
			const hx = X((px0 + px1) / 2 + 2), hy = Y(py1 - 2), step = f.chorus ? Math.floor(f.bar) : Math.floor(f.bar / 2);
			const hk = v.heads[((step + cut.n) % v.heads.length + v.heads.length) % v.heads.length];
			c.imageSmoothingEnabled = s < 0.98;
			spr(c, heroP, hx, hy, { s, snap: true }); if (hk >= 0 && headsP[hk]) spr(c, headsP[hk], hx, hy, { s, snap: true });
			c.imageSmoothingEnabled = false;
			if (flick < 1) { c.fillStyle = K.ink; c.globalAlpha = 0.5; c.fillRect(X(px0), Y(py0), (px1 - px0) * s, (py1 - py0) * s); c.globalAlpha = 1; }
		}
		// light coming in: headlights crossing, a night watchman's torch, the morning through the skylight
		if (P.sweep === 'car') {
			const span = 4, slot = Math.floor(f.bar / span), ph = (f.bar / span) % 1;
			if (hash(slot, 41) < 0.75 && ph < 0.6) {
				const kx = ph / 0.6, dir = hash(slot, 42) < 0.5 ? 1 : -1, gx = (dir > 0 ? lerp(-0.4, 1.4, kx) : lerp(1.4, -0.4, kx)) * W;
				c.save(); c.globalCompositeOperation = 'lighter';
				const gr = c.createLinearGradient(gx - W * 0.25, 0, gx + W * 0.25, H * 0.2); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, rgba(L.amber, 0.22)); gr.addColorStop(1, 'rgba(0,0,0,0)');
				c.fillStyle = gr; c.fillRect(0, 0, W, H); c.restore();
			}
		} else if (P.sweep === 'torch') {
			const tx = 70 + (0.5 + 0.5 * Math.sin(f.t * 0.45 + cut.n)) * 380, ty = 210 + Math.sin(f.t * 0.9) * 25 + (f.chorus ? Math.sin(f.beat * Math.PI) * 6 : 0);
			beam(c, X(-30), Y(120), -Math.atan2(X(tx) - X(-30), Y(ty) - Y(120)), Math.hypot(X(tx) - X(-30), Y(ty) - Y(120)), 70 * s, L.cold, 0.12);
			glow(c, X(tx), Y(ty), 60 * s, L.cold, 0.4 + 0.2 * pulse * (f.chorus ? 1 : 0));
			glow(c, X(tx), Y(ty), 22 * s, L.white, 0.35);
		} else if (P.sweep === 'sun') {
			const src = (P.lamps ?? []).slice(0, 3), sway = Math.sin(f.t * 0.15 + cut.n) * 0.08, barK = Math.exp(-(f.bar % 1) * 3);
			src.forEach(([lx, ly], i) => beam(c, X(lx), Y(ly), -0.45 + sway + i * 0.03, H * 1.6, (60 + i * 10) * s, P.key, 0.1 + 0.08 * barK * (f.chorus ? 1 : 0.5)));
		}
		// the lamps, each place in its own way
		const lamps = P.lamps ?? [], n = lamps.length;
		lamps.forEach(([lx, ly, lr], i) => {
			let al = 0.35, x0 = lx;
			switch (P.lampMode) {
				case 'beat': al = 0.3 + 0.45 * pulse * (f.chorus ? 1 : 0.55); break;
				case 'chase': al = drop ? 1 : f.chorus ? ((i + beat * 3) % n < n / 3 ? 0.95 : 0.3) : 0.32 + 0.18 * Math.sin(f.t * 1.7 + i * 0.6); break;
				case 'flicker': { const bz = hash(Math.floor(f.t * 14), i * 3 + 1); al = (f.runup > 0.4 || (cut.ch && f.dropAge < 1.2)) && bz < 0.4 ? 0.04 : 0.42 + (f.chorus ? 0.3 * pulse : 0); break; }
				case 'swing': { x0 = lx + Math.sin(f.bar * Math.PI) * 9; al = 0.6 + 0.25 * pulse; glow(c, X(x0 + (x0 - lx) * 6), Y(170), 110 * s, P.key, 0.16 + 0.1 * pulse); break; }
				case 'twinkle': al = drop || hash(i, beat) < (f.chorus ? 0.65 : 0.3) ? 0.5 + 0.5 * pulse : 0.12; break;
				case 'closing': {
					// closing time: the lights go off one by one through a verse; a chorus has them all back on
					const left = f.chorus ? 1 : 1 - 0.75 * smooth(0, 1, f.secT / Math.max(1, f.secLen));
					if (i / n >= left) { c.fillStyle = K.ink; c.globalAlpha = 0.55; c.beginPath(); c.arc(X(lx), Y(ly), lr * s * 1.6, 0, TAU); c.fill(); c.globalAlpha = 1; al = 0; }
					else al = 0.35 + (f.chorus ? 0.35 * pulse : 0); break;
				}
				case 'strobe': {
					const fire = (cut.ch && (drop || f.inBar === 0 || f.finale)) && bf < 0.14;
					al = fire ? 1 : 0.28; if (fire) post.flash = [L.white, Math.max(post.flash[1], 0.45 * (1 - bf / 0.14))]; break;
				}
				case 'neon': al = f.chorus ? (beat % 2 === 0 ? 0.9 : 0.2) : hash(Math.floor(f.t * 9), i) < 0.12 ? 0.05 : 0.45; break;
			}
			glow(c, X(x0), Y(ly), lr * s * (2 + al * 1.5), P.key, al);
			if (al > 0.6) glow(c, X(x0), Y(ly), lr * s * 0.9, L.white, al * 0.6);
		});
		(P.lampsB ?? []).forEach(([lx, ly, lr], i) => {
			const al = f.chorus ? (beat % 2 === 1 ? 0.9 : 0.2) : hash(Math.floor(f.t * 7), i + 9) < 0.15 ? 0.05 : 0.45;
			glow(c, X(lx), Y(ly), lr * s * (2 + al * 1.5), P.keyB ?? P.key, al);
		});
		// necklaces catching the light: a few on each beat, more in a chorus, all of them on the drop
		const gl = P.glints ?? [];
		if (gl.length) {
			const per = drop ? gl.length : f.chorus ? 4 : 2, sub = f.chorus ? Math.floor(f.beat * 2) : beat, sk = f.chorus ? 1 - (f.beat * 2 % 1) : 1 - bf;
			for (let j = 0; j < per; j++) { const [gx, gy] = gl[Math.floor(hash(sub, j * 7 + 1) * gl.length)]; glint(c, X(gx), Y(gy), sk * (0.6 + 0.4 * s), f.finale ? K.goldL : L.warm); }
		}
		// a tap dripping in time
		if (P.drip) {
			const [dx, dy0, dy1] = P.drip, every = f.chorus ? 1 : 2, ph = ((f.beat % every) + every) % every / every;
			const fall = ph / 0.35;
			if (fall < 1) { const yy = lerp(dy0, dy1, fall * fall); c.fillStyle = K.pale; c.fillRect(Math.round(X(dx)), Math.round(Y(yy)), Math.max(1, Math.round(s * 1.4)), Math.max(2, Math.round(s * 2.4))); }
			else { const rr = (ph - 0.35) / 0.65; c.strokeStyle = K.pale; c.globalAlpha = 0.6 * (1 - rr); c.lineWidth = 1; c.beginPath(); c.ellipse(X(dx), Y(dy1), 2 + rr * 16 * s, 1 + rr * 4 * s, 0, 0, TAU); c.stroke(); c.globalAlpha = 1; }
		}
		// the city streaming past the train's window
		if (P.streaks) {
			const [sx0, sy0, sx1, sy1] = P.streaks;
			c.save(); c.beginPath(); c.rect(X(sx0), Y(sy0), (sx1 - sx0) * s, (sy1 - sy0) * s); c.clip(); c.globalCompositeOperation = 'lighter';
			particles(16, 77, f.t / (f.spb * 2), 1, (i, age, r1, r2, r3) => {
				const xx = lerp(sx1 + 30, sx0 - 40, age), yy = lerp(sy0 + 10, sy1 - 10, r2), len = (8 + r3 * 30) * s;
				c.fillStyle = r1 < 0.4 ? L.amber : r1 < 0.7 ? L.warm : r1 < 0.85 ? L.red : L.white; c.globalAlpha = 0.5 + 0.4 * r3;
				c.fillRect(Math.round(X(xx)), Math.round(Y(yy)), Math.round(len), Math.max(1, Math.round(s)));
			});
			c.restore();
		}
		// rain through a door or on the glass
		if (P.rain && P.rain !== 'all' && v.weather !== 'clear') {
			const [rx0, ry0, rx1, ry1] = P.rain;
			c.save(); c.beginPath(); c.rect(X(rx0), Y(ry0), (rx1 - rx0) * s, (ry1 - ry0) * s); c.clip();
			const nn = v.weather === 'downpour' ? 70 : v.weather === 'drizzle' ? 20 : 40;
			c.fillStyle = v.weather === 'snow' ? K.white : K.pale; c.globalAlpha = 0.45;
			particles(nn, 57, f.t, v.weather === 'snow' ? 5 : 0.6, (i, age, r1, r2) => {
				const xx = X(lerp(rx0, rx1, r1)) - age * 6, yy = Y(ry0) + age * (ry1 - ry0) * s * 1.1;
				if (v.weather === 'snow') c.fillRect(Math.round(xx + Math.sin(age * 6 + i) * 3), Math.round(yy), 1, 1);
				else c.fillRect(Math.round(xx), Math.round(yy), 1, Math.max(2, Math.round(3 * s)));
			});
			c.restore(); c.globalAlpha = 1;
		}
		// dust in the light
		if (P.dust) {
			const [ax0, ay0, ax1, ay1] = P.dust;
			particles(26, 61, f.t, 7, (i, age, r1, r2, r3) => {
				const xx = X(lerp(ax0, ax1, r1) + Math.sin(age * 5 + i) * 6), yy = Y(lerp(ay0, ay1, r2) + age * 18);
				const tw = Math.sin(age * Math.PI); c.globalAlpha = 0.5 * tw * (0.6 + 0.4 * pulse); c.fillStyle = r3 < 0.5 ? K.pale : L.warm;
				c.fillRect(Math.round(xx), Math.round(yy), 1, 1);
			});
			c.globalAlpha = 1;
		}
		// somebody walking past on the pavement
		if (P.walk && v.passers !== 'none' && WALK.length) {
			const span = 6, slot = Math.floor(f.bar / span), ph = (f.bar / span) % 1;
			if (hash(slot, 63) < (v.passers === 'few' ? 0.4 : 0.7)) {
				const dir = hash(slot, 64) < 0.5 ? 1 : -1, wx = dir > 0 ? lerp(-40, 552, ph) : lerp(552, -40, ph);
				const fr = WALK[Math.floor(f.t * 6) % WALK.length];
				c.imageSmoothingEnabled = s < 0.98;
				spr(c, flat(fr, PAL[0]), X(wx), Y(P.walk), { s: s * 1.25, flip: dir < 0, a: 0.92, snap: true });
				c.imageSmoothingEnabled = false;
			}
		}
		if (P.rain === 'all') weather(g, 0.9);
		// lightning over the alley on a drop and on the odd chorus downbeat
		if (name === 'skip' && ((drop && bf < 0.1 && beat % 2 === 0) || (f.chorus && f.inBar === 0 && bf < 0.06 && hash(Math.floor(f.bar), 81) < 0.3))) post.flash = [K.ice, 0.35];
		return true;
	}

	/** The home page's own picture: the bust at its arched window, its face changing. */
	function shotHome(g: WG, cut: Cut) {
		const { c, W, H, f } = g;
		const storm = (cut.drop && v.drop === 'storm' && f.dropAge < f.spb * 8 && Math.floor(f.beat) % 2 === 0 && f.beat % 1 < 0.3)
			|| (f.chorus && v.weather === 'downpour' && f.inBar === 0 && f.beat % 1 < 0.12);
		const idx = storm ? 4 : v.weather === 'snow' ? 3 : v.dawn ? 2 : v.weather === 'clear' ? 1 : 0;
		const pic = HOME[idx] ?? HOME[0]; if (!pic) return false;
		const portrait = W < H, k = clamp((f.t - cut.t0) / Math.max(0.5, cut.t1 - cut.t0));
		const near = cut.view % 3 === 2;
		let s = portrait ? Math.max(W / HOME_W, H / HOME_H) : W / HOME_W;
		s *= (near ? 1.15 : 1) * (1 + 0.05 * k);
		const vW = W / s, vH = H / s, fy = near ? 105 : portrait ? 154 : 122;
		const ox = clamp(HOME_W / 2 - vW / 2 + (hash(cut.n, 5) - 0.5) * 16 * k, 0, Math.max(0, HOME_W - vW)), oy = clamp(fy - vH / 2, 0, Math.max(0, HOME_H - vH));
		c.drawImage(pic, -ox * s, -oy * s, HOME_W * s, HOME_H * s);
		// the face: a new one every two bars in a verse, every bar in a chorus, every beat on the drop and in the last chorus
		const beat = Math.floor(f.beat), step = (cut.drop && f.dropAge < f.spb * 8) || f.finale ? beat : f.chorus ? Math.floor(f.bar) : Math.floor(f.bar / 2);
		const hk = v.heads[((step + cut.n) % v.heads.length + v.heads.length) % v.heads.length];
		const hd = hk >= 0 ? H0[hk] : undefined;
		if (hd) c.drawImage(hd, (HEAD_X - ox) * s, (HEAD_Y - oy) * s, hd.width * s, hd.height * s);
		// a light passing over the plaster on every bar
		c.save(); c.globalCompositeOperation = 'lighter';
		const gx = lerp(-0.4, 1.4, f.bar % 1) * W, gr = c.createLinearGradient(gx - W * 0.2, 0, gx + W * 0.2, H * 0.35);
		gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, rgba(L.warm, f.chorus ? 0.2 : 0.1)); gr.addColorStop(1, 'rgba(0,0,0,0)');
		c.fillStyle = gr; c.fillRect(0, 0, W, H); c.restore();
		glint(c, (79 - ox) * s, (181 - oy) * s, 1 - (f.beat % 1), K.goldL);
		if (v.weather !== 'clear' && v.weather !== 'snow') glassRain(g, 0, 0, W, H, 2);
		return true;
	}

	let lastN = -1;
	return {
		pal: [...(TONES[v.tone] ?? BASE.slice(0, 10)), ...BASE.slice(10), ...EXT.map((h) => grade(h, v.look))],
		draw(g: WG) {
			const { c, W, H, f, post } = g;
			const cut = cutAt(f.t);
			let shot = cut.shot;
			const light = spotTargets(f);
			// lights snap on, fall off a little slower
			spots.forEach((s, i) => { s.on = light[i] > s.on ? light[i] : s.on + (light[i] - s.on) * Math.min(1, f.dt * 10); });
			const lit = spots.map((s) => s.on);
			// the window's drop: an eighth of a beat of blackout, then every light at once
			const winDrop = cut.drop && shot === 'window' && f.dropAge < f.spb * 0.5;
			if (winDrop) for (let i = 0; i < lit.length; i++) lit[i] = f.dropAge < f.spb * 0.25 ? 0.05 : 1;
			// shuffle the busts on each bar of a shuffling chorus
			const bar = Math.floor(f.bar);
			if (v.mode === 'shuffle' && f.chorus && bar !== orderBar) { orderBar = bar; prevOrder = order.slice(); const o = [0, 1, 2]; const sh = hash(bar, 7) * 3 | 0; order = [o[sh % 3], o[(sh + 1 + (bar % 2)) % 3], 0]; order[2] = 3 - order[0] - order[1]; orderAt = f.t; }
			if (cut.n !== lastN) { lastN = cut.n; camN = 1 + (cut.n % 4); }
			c.fillStyle = K.ink; c.fillRect(0, 0, W, H);
			// a held camcorder sways; film and the security camera stay put
			if (v.camera === 'camcorder') c.translate(Math.round(Math.sin(g.time * 0.9) * 2 + Math.sin(g.time * 2.3)), Math.round(Math.sin(g.time * 1.3) * 1.5));
			const k = clamp((f.t - cut.t0) / Math.max(0.5, cut.t1 - cut.t0));
			if (shot === 'street') shotStreet(g, lit);
			else if (shot === 'glass') shotGlass(g, lit);
			else if (shot === 'home') { if (!shotHome(g, cut)) shot = 'window'; }
			else if (shot === 'close') {
				// the home page's bust in the display, close: the whole bust, or the face pushing in
				const push = cut.view % 2 === 0 || cut.drop;
				shotClose(g, lit, v.hero ? 1 : cut.view % 3, push ? 2 : Math.max(1, Math.floor(Math.min(W, H) / 150)));
			} else if (shot !== 'window' && !shotPlace(g, shot, cut)) shot = 'window';
			if (shot === 'window') {
				// at the glass: the whole display in the landscape picture, one plinth at a time in the portrait one
				const portrait = W < H;
				const s = portrait ? Math.max(H / 512, 0.72) : Math.max(W / 512, H / 300);
				const fx = portrait ? [128, 217, 306][cut.view % 3] + (k - 0.5) * 30 : 217;
				// in a chorus the camera tilts up to take in the lights; in a verse it rises slowly
				const fy = portrait ? 256 : f.chorus ? 40 + H / s / 2 : lerp(275, 245, k) - (f.runup > 0 ? f.runup * 60 : 0);
				shotWindow(g, lit, fx, fy, s * (1 + (f.runup > 0 ? f.runup * 0.08 : 0)));
				weather(g, 0.35);
			}
			c.setTransform(1, 0, 0, 1, 0, 0);
			camera(g);
			// the drop: the window lands out of its blackout; everywhere else the place's own light floods in
			if (winDrop && f.dropAge < f.spb * 0.25) post.fade = 0.6;
			else if (f.drop > 0) post.flash = [f.finale ? K.goldL : shot in PLACES ? PLACES[shot].key : K.white, Math.max(post.flash[1], f.drop * f.drop * 0.32)];
			if (f.chorus) post.zoom = 1 + f.barKick * 0.014;
			post.fade = Math.max(post.fade, f.t < 1.5 ? 1 - f.t / 1.5 : 0, smooth(f.d - 3, f.d, f.t));
			post.crt = v.camera === 'cctv' ? 0.75 : 0.6;
			post.dither = v.camera === 'camcorder' ? 0.11 : 0.09;
			post.shot = shot;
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
	img: { front: 'front.png', street: 'street.png', tall: 'tall.png', curtain: 'curtain.png', hero: 'hero.png', ...Object.fromEntries(PLACE_NAMES.map((p) => ['p_' + p, `p_${p}.png`])) },
	anim: { heads: ['heads.png', HEAD_N], turn: ['turn.png', 9], tilt: ['tilt.png', 9], poses: ['poses.png', 6], hats: ['hats.png', 15], walk: ['walk.png', 9], car: ['car.png', 2], home: ['home.png', 5] },
	create,
};
export default world;
