// MERIDIAN: the block at the meridian. Every song gets its own evening, fixed to that song (see `version` below): a time
// of day (dusk, night, dawn, the meridian at noon, a storm), weather (clear, rain, snow, fog, wind), its own colours, a way
// the block lights up in the choruses, how the people dance, what gets thrown at the picture, and the order of the shots.
//
// The block at the meridian. One apartment block across the street, from late afternoon into night.
// The sleeve's cyan disc is the sun: it climbs over the song to its highest point (the meridian) as the last chorus
// lands, then sinks. Windows light up as the evening deepens and the song gets louder; in them people get on with
// their evening (silhouettes lifted from the generated windows), and in the choruses the whole block dances, a new
// pose on every beat. Paint from the sleeve splats across the picture when a chorus lands. The song's sections choose
// where we stand: the roof with its pigeons for the intro and outro, the facade for verses, a closer window for bridges.
import type { WorldDef, WG, Ctx } from '../world.ts';
import { clamp, glow, hash, lerp, smooth, spr, frameAt, TAU, beam, particles, rng, type Img } from '../kit.ts';
import { text } from '../font.ts';

const PAL = ['#07100f', '#0f2120', '#16302e', '#1f4440', '#2b5c55', '#3d7a6e', '#5a9a86', '#86b9a0', '#c2dcc0', '#eef3e0', '#19c3d0', '#0d6f8a', '#e0508a', '#f39ab8', '#b9d43a', '#c8342c', '#f2c94c', '#8a6a2e'];
const K = { ink: PAL[0], night: PAL[1], deep: PAL[2], teal: PAL[4], sea: PAL[5], mint: PAL[7], pale: PAL[8], bone: PAL[9], cyan: PAL[10], cyanD: PAL[11], pink: PAL[12], pinkL: PAL[13], lime: PAL[14], red: PAL[15], lamp: PAL[16], dim: PAL[17] };
// the facade's windows: x, y, height (all 20 wide); found by tools/worlds/windows_prep.py
const WIN: [number, number, number][] = [
	[156, 119, 40], [216, 119, 40], [277, 119, 40], [336, 119, 40],
	[156, 191, 40], [216, 191, 40], [277, 191, 40], [336, 191, 40],
	[156, 263, 40], [216, 263, 40], [277, 263, 40], [336, 263, 40],
	[156, 335, 40], [216, 335, 40], [277, 335, 40], [336, 335, 41],
	[156, 407, 35], [216, 407, 35],
];
// the street's windows: placed by hand on its grid (tools/worlds/windows_prep.py), all 19 wide
const STREET: [number, number, number][] = [
	...[11, 41, 69, 97, 140, 169, 197, 225].flatMap((x) => [117, 173, 230, 287, 344].map((y) => [x, y, 33] as [number, number, number])),
	...[269, 300, 328, 358, 402].flatMap((x) => [119, 173, 230, 287, 344].map((y) => [x, y, 33] as [number, number, number])),
	...[135, 188, 237, 288, 340].map((y) => [450, y, 30] as [number, number, number]), ...[128, 180, 232, 284, 336].map((y) => [483, y, 30] as [number, number, number]),
];
const LIGHTS = [K.lamp, K.lamp, K.lamp, K.dim, K.lamp, K.pinkL, K.cyanD, K.lamp];
type Shot = 'roof' | 'facade' | 'street' | 'close';
type Sun = { x: number; up: number; moon: boolean };
// the song's colours: the same painted city under another light (ten-step ramp; the accents stay the sleeve's)
const TONES: Record<string, string[] | null> = {
	mint: null,
	sodium: ['#0c0906', '#1b130c', '#281c11', '#3a2918', '#523b22', '#715330', '#93703f', '#b99357', '#dcbf8a', '#f5e8cc'],
	blue: ['#060912', '#0d1424', '#141e35', '#1c2b4a', '#283e64', '#385682', '#5373a0', '#7f9cbf', '#bccfe0', '#eef2f7'],
	rose: ['#100a0c', '#1f1418', '#2c1c22', '#3e2830', '#573842', '#764d57', '#9a6b70', '#bf9590', '#e2c6bd', '#f7ece6'],
	frost: ['#0a0d0f', '#141a1e', '#1e262b', '#2b363d', '#3f4d56', '#5b6b74', '#7f8f97', '#a9b6bc', '#d3dcdf', '#f3f6f7'],
	camcorder: ['#0b0c07', '#16180e', '#212415', '#2f341e', '#43492b', '#5d653c', '#7c8553', '#a2aa76', '#cdd1a9', '#f0f1dc'],
};
const ACCENTS = [K.cyan, K.pink, K.lime, K.red, K.lamp];

/** The song's own version of the block, chosen once from its number. */
function version(n: number) {
	const r = rng(n * 7919 + 13), pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)];
	const time = pick(['dusk', 'dusk', 'dusk', 'night', 'night', 'dawn', 'noon', 'storm'] as const);
	const weather = time === 'storm' ? 'rain' : pick(['clear', 'clear', 'clear', 'rain', 'snow', 'fog', 'wind'] as const);
	const tone = weather === 'snow' ? pick(['frost', 'blue', 'mint']) : time === 'noon' ? pick(['mint', 'rose', 'camcorder']) : pick(['mint', 'mint', 'sodium', 'blue', 'rose', 'camcorder']);
	const paint = pick(['blots', 'blots', 'drips', 'confetti', 'streamers'] as const);
	const inks = ACCENTS.filter(() => r() < 0.55); if (inks.length < 2) inks.push(K.pink, K.lime);
	return {
		time, weather, tone, paint, inks,
		lights: pick(['all', 'wave', 'checker', 'columns', 'scatter', 'rise'] as const),
		dance: pick(['together', 'apart', 'canon'] as const),
		chorus: pick(['street', 'facade', 'both'] as const),
		intro: pick(['roof', 'roof', 'street', 'facade'] as const),
		bridge: pick(['close', 'close', 'roof'] as const),
		deck: pick(['', '', '', 'play', 'rec'] as const),
		wind: (r() < 0.5 ? -1 : 1) * (0.2 + r() * 0.6),
		crowd: Array.from({ length: 6 }, () => Math.floor(r() * 12)),
		lonely: r() < 0.3, birds: 2 + Math.floor(r() * 5),
	};
}
interface Scene { pic: string; fg: string; glass: string; front?: string; wins: [number, number, number][]; ww: number; lamps: [number, number][]; road: number; horizon: number }
const SCENES: Record<'facade' | 'street', Scene> = {
	facade: { pic: 'facade', fg: 'facade_fg', glass: 'facade_glass', wins: WIN, ww: 20, lamps: [[347, 386]], road: 492, horizon: 470 },
	street: { pic: 'street', fg: 'street_fg', glass: 'street_glass', front: 'street_front', wins: STREET, ww: 19, lamps: [[22, 330], [470, 330]], road: 482, horizon: 100 },
};

function create(x: Ctx) {
	const { img, anim, a, rand } = x, v = version(x.variant);
	// silhouettes at the windows' size: averaged down, then made solid again
	const shrink = (fr: Img[] | undefined) => (fr ?? []).map((f) => {
		const cv = document.createElement('canvas'); cv.width = 20; cv.height = 24;
		const c = cv.getContext('2d', { willReadFrequently: true })!; c.imageSmoothingEnabled = true; c.drawImage(f, 0, 0, 20, 24);
		const d = c.getImageData(0, 0, 20, 24); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 90 ? 255 : 0; c.putImageData(d, 0, 0);
		return cv;
	});
	const danceAll = shrink(anim.sil_dance), lifeAll = shrink(anim.sil_life);
	// the song's crowd: six of the dancers; a lonely song keeps the people who are on their own
	const dance = v.crowd.map((i) => danceAll[i % Math.max(1, danceAll.length)]).filter(Boolean);
	const life = v.lonely ? lifeAll.filter((_, i) => i % 3 !== 1) : lifeAll;
	// windows in rows and columns, for the patterns the choruses light
	const grid = (ws: [number, number, number][]) => { const xs = [...new Set(ws.map((w) => w[0]))].sort((p, q) => p - q), ys = [...new Set(ws.map((w) => w[1]))].sort((p, q) => p - q); return ws.map(([wx, wy]) => [xs.indexOf(wx), ys.indexOf(wy), xs.length, ys.length]); };
	const cells = { facade: grid(WIN), street: grid(STREET) };
	// who lives behind each window, and their lamp
	const people = () => ({
		order: rand(), light: LIGHTS[Math.floor(rand() * LIGHTS.length)], who: Math.floor(rand() * Math.max(1, life.length)), dancer: Math.floor(rand() * Math.max(1, dance.length)),
		empty: rand() < 0.22, ph: rand() * 8, flip: rand() < 0.5,
	});
	const rooms = { facade: WIN.map(people), street: STREET.map(people) };
	// the shot for each section
	const isCh = (k: string) => k === 'chorus' || k === 'peak';
	const shots: Shot[] = a.s.map(([s0, s1, kind], i) => {
		if (kind === 'intro' || (i === 0 && s1 - s0 < 25)) return v.intro;
		if (kind === 'outro' || i === a.s.length - 1) return v.intro === 'roof' ? 'roof' : 'street';
		if (kind === 'bridge') return v.bridge;
		if (isCh(kind)) {
			const n = a.s.slice(0, i).filter((s) => isCh(s[2])).length, last = !a.s.slice(i + 1).some((s) => isCh(s[2]));
			return v.chorus === 'both' ? (last || n % 2 === 0 ? 'street' : 'facade') : last ? 'street' : v.chorus;
		}
		return 'facade';
	});
	const chs = a.s.filter((s) => s[2] === 'chorus' || s[2] === 'peak');
	const tPeak = chs.length ? chs[chs.length - 1][0] : a.d * 0.7;
	// the distant city behind the block: blocks with a few lit windows, two layers
	const city = [0, 1].map((layer) => Array.from({ length: 26 }, (_, i) => ({ x: i * 24 + rand() * 10, w: 14 + rand() * 18, h: 30 + rand() * (layer ? 60 : 110), lit: Array.from({ length: 6 }, () => [rand(), rand()]) })));
	const blots: { t: number; x: number; y: number; v: number; s: number; flip: boolean }[] = [];
	let lastBar = -1, lastShot: Shot | '' = '', shotAt = 0, pigeonsGone = -1;
	const lit = document.createElement('canvas'); lit.width = lit.height = 512;
	const lc = lit.getContext('2d')!;
	const skyLayer = document.createElement('canvas'); skyLayer.width = skyLayer.height = 512;
	const sc = skyLayer.getContext('2d')!;

	/** The sun's place: across the sky over the song, highest as the last chorus lands. */
	/** Banks of cloud in a storm, fog or rain, drifting with the wind; lit from below by the city at night. */
	function clouds(g: WG, horizon: number, scroll: number) {
		if (!(v.time === 'storm' || v.weather === 'rain' || v.weather === 'fog' || v.weather === 'snow')) return;
		const { c, W, f } = g, n = v.time === 'storm' ? 9 : 5;
		for (let i = 0; i < n; i++) {
			const y = horizon * (0.08 + hash(i, 4) * 0.55), w = 50 + hash(i, 5) * 90, sp = 2 + hash(i, 6) * 4;
			const x = ((hash(i, 7) * (W + w) + f.t * sp * v.wind - scroll) % (W + w) + (W + w)) % (W + w) - w / 2;
			c.fillStyle = i % 2 ? K.night : K.deep;
			for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + (k - 2) * w * 0.18, y + Math.abs(k - 2) * 3, w * (0.16 + hash(i, k + 9) * 0.08), 0, TAU); c.fill(); }
		}
	}
	function sun(t: number) {
		const p = clamp(t / Math.max(1, a.d));
		if (v.time === 'noon') return { x: lerp(0.35, 0.65, p), up: 1, moon: false };
		if (v.time === 'dawn') return { x: lerp(0.2, 0.6, p), up: smooth(0, 1, p * 1.2) - 0.15, moon: false };
		if (v.time === 'night') return { x: lerp(0.25, 0.8, p), up: 0.55 + 0.3 * Math.sin(p * Math.PI), moon: true };
		if (v.time === 'storm') return { x: 0.5, up: -1, moon: false };
		const up = t < tPeak ? smooth(0, 1, t / tPeak) : 1 - smooth(tPeak, a.d + 10, t) * 1.1;
		return { x: lerp(0.12, 0.9, p), up, moon: false };
	}
	/** How dark it is: the song's time of day, darker in the quiet parts. */
	function dark(f: WG['f']) {
		const quiet = (1 - f.level) * 0.15 + (f.alt ? 0.15 : 0);
		switch (v.time) {
			case 'night': return clamp(0.82 + quiet);
			case 'dawn': return clamp(1 - smooth(0, 1, f.progress) * 0.85 + quiet * 0.5);
			case 'noon': return clamp(0.05 + quiet * 0.6);
			case 'storm': return clamp(0.6 + quiet + 0.15 * smooth(0, 1, f.progress));
			default: return clamp(smooth(0, 1, f.progress) * 0.85 + quiet);
		}
	}

	function sky(g: WG, top: number, bottom: number, light: number, sx: number, sy: number, sunR: number, mo = false) {
		const { c, W, f } = g;
		const gr = c.createLinearGradient(0, top, 0, bottom);
		gr.addColorStop(0, lerpHex(K.ink, K.teal, light * 0.8));
		gr.addColorStop(0.6, lerpHex(K.night, K.mint, light));
		gr.addColorStop(1, lerpHex(K.deep, K.pale, light));
		c.fillStyle = gr; c.fillRect(0, top, W, bottom - top);
		// stars once it is dark
		if (light < 0.45) particles(40, 5, g.time * 0.2, 9, (i, age, r1, r2) => { const tw = Math.sin(age * TAU); if (tw > 0.2) { c.fillStyle = r1 < 0.2 ? K.cyan : K.pale; c.fillRect(Math.round(r1 * W), Math.round(top + r2 * (bottom - top) * 0.7), 1, 1); } });
		if (sunR > 0 && mo) {
			// the moon: a pale disc with the sleeve's cyan ring
			glow(c, sx, sy, sunR * 3, K.cyan, 0.15);
			c.fillStyle = K.cyanD; c.beginPath(); c.arc(sx, sy, sunR + 1.5, 0, TAU); c.fill();
			c.fillStyle = K.pale; c.beginPath(); c.arc(sx, sy, sunR, 0, TAU); c.fill();
			c.fillStyle = K.mint; c.fillRect(Math.round(sx - sunR * 0.4), Math.round(sy - sunR * 0.2), 3, 2); c.fillRect(Math.round(sx + sunR * 0.2), Math.round(sy + sunR * 0.3), 2, 2);
		}
		// the sun: the sleeve's cyan disc, ringed, swelling on the downbeat in the choruses
		else if (sunR > 0) {
			const r = sunR * (1 + (f.chorus ? f.barKick * 0.12 : 0));
			glow(c, sx, sy, r * 3.2, K.cyan, 0.25 + f.energy * 0.2);
			c.fillStyle = K.cyanD; c.beginPath(); c.arc(sx, sy, r + 1.5, 0, TAU); c.fill();
			c.fillStyle = K.cyan; c.beginPath(); c.arc(sx, sy, r, 0, TAU); c.fill();
		}
	}

	/** Light the rooms into the offscreen layer (facade pixels), then keep only what falls on glass. */
	/** Whether a window is lit in a chorus: the song's pattern, everything on the first beat of each bar. */
	function pattern(f: WG['f'], col: number, row: number, nc: number, nr: number, i: number) {
		const beat = Math.floor(f.beat);
		if (f.inBar === 0 || f.drop > 0.6) return true;
		switch (v.lights) {
			case 'wave': return ((col + row - beat) % 4 + 4) % 4 < 2;
			case 'checker': return (col + row + beat) % 2 === 0;
			case 'columns': return col === beat % nc || col === (beat + 2) % nc;
			case 'scatter': return hash(i, beat) < 0.6;
			case 'rise': return nr - 1 - row <= (beat % (nr + 1));
			default: return true;
		}
	}
	function rooms_(g: WG, sc_: Scene, rs: ReturnType<typeof people>[], onCount: number, darkness: number, cl: number[][]) {
		const f = g.f, beat = Math.floor(f.beat), half = Math.floor(f.beat * 2);
		lc.clearRect(0, 0, 512, 512);
		const sweep = f.runup > 0 ? Math.floor(f.runup * 16 * 4) : -1;
		const ww = sc_.ww;
		sc_.wins.forEach(([wx, wy, wh], i) => {
			const r = rs[i], [col, row, nc, nr] = cl[i];
			let on = r.order < onCount && !r.empty;
			if (f.chorus) on = pattern(f, col, row, nc, nr, i);
			if (sweep >= 0) on = on || (i % 16) === sweep % 16;
			if (!on) {
				// by day the glass holds the sky
				if (darkness < 0.4) { lc.fillStyle = K.sea; lc.fillRect(wx, wy, ww, wh); lc.fillStyle = K.mint; lc.beginPath(); lc.moveTo(wx + 3, wy + wh); lc.lineTo(wx + 9, wy + wh); lc.lineTo(wx + ww, wy + 6); lc.lineTo(wx + ww, wy); lc.closePath(); lc.fill(); }
				return;
			}
			// lamp, a touch brighter at the top of the room
			const flick = f.chorus ? 0.82 + 0.18 * (((beat + i) % 4 === 0) ? f.kick : 0) : 0.9 + 0.1 * Math.sin(g.time * 0.7 + r.ph);
			lc.fillStyle = f.chorus && f.finale ? [K.lamp, K.pinkL, K.lime, K.cyan][(beat + i) % 4] : r.light;
			lc.globalAlpha = flick; lc.fillRect(wx - 1, wy - 1, ww + 3, wh + 2); lc.globalAlpha = 1;
			// who is in
			let who: Img | undefined;
			const step = f.finale ? half : beat, off = v.dance === 'together' ? 0 : v.dance === 'canon' ? col : r.dancer + i;
			if ((f.chorus || f.alt) && dance.length) who = dance[(step + off) % dance.length];
			else if (life.length) who = life[(r.who + Math.floor((f.bar + r.ph) / 4)) % life.length];
			if (who) { lc.save(); lc.translate(wx + ww / 2, 0); if (r.flip) lc.scale(-1, 1); lc.drawImage(who, -10, wy + wh - 24 + (f.chorus && (beat + i) % 2 ? -1 : 0)); lc.restore(); }
		});
		lc.globalCompositeOperation = 'destination-in'; lc.drawImage(img[sc_.glass], 0, 0); lc.globalCompositeOperation = 'source-over';
		if (sc_.front && img[sc_.front]) lc.drawImage(img[sc_.front], 0, 0);
	}

	function block(g: WG, which: 'facade' | 'street', cx: number, cy: number, s: number, darkness: number, onCount: number, sunPos: Sun) {
		const { c, W, H, f } = g, S = SCENES[which], rs = rooms[which];
		// sky and the far city, behind the block
		const horizon = (S.horizon - cy) * s;
		const light = clamp(sunPos.up * 0.9 + 0.1 - darkness * 0.2);
		sky(g, 0, horizon, light, sunPos.x * W, lerp(horizon - 10, -40, sunPos.up), sunPos.up > -0.2 ? 11 : 0, sunPos.moon);
		clouds(g, horizon, cx * 0.2);
		city.forEach((layer, li) => layer.forEach((b) => {
			const x = Math.round((b.x * (li ? 1.3 : 1) - cx * (li ? 0.35 : 0.6)) % (W + 40) + (W + 40)) % (W + 40) - 20;
			const y = Math.round(horizon - b.h * (li ? 0.6 : 0.9));
			c.fillStyle = li ? K.night : K.deep; c.fillRect(x, y, Math.round(b.w), Math.round(horizon - y));
			if (darkness > 0.2) for (const [u, v] of b.lit) if (u < darkness) { c.fillStyle = v < 0.7 ? K.lamp : K.cyan; c.fillRect(x + 2 + Math.floor(v * (b.w - 4)), y + 3 + Math.floor(u * (horizon - y - 6)), 1, 1); }
		}));
		c.save(); c.translate(-Math.round(cx * s), -Math.round(cy * s)); c.scale(s, s);
		c.drawImage(img[S.fg], 0, 0);
		// the rooms behind the glass, and the light spilling out of them
		rooms_(g, S, rs, onCount, darkness, cells[which]);
		c.drawImage(lit, 0, 0);
		S.wins.forEach(([wx, wy, wh], i) => {
			const r = rs[i]; if (!(f.chorus || (r.order < onCount && !r.empty)) || darkness < 0.3) return;
			glow(c, wx + S.ww / 2, wy + wh / 2, 24 + (f.chorus ? f.kick * 12 : 0), f.chorus ? K.lamp : r.light, (f.chorus ? 0.16 + f.kick * 0.12 : 0.08) * (0.4 + darkness));
		});
		// the street lamps, and the cars that pass under them
		const lampOn = darkness > 0.15 ? (f.hit > 0.85 && hash(Math.floor(f.t * 8)) < 0.5 ? 0.3 : 1) : 0;
		for (const [lx, ly] of S.lamps) { glow(c, lx, ly, 34, K.lamp, 0.35 * lampOn); beam(c, lx, ly + 2, 0, 100, 70, K.lamp, 0.18 * lampOn); }
		const carBar = Math.floor(f.bar / 2);
		if (hash(carBar, 3) < 0.6) {
			const k = (f.bar / 2) % 1, dir = hash(carBar, 4) < 0.5 ? 1 : -1, x = dir > 0 ? lerp(60, 450, k) : lerp(450, 60, k);
			glow(c, x, S.road, 18, K.pale, 0.5); beam(c, x, S.road, dir * -Math.PI / 2, 120, 26, K.pale, 0.28);
		}
		c.restore();
	}

	function roof(g: WG, sunPos: Sun, darkness: number) {
		const { c, W, H, f } = g, R = img.roof;
		const s = Math.max(W / R.width, H / R.height) > 1 ? Math.ceil(Math.max(W / R.width, H / R.height)) : 1;
		// a slow tilt from the sky down to the parapet over the section
		const k = smooth(0, 1, f.secT / Math.max(4, f.secLen)), first = f.secI === 0;
		const maxY = R.height * s - H, cy = Math.round(first ? lerp(maxY * 0.35, maxY, k) : lerp(maxY, maxY * 0.25, k));
		const cx = Math.round((R.width * s - W) * (0.5 + 0.35 * Math.sin(f.t * 0.05)));
		const light = clamp(sunPos.up * 0.9 + 0.1 - darkness * 0.2);
		c.save(); c.translate(-cx, -cy); c.scale(s, s);
		c.drawImage(R, 0, 0);
		// evening, stars and the sun go into the painted sky only: drawn apart, then everything in front cut away
		sc.clearRect(0, 0, 512, 512);
		sc.fillStyle = K.ink; sc.globalAlpha = clamp(darkness * 0.75 - light * 0.2, 0, 0.8); sc.fillRect(0, 0, 512, 512); sc.globalAlpha = 1;
		if (light < 0.5) particles(50, 5, g.time * 0.2, 9, (i, age, r1, r2) => { if (Math.sin(age * TAU) > 0.2) { sc.fillStyle = r1 < 0.2 ? K.cyan : K.pale; sc.fillRect(Math.round(r1 * 512), Math.round(r2 * 200), 1, 1); } });
		const sx = lerp(40, 470, sunPos.x), sy = lerp(300, 60, clamp(sunPos.up)), r = 13 * (1 + (f.chorus ? f.barKick * 0.12 : 0));
			if (sunPos.up > -0.5) {
				glow(sc, sx, sy, r * 3.2, K.cyan, sunPos.moon ? 0.15 : 0.3);
				sc.fillStyle = K.cyanD; sc.beginPath(); sc.arc(sx, sy, r + 1.5, 0, TAU); sc.fill();
				sc.fillStyle = sunPos.moon ? K.pale : K.cyan; sc.beginPath(); sc.arc(sx, sy, r, 0, TAU); sc.fill();
			}
			sc.save(); sc.setTransform(1, 0, 0, 1, 0, 0); clouds({ ...g, c: sc, W: 512 } as WG, 290, 0); sc.restore();
		sc.globalCompositeOperation = 'destination-out'; sc.drawImage(img.roof_fg, 0, 0); sc.globalCompositeOperation = 'source-over';
		c.drawImage(skyLayer, 0, 0);
		// lights come on across the city as it gets dark
		particles(30, 9, 0, 1e9, (i, _a, r1, r2) => { if (r1 * 0.9 < darkness) { c.fillStyle = r2 < 0.8 ? K.lamp : K.cyan; c.fillRect(Math.round(10 + r2 * 480), Math.round(300 + r1 * 70), 1, 1); } });
		// pigeons on the parapet; they take off when a chorus lands
		const P = anim.pigeons, F = anim.pigeon_fly;
		const goneAt = pigeonsGone;
		for (let i = 0; i < v.birds; i++) {
			const px = 140 + i * (290 / v.birds) + hash(i, 2) * 20, py = 457;
			if (goneAt >= 0 && f.t > goneAt) {
				const age = f.t - goneAt - i * 0.12; if (age < 0) { spr(c, frameAt(P, hash(i, 1)), px, py); continue; }
				if (age < 2.5) spr(c, frameAt(F, Math.min(0.99, age * 1.4)), px + age * 60, py - age * age * 40, { flip: hash(i, 3) < 0.4 });
				continue;
			}
			const peck = Math.floor(f.beat / 2 + hash(i, 5) * 8) % 5 === 0;
			spr(c, frameAt(P, hash(i, 1) + (peck ? 1 / 12 : 0)), px, py, { flip: hash(i, 6) < 0.5 });
		}
		c.restore();
	}

	function close(g: WG, darkness: number) {
		// one window, close: the brick around it two pixels to the pixel, and a lit room inside
		const { c, W, H, f } = g;
		const which = Math.floor(f.secI * 7 + Math.floor(f.bar / 4)) % 2;
		const [wx, wy] = WIN[which ? 4 : 11], s = 2;
		const cx = wx + 10 - W / 2 / s, cy = wy + 20 - H / 2 / s;
		c.save(); c.scale(s, s); c.translate(-cx, -cy);
		c.drawImage(img.facade, 0, 0);
		rooms_(g, SCENES.facade, rooms.facade, 99, darkness, cells.facade); c.drawImage(lit, 0, 0);
		c.restore();
		// the dancer up close, over the window, in time
		const D = anim.close_dancer;
		if (D) {
			const sc = Math.max(1, Math.floor(H * 0.72 / D[0].height));
			const fr = D[Math.floor(f.beat * 2) % D.length];
			c.fillStyle = K.ink; c.globalAlpha = 0.55; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
			glow(c, W / 2, H / 2, H * 0.6, K.lamp, 0.25 + f.kick * 0.2);
			spr(c, fr, W / 2, H / 2 + (D[0].height * sc) / 2, { s: sc });
		}
	}

	// what colour each blot is, so a song only throws its own inks
	const inkOf = (im: Img) => { const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const q = cv.getContext('2d', { willReadFrequently: true })!; q.drawImage(im, 0, 0); const d = q.getImageData(0, 0, im.width, im.height).data; let best = '', bn = 1e18; const sum = [0, 0, 0]; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { sum[0] += d[i]; sum[1] += d[i + 1]; sum[2] += d[i + 2]; n++; } if (!n) return ''; for (const k of ACCENTS) { const h = [1, 3, 5].map((j) => parseInt(k.slice(j, j + 2), 16)); const e = h.reduce((s2, c2, j) => s2 + (c2 - sum[j] / n) ** 2, 0); if (e < bn) { bn = e; best = k; } } return best; };
	const blotsOk = (anim.blots ?? []).map((im, i) => [i, inkOf(im)] as const).filter(([, k]) => v.inks.includes(k)).map(([i]) => i);
	const flying: { t: number; x: number; y: number; vx: number; vy: number; col: string; w: number }[] = [];
	function splats(g: WG) {
		const { c, W, H, f } = g, B = anim.blots;
		const bar = Math.floor(f.bar), newBar = f.chorus && bar !== lastBar; lastBar = bar;
		const ink = () => v.inks[Math.floor(x.rand() * v.inks.length)];
		if (v.paint === 'confetti' || v.paint === 'streamers') {
			// thrown from the windows when a chorus lands, then on every bar: paper squares, or long ribbons
			if (newBar) for (let i = 0, n = f.dropAge < f.spb * 4 ? 40 : 12; i < n; i++) flying.push({ t: f.t, x: x.rand() * W, y: H * (0.2 + x.rand() * 0.5), vx: (x.rand() - 0.5) * 60, vy: -30 - x.rand() * 60, col: ink(), w: v.paint === 'streamers' ? 1 : 2 });
			while (flying.length > 160) flying.shift();
			for (const p of flying) {
				const age = f.t - p.t; if (age < 0 || age > 5) continue;
				const px = p.x + p.vx * age + v.wind * 20 * age, py = p.y + p.vy * age + 40 * age * age;
				c.fillStyle = p.col;
				if (p.w === 2) { const flip = Math.sin(age * 12 + p.x) > 0; c.fillRect(Math.round(px), Math.round(py), flip ? 2 : 1, 2); }
				else for (let k = 0; k < 8; k++) c.fillRect(Math.round(px + Math.sin(age * 6 + k * 0.7) * 2 - p.vx * k * 0.004), Math.round(py - k), 1, 1);
			}
			return;
		}
		if (v.paint === 'drips') {
			// paint poured over the top of the picture, running down; a fresh pour on every bar of the chorus
			if (newBar) for (let i = 0, n = f.dropAge < f.spb * 4 ? 10 : 3; i < n; i++) flying.push({ t: f.t, x: Math.floor(x.rand() * W), y: 0, vx: 0, vy: 30 + x.rand() * 50, col: ink(), w: 2 + Math.floor(x.rand() * 4) });
			while (flying.length > 60) flying.shift();
			for (const p of flying) {
				const age = f.t - p.t; if (age < 0 || age > 7) continue;
				const len = Math.min(H * 1.2, p.vy * age), a2 = age < 5 ? 1 : 1 - (age - 5) / 2;
				c.globalAlpha = a2; c.fillStyle = p.col; c.fillRect(p.x, 0, p.w, Math.round(len));
				c.beginPath(); c.arc(p.x + p.w / 2, len, p.w * 0.75, 0, TAU); c.fill(); c.globalAlpha = 1;
			}
			return;
		}
		if (!B || !blotsOk.length) return;
		const newBlot = newBar;
		
		if (newBlot) {
			const n = f.dropAge < f.spb * 4 ? 4 : f.finale ? 2 : 1;
			for (let i = 0; i < n; i++) blots.push({ t: f.t, x: x.rand() * W, y: x.rand() * H * 0.8, v: blotsOk[Math.floor(x.rand() * blotsOk.length)], s: x.rand() < 0.3 ? 2 : 1, flip: x.rand() < 0.5 });
		}
		while (blots.length > 14) blots.shift();
		for (const b of blots) {
			const age = f.t - b.t; if (age < 0 || age > 6) continue;
			const grow = Math.min(1, age / 0.08), drip = Math.max(0, age - 0.6) * 6, a = age < 4 ? 1 : 1 - (age - 4) / 2;
			const im = B[b.v]; if (!im) continue;
			spr(c, im, b.x, b.y + drip, { ax: 0.5, ay: 0.5, s: b.s * grow, flip: b.flip, a, snap: true });
		}
	}

	/** Weather over everything: rain with a splash on the ground, snow, fog banks, things on the wind, lightning. */
	let bolt = -9, boltX = 0;
	function weather(g: WG) {
		const { c, W, H, f, post } = g, heavy = f.chorus ? 1 : 0.55, w = v.wind;
		if (v.weather === 'rain') {
			const n = Math.round((v.time === 'storm' ? 220 : 120) * heavy);
			c.fillStyle = K.mint; c.globalAlpha = 0.55;
			particles(n, 21, f.t, 0.6, (i, age, r1, r2) => { const x0 = r1 * (W + 60) - 30 + w * 40 * age, y0 = -10 + age / 0.6 * (H + 20); for (let k = 0; k < 5; k++) c.fillRect(Math.round(x0 - w * k), Math.round(y0 - k * 2), 1, 2); if (age > 0.55 && r2 < 0.3) { c.fillRect(Math.round(x0) - 2, H - 3, 1, 1); c.fillRect(Math.round(x0) + 2, H - 3, 1, 1); } });
			c.globalAlpha = 1;
		} else if (v.weather === 'snow') {
			particles(Math.round(110 * heavy + 40), 23, f.t, 9, (i, age, r1, r2, r3) => { const x0 = r1 * W + Math.sin(age * 1.3 + r3 * 9) * 6 + w * 12 * age, y0 = -4 + age / 9 * (H + 8); c.fillStyle = r2 < 0.2 ? K.mint : K.bone; c.fillRect(((Math.round(x0) % W) + W) % W, Math.round(y0), r2 < 0.12 ? 2 : 1, r2 < 0.12 ? 2 : 1); });
		} else if (v.weather === 'fog') {
			for (let i = 0; i < 5; i++) { const y = H * (0.25 + i * 0.16) + Math.sin(f.t * 0.2 + i) * 6; const gr = c.createLinearGradient(0, y - 18, 0, y + 18); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, K.mint); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = 0.16 + 0.05 * Math.sin(f.t * 0.3 + i * 2); c.fillStyle = gr; c.fillRect(0, y - 18, W, 36); }
			c.globalAlpha = 1;
		} else if (v.weather === 'wind') {
			particles(Math.round(26 * heavy + 6), 25, f.t, 4, (i, age, r1, r2, r3) => { const x0 = w > 0 ? -10 + age / 4 * (W + 20) : W + 10 - age / 4 * (W + 20), y0 = r1 * H + Math.sin(age * 3 + r3 * 7) * 10; c.fillStyle = r2 < 0.5 ? K.dim : r2 < 0.8 ? K.pale : K.lamp; const spin = Math.sin(age * 9 + r3 * 5); c.fillRect(Math.round(x0), Math.round(y0), spin > 0 ? 3 : 1, spin > 0 ? 1 : 2); });
		}
		// a storm: lightning on the song's biggest hits
		if (v.time === 'storm') {
			if (f.hit > 0.92 && f.t - bolt > 2 && hash(Math.floor(f.t * 4), 5) < 0.6) { bolt = f.t; boltX = 0.2 + hash(f.t, 2) * 0.6; }
			const age = f.t - bolt;
			if (age >= 0 && age < 0.25) {
				post.flash = [K.bone, (0.25 - age) * 2.4];
				if (age < 0.12) { c.strokeStyle = K.bone; c.lineWidth = 1; c.beginPath(); let bx = boltX * W, by = 0; c.moveTo(bx, by); while (by < H * 0.45) { bx += (hash(bx, by) - 0.5) * 14; by += 4 + hash(by, bx) * 6; c.lineTo(Math.round(bx), Math.round(by)); } c.stroke(); }
			}
		}
	}
	/** A tape deck's words in the corner, for the songs that have one. */
	function deck(g: WG) {
		if (!v.deck) return;
		const { c, W, H, f } = g, m = Math.floor(f.t / 60), sec = Math.floor(f.t % 60), fr = Math.floor((f.t % 1) * 30);
		const tc = `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}:${String(fr).padStart(2, '0')}`;
		if (v.deck === 'rec') { if (Math.floor(g.time * 1.5) % 2 === 0) { c.fillStyle = K.red; c.beginPath(); c.arc(9, 9, 3, 0, TAU); c.fill(); } text(c, 'REC', 15, 6, K.bone); }
		else text(c, 'PLAY \u25b6', 6, 6, K.bone);
		text(c, tc, W - 6, H - 12, K.bone, 1, 1);
	}

	return {
		pal: TONES[v.tone] ? [...TONES[v.tone]!, ...PAL.slice(10)] : undefined,
		draw(g: WG) {
			const { c, W, H, f, post } = g;
			const sunPos = sun(f.t);
			// evening: it darkens over the song, a little more in the quiet parts
			const darkness = dark(f);
			const onCount = clamp(darkness * 0.7 + f.energy * 0.5);
			let shot = shots[f.secI] ?? 'facade';
			if (shot !== lastShot) { lastShot = shot; shotAt = f.t; }
			if (f.drop > 0.99 && pigeonsGone < 0) pigeonsGone = f.t;
			c.fillStyle = K.ink; c.fillRect(0, 0, W, H);
			if (shot === 'roof') roof(g, sunPos, darkness);
			else if (shot === 'close') close(g, darkness);
			else if (shot === 'street') {
				// the whole street: a new stretch of it on each bar, leaning into the kick
				const Sp = img.street, bar = Math.floor(f.bar), maxX = Sp.width - W, maxY = Sp.height - H;
				const k = hash(bar, f.secI + 3), k2 = hash(bar, f.secI + 7);
				const drift = (f.bar % 1) * 6;
				const cx = W >= Sp.width ? 0 : lerp(0, maxX, k) + drift, cy = maxY <= 0 ? 0 : lerp(maxY * 0.1, maxY, f.dropAge < f.spb * 4 ? 0.5 : k2);
				block(g, 'street', clamp(cx, 0, Math.max(0, maxX)), clamp(cy, 0, Math.max(0, maxY)), 1, darkness, onCount, sunPos);
			}
			else {
				// the facade: verses drift slowly up the block; choruses cut to a new floor on each bar and lean back
				const F = img.facade, s = 1;
				const maxX = F.width - W, maxY = F.height - H;
				let cx: number, cy: number;
				if (f.chorus) {
					const bar = Math.floor(f.bar), k = hash(bar, f.secI + 1);
					cx = W >= 256 ? (F.width - W) / 2 + Math.sin(f.bar * 0.7) * 20 : lerp(128, 384 - W, hash(bar, 9));
					cy = lerp(0, maxY, k) - f.barKick * 3;
				} else {
					const k = f.secT / Math.max(8, f.secLen);
					cx = W >= 256 ? (F.width - W) / 2 + Math.sin(f.t * 0.06) * 24 : lerp(128, 384 - W, 0.5 + 0.5 * Math.sin(f.t * 0.05));
					cy = lerp(maxY, maxY * 0.15, smooth(0, 1, k));
				}
				block(g, 'facade', clamp(cx, 0, maxX), clamp(cy, -20, maxY), s, darkness, onCount, sunPos);
				if (f.runup > 0) post.zoom = 1 + f.runup * 0.05;
			}
			weather(g);
			splats(g);
			deck(g);
			// the moment a chorus lands: a flash of the sleeve's cyan; the last chorus, pink
			if (f.drop > 0) post.flash = [f.finale ? K.pinkL : K.cyan, f.drop * f.drop * 0.35];
			if (f.chorus) post.zoom = 1 + f.barKick * 0.015;
			// a cut is marked by a couple of frames of black
			if (f.t - shotAt < 0.06) post.fade = 1;
			post.fade = Math.max(post.fade, f.t < 1.5 ? 1 - f.t / 1.5 : 0, smooth(f.d - 4, f.d, f.t));
			post.crt = 0.6; post.dither = 0.1;
			post.wobble = f.hit > 0.9 && f.chorus ? [1.5, 3, 4] : [0, 0, 0];
		},
	};
}

function lerpHex(a: string, b: string, k: number) {
	const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b), kk = clamp(k);
	return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * kk)).join(',')})`;
}

const world: WorldDef = {
	id: 'windows', pal: PAL, short: 192,
	img: { facade: 'facade.png', facade_fg: 'facade_fg.png', facade_glass: 'facade_glass.png', street: 'street.png', street_fg: 'street_fg.png', street_glass: 'street_glass.png', street_front: 'street_front.png', roof: 'roof.png', roof_fg: 'roof_fg.png' },
	anim: { blots: ['blots.png', 16], pigeons: ['pigeons.png', 12], pigeon_fly: ['pigeon_fly.png', 7], close_dancer: ['close_dancer.png', 8], sil_dance: ['sil_dance.png', -40], sil_life: ['sil_life.png', -40] },
	create,
};
export default world;
