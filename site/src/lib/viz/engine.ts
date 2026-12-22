// The visualizer. Channel 1 is the world of the record the song belongs to: a pixel-art place (worlds/*.ts) drawn at
// about 180 pixels on its short side, held to that world's palette with an ordered dither, then shown full screen
// through a CRT pass. The other channels are the earlier looks (looks.ts). What moves them was worked out ahead of
// time from the recording itself (tools/analyse_songs.py): its beats, where its choruses fall, how loud it is.
import { LOOKS, type Look } from './looks.ts';
import { text } from './font.ts';
import { hex, rng } from './kit.ts';
import type { Post, WorldDef } from './world.ts';

// every file in worlds/ is a world, named by its file
const WORLDS = Object.fromEntries(Object.entries(import.meta.glob('./worlds/*.ts')).map(([p, f]) => [p.slice(9, -3), f as () => Promise<{ default: WorldDef }>]));
const LOOK_NAMES = Object.keys(LOOKS);

export interface Analysis { d: number; bpm: number; bar: number; b: number[]; s: [number, number, string, number][]; e: number[]; h: number[] }
export interface Meta { t: string; g: string | null; y: string | null; look: [string, string]; pal: string[]; art: string | null; pics: string[]; world?: string; /** the song's own version of its world, 0..999 */ v?: number }
export interface Frame {
	t: number; dt: number; playing: boolean;
	beat: number; kick: number; bar: number; barKick: number; spb: number; bpm: number;
	energy: number; hit: number;
	kind: string; chorus: boolean; secI: number; secT: number; secLen: number; change: number; alt: boolean;
	/** the song's arc: 1 the moment a chorus lands, falling over 2.5 s */ drop: number; dropAge: number;
	/** 0..1 through the two bars before a chorus */ runup: number;
	/** in the last chorus */ finale: boolean; chorusN: number; chorusBeats: number;
	/** the section's loudness 0..1, how far through the song 0..1, the beat within the bar 0..3 */ level: number; progress: number; inBar: number; d: number;
}
export interface G {
	c: CanvasRenderingContext2D; W: number; H: number; f: Frame; meta: Meta; pal: string[];
	art: HTMLImageElement | null; pics: HTMLImageElement[]; logo: HTMLImageElement | null;
	s: Record<string, any>; // the look's own memory, kept while the song lasts
	time: number; // seconds since the screen opened, for things that drift whether or not the song plays
}

const SHORT = 150;
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** For every colour (5 bits a channel) the nearest of the palette's, so holding a frame to it is one lookup a pixel. */
function lut(pal: string[]) {
	const P = pal.map(hex), L = new Uint8Array(32768);
	for (let r = 0; r < 32; r++) for (let g = 0; g < 32; g++) for (let b = 0; b < 32; b++) {
		const R = r * 8.23, G = g * 8.23, B = b * 8.23; let best = 0, bd = 1e9;
		for (let i = 0; i < P.length; i++) { const dr = R - P[i][0], dg = G - P[i][1], db = B - P[i][2], d = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11; if (d < bd) { bd = d; best = i; } }
		L[(r << 10) | (g << 5) | b] = best;
	}
	return { L, P };
}
const freshPost = (): Post => ({ dither: 0.09, wobble: [0, 0, 0], fade: 0, flash: ['#ffffff', 0], zoom: 1, invert: 0, crt: 0.55 });
// A world that works out a size of less than nothing (a ring shrinking past zero, a pool of light on a big beat) must
// draw nothing, not throw and lose the rest of the frame: every ellipse and arc on the page clamps its radii at zero.
if (typeof CanvasRenderingContext2D !== 'undefined' && !(CanvasRenderingContext2D.prototype as any).__clamped) {
	const P = CanvasRenderingContext2D.prototype as any, el = P.ellipse, ar = P.arc;
	P.ellipse = function (x: number, y: number, rx: number, ry: number, ...rest: number[]) { return el.call(this, x, y, Math.max(0, rx || 0), Math.max(0, ry || 0), ...rest); };
	P.arc = function (x: number, y: number, r: number, ...rest: any[]) { return ar.call(this, x, y, Math.max(0, r || 0), ...rest); };
	P.__clamped = true;
}
const load = (src: string) => new Promise<HTMLImageElement | null>((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
let index: Promise<Record<string, Meta>> | null = null;
const metaFor = async (key: string) => { index ??= fetch('/viz/index.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({})); return (await index)[key] ?? null; };
const analysisFor = (key: string) => fetch(`/viz/${key}.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null) as Promise<Analysis | null>;
/** Something to move to when a recording has not been read: steady beats, a chorus every half minute. */
function stand(d: number): Analysis {
	const b = Array.from({ length: Math.ceil(d / 0.5) }, (_, i) => i * 0.5), s: Analysis['s'] = [];
	for (let a = 0, i = 0; a < d; a += 30, i++) s.push([a, Math.min(d, a + 30), i % 2 ? 'chorus' : 'verse', 50]);
	return { d, bpm: 120, bar: 0, b, s, e: Array.from({ length: Math.ceil(d * 10) }, () => 50), h: [] };
}
const after = (list: number[], t: number) => { let lo = 0, hi = list.length; while (lo < hi) { const m = (lo + hi) >> 1; if (list[m] <= t) lo = m + 1; else hi = m; } return lo; };

export class Viz {
	#warned = false; #out: HTMLCanvasElement; #pic = document.createElement('canvas'); #prev = document.createElement('canvas');
	#c = this.#pic.getContext('2d', { willReadFrequently: true })!;
	#gl: WebGLRenderingContext | null = null; #prog: WebGLProgram | null = null; #tex: WebGLTexture | null = null; #u: Record<string, WebGLUniformLocation | null> = {};
	#raf = 0; #started = performance.now(); #last = 0;
	#song: { key: string; a: Analysis; meta: Meta; art: HTMLImageElement | null; pics: HTMLImageElement[] } | null = null;
	#loading = '';
	#logo: HTMLImageElement | null = null;
	#look: Look | null = null; #lookName = ''; #state: Record<string, Record<string, any>> = {};
	#tear = 0; #secI = -1; #smoothE = 0; #crt = 0.6;
	#world: { id: string; def: WorldDef; inst: { draw: (g: any) => void; pal?: string[] }; lut: ReturnType<typeof lut>; anim: Record<string, HTMLCanvasElement[]> } | null = null;
	#worldKey = ''; #shot: string | undefined; #post: Post = freshPost(); #short = SHORT;
	#channel = 0; #osd = 0; #onChange: ((name: string) => void) | null = null;
	#clock: () => { t: number; playing: boolean };
	constructor(out: HTMLCanvasElement, clock: () => { t: number; playing: boolean }) {
		this.#out = out; this.#clock = clock;
		this.#gl = out.getContext('webgl', { antialias: false, premultipliedAlpha: false }) as WebGLRenderingContext | null;
		if (this.#gl) this.#setupGL();
		load('/art/logo/logo_small.png').then((i) => (this.#logo = i));
		this.resize();
	}
	/** Load what a recording needs; the url's file name is its key. */
	async song(url: string, durationS: number, force: { world?: string; v?: number } = {}) {
		const key = url.split('/').pop()!.replace(/\.[a-z0-9]+$/i, '');
		if (this.#song?.key === key || this.#loading === key) return;
		this.#loading = key;
		const [a, meta] = await Promise.all([analysisFor(key), metaFor(key)]);
		const m: Meta = { ...(meta ?? { t: '', g: null, y: null, look: ['vhs', 'saver'], pal: ['#14100c', '#2b3a3a', '#5d7a72', '#a9bfb9', '#e9c46a', '#fbf7ec'], art: null, pics: [] }), ...(force.world ? { world: force.world } : {}), ...(force.v != null ? { v: force.v } : {}) };
		const [art, ...pics] = await Promise.all([m.art ? load(m.art) : Promise.resolve(null), ...m.pics.map(load)]);
		if (this.#loading !== key) return;
		const song = { key, a: a ?? stand(durationS || 240), meta: m, art, pics: pics.filter(Boolean) as HTMLImageElement[] };
		// the old song's picture stays up until the new one's world is wholly ready, then the set cuts over through static:
		// never a frame of anything in between
		const world = m.world && WORLDS[m.world] ? await this.#buildWorld(m.world, song).catch((e) => { console.warn('world', m.world, e); return null; }) : null;
		if (this.#loading !== key) return;
		const had = !!this.#song, old = document.createElement('canvas');
		if (had) { old.width = this.#pic.width; old.height = this.#pic.height; old.getContext('2d')!.drawImage(this.#pic, 0, 0); }
		const gone = this.#world; if (gone && gone !== world) for (const strip of Object.values(gone.anim)) for (const cv of strip) { cv.width = 0; cv.height = 0; }
		this.#song = song; this.#world = world; this.#worldKey = world ? key : ''; if (world) this.#short = world.def.short ?? 180;
		this.#state = {}; this.#secI = -1; this.#lookName = '';
		this.resize();
		if (had) { const pc = this.#prev.getContext('2d')!; pc.imageSmoothingEnabled = false; pc.drawImage(old, 0, 0, this.#prev.width, this.#prev.height); this.#tear = 1; }
		old.width = 0; old.height = 0;
	}
	async #buildWorld(id: string, song: { key: string; a: Analysis; meta: Meta }) {
		const key = song.key;
		const def = (await WORLDS[id]()).default, base = `/art/worlds/${id}/`;
		const img: Record<string, HTMLImageElement> = {}, anim: Record<string, HTMLCanvasElement[]> = {};
		await Promise.all([
			...Object.entries(def.img ?? {}).map(async ([n, f]) => { const i = await load(base + f); if (i) img[n] = i; }),
			...Object.entries(def.anim ?? {}).map(async ([n, [f, n0]]) => { let count = n0;
				const i = await load(base + f); if (!i) return;
				const w = count > 0 ? Math.floor(i.width / count) : -count; count = Math.max(1, Math.floor(i.width / w));
				anim[n] = Array.from({ length: count }, (_, k) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = i.height; cv.getContext('2d')?.drawImage(i, -k * w, 0); return cv; });
			}),
		]);
		const seed = (Math.random() * 1e9) | 0;
		let h = 2166136261; for (const ch of key) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
		const inst = def.create({ img, anim, meta: song.meta, a: song.a, pal: def.pal, seed, rand: rng(seed), variant: song.meta.v ?? ((h >>> 0) % 1000) });
		const table = lut(def.pal);
		// a world may colour the song its own way: same picture, each palette slot shown in another colour
		if (inst.pal) inst.pal.forEach((c, i) => { if (i < table.P.length) table.P[i] = hex(c); });
		return { id, def, lut: table, inst, anim };
	}
	/** The channels this song has: its world first if it has one, then the looks. */
	channels() { return [...(this.#world ? ['world'] : []), 'mix', ...LOOK_NAMES]; }
	get channel() { return this.#channel; }
	/** Turn the dial: one channel up (or to a given one). */
	turn(to?: number) {
		const n = this.channels().length; this.#channel = to ?? (this.#channel + 1) % n; this.#osd = 2.2;
		this.#prev.getContext('2d')!.drawImage(this.#pic, 0, 0); this.#tear = 1;
		this.#onChange?.(this.channels()[this.#channel]); this.resize();
	}
	onChannel(fn: (name: string) => void) { this.#onChange = fn; }
	resize() {
		const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.max(1, Math.round(innerWidth * dpr)), h = Math.max(1, Math.round(innerHeight * dpr));
		this.#out.width = w; this.#out.height = h;
		const ratio = w / h;
		const S = this.#onWorld() ? this.#short : SHORT;
		this.#pic.width = this.#prev.width = ratio >= 1 ? Math.round(S * ratio) : S;
		this.#pic.height = this.#prev.height = ratio >= 1 ? S : Math.round(S / ratio);
		this.#state = {};
	}
	#onWorld() { return !!this.#world && this.#channel === 0; }
	start() { const go = (now: number) => { this.#raf = requestAnimationFrame(go); this.#frame(now); }; this.#raf = requestAnimationFrame(go); }
	stop() {
		cancelAnimationFrame(this.#raf);
		// hand the memory back at once: phones cap canvas memory and graphics contexts, and reclaim them slowly
		if (this.#world) for (const strip of Object.values(this.#world.anim)) for (const cv of strip) { cv.width = 0; cv.height = 0; }
		this.#world = null; this.#song = null;
		this.#pic.width = this.#pic.height = this.#prev.width = this.#prev.height = 0;
		this.#gl?.getExtension('WEBGL_lose_context')?.loseContext(); this.#gl = null;
	}

	#frame(now: number) {
		const dt = Math.min(0.1, (now - (this.#last || now)) / 1000); this.#last = now;
		const W = this.#pic.width, H = this.#pic.height, c = this.#c;
		const song = this.#song;
		if (!song) { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); text(c, 'TUNING', W / 2, H / 2 - 3, (now / 400) % 2 < 1 ? '#a9bfb9' : '#5d7a72', 1, 0.5); this.#present(0.8, now); return; }
		const { t, playing } = this.#clock(), a = song.a;
		// where we are in the music
		const bi = after(a.b, t), b0 = a.b[bi - 1] ?? 0, b1 = a.b[bi] ?? b0 + 60 / (a.bpm || 120);
		const spb = Math.max(0.2, b1 - b0), beat = bi - 1 + Math.min(1, (t - b0) / spb);
		const kick = playing ? Math.pow(1 - Math.min(1, (t - b0) / spb), 2) : 0;
		const bar = (beat - a.bar) / 4, onBar = ((bi - 1 - a.bar) % 4 + 4) % 4 === 0;
		const barKick = onBar ? kick : 0;
		const e10 = t * 10, e = ((a.e[Math.floor(e10)] ?? 0) * (1 - (e10 % 1)) + (a.e[Math.floor(e10) + 1] ?? 0) * (e10 % 1)) / 99;
		this.#smoothE += ((playing ? e : 0.08) - this.#smoothE) * Math.min(1, dt * 6);
		const hi = after(a.h, t), lastHit = a.h[hi - 1] ?? -9, hit = playing ? Math.max(0, 1 - (t - lastHit) / 0.5) : 0;
		let si = a.s.findIndex(([s0, s1]) => t >= s0 && t < s1); if (si < 0) si = t >= a.d ? a.s.length - 1 : 0;
		const sec = a.s[si] ?? [0, a.d, 'verse', 50], kind = sec[2], chorus = kind === 'chorus' || kind === 'peak';
		// the arc: choruses, the run-up into each, the moment one lands, the last one
		const ch = a.s.map((s, i) => [s, i] as const).filter(([s]) => s[2] === 'chorus' || s[2] === 'peak');
		const chorusN = chorus ? ch.findIndex(([, i]) => i === si) : -1, next = ch.find(([s]) => s[0] > t);
		const runLen = spb * 8, runup = !chorus && next && next[0][0] - t < runLen ? 1 - (next[0][0] - t) / runLen : 0;
		const dropAge = chorus ? t - sec[0] : 99, sb0 = chorus ? after(a.b, sec[0]) : 0;
		const f: Frame = { t, dt, playing, beat, kick, bar, barKick, spb, bpm: a.bpm, energy: this.#smoothE, hit, kind, chorus, secI: si, secT: t - sec[0], secLen: sec[1] - sec[0], change: Math.max(0, 1 - (t - sec[0]) / 1.2), alt: kind === 'bridge',
			drop: chorus ? Math.max(0, 1 - dropAge / 2.5) : 0, dropAge, runup, finale: chorus && chorusN === ch.length - 1 && ch.length > 1, chorusN, chorusBeats: chorus ? Math.max(0, beat - sb0) : 0,
			level: (sec[3] ?? 50) / 99, progress: a.d ? Math.min(1, t / a.d) : 0, inBar: (((Math.floor(beat) - a.bar) % 4) + 4) % 4, d: a.d };
		const chName = this.channels()[this.#channel] ?? 'mix';
		if (chName === 'world' && this.#world) {
			const w = this.#world, post = (this.#post = freshPost());
			c.save(); c.imageSmoothingEnabled = false;
			// a fault in one frame of a world keeps what was drawn so far, and the next frame tries again
			try { w.inst.draw({ c, W, H, f, post, time: (now - this.#started) / 1000 }); } catch (e) { for (let k = 0; k < 32; k++) c.restore(); c.save(); if (!this.#warned) { this.#warned = true; console.warn('world', w.id, e); } }
			c.restore();
			if (post.shot !== this.#shot) { this.#shot = post.shot; document.documentElement.dataset.vizShot = post.shot ?? ''; }
			if (post.dither >= 0) this.#quantise(post.dither);
			this.#tearDraw(dt, now);
			this.#osdDraw(dt);
			this.#crt += (post.crt - this.#crt) * Math.min(1, dt * 3);
			this.#present(this.#crt, now, post);
			return;
		}
		// which look; a change of look tears across from the old picture
		const name = chName === 'mix' ? song.meta.look[chorus ? 1 : 0] : chName, look = LOOKS[name] ?? LOOKS.vhs;
		if (si !== this.#secI) {
			if (this.#secI >= 0 && name !== this.#lookName) { this.#prev.getContext('2d')!.drawImage(this.#pic, 0, 0); this.#tear = 1; }
			this.#secI = si;
		}
		this.#look = look; this.#lookName = name;
		const g: G = { c, W, H, f, meta: song.meta, pal: song.meta.pal, art: song.art, pics: song.pics, logo: this.#logo, s: (this.#state[name] ??= {}), time: (now - this.#started) / 1000 };
		c.save(); look.draw(g); c.restore();
		this.#tearDraw(dt, now);
		this.#osdDraw(dt);
		this.#crt += (look.crt - this.#crt) * Math.min(1, dt * 3);
		this.#present(this.#crt, now);
	}
	#quantise(spread: number) {
		const c = this.#c, W = this.#pic.width, H = this.#pic.height, { L, P } = this.#world!.lut;
		const d = c.getImageData(0, 0, W, H), p = d.data, k = spread * 255;
		for (let y = 0, i = 0; y < H; y++) {
			const row = (y & 3) * 4;
			for (let x = 0; x < W; x++, i += 4) {
				const o = (B4[row + (x & 3)] / 15 - 0.5) * k;
				const r = Math.min(31, Math.max(0, (p[i] + o) >> 3)), g = Math.min(31, Math.max(0, (p[i + 1] + o) >> 3)), b = Math.min(31, Math.max(0, (p[i + 2] + o) >> 3));
				const col = P[L[(r << 10) | (g << 5) | b]]; p[i] = col[0]; p[i + 1] = col[1]; p[i + 2] = col[2]; p[i + 3] = 255;
			}
		}
		c.putImageData(d, 0, 0);
	}
	#osdDraw(dt: number) {
		if (this.#osd <= 0) return;
		this.#osd -= dt;
		const names = this.channels(), n = this.#channel, label = `CH ${String(n + 1).padStart(2, '0')} ${names[n] === 'world' ? 'WORLD' : names[n] === 'mix' ? 'MIX' : names[n].toUpperCase()}`;
		const c = this.#c; c.save(); c.globalAlpha = Math.min(1, this.#osd * 2);
		text(c, label, 7, 7, '#000'); text(c, label, 6, 6, '#7dff7a'); c.restore();
	}
	#tearDraw(dt: number, now: number) {
		const c = this.#c, W = this.#pic.width, H = this.#pic.height;
		if (this.#tear > 0) {
			// the old picture holds in bands that slip sideways and fall away
			const p = this.#tear, band = 6;
			for (let y = 0; y < H; y += band) {
				const keep = Math.sin(y * 12.9898 + Math.floor(now / 60) * 78.233) * 43758.5453 % 1;
				if (Math.abs(keep) < p) c.drawImage(this.#prev, 0, y, W, band, Math.round((Math.abs(keep) - 0.5) * 24 * (1 - p)), y, W, band);
			}
			this.#tear = Math.max(0, p - dt / 0.45);
		}
	}

	#present(crt: number, now: number, post?: Post) {
		const gl = this.#gl;
		if (!gl || !this.#prog) { const o = this.#out.getContext('2d'); if (o) { o.imageSmoothingEnabled = false; o.drawImage(this.#pic, 0, 0, this.#out.width, this.#out.height); } return; }
		gl.viewport(0, 0, this.#out.width, this.#out.height);
		gl.bindTexture(gl.TEXTURE_2D, this.#tex);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.#pic);
		gl.uniform2f(this.#u.lres, this.#pic.width, this.#pic.height);
		gl.uniform2f(this.#u.ores, this.#out.width, this.#out.height);
		gl.uniform1f(this.#u.crt, crt);
		gl.uniform1f(this.#u.time, now / 1000);
		const P = post ?? freshPost(), fl = hex(P.flash[0]);
		gl.uniform3f(this.#u.wob, P.wobble[0], P.wobble[1], P.wobble[2] * now / 1000);
		gl.uniform4f(this.#u.flash, fl[0] / 255, fl[1] / 255, fl[2] / 255, P.flash[1]);
		gl.uniform3f(this.#u.fx, P.fade, P.zoom, P.invert);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
	}
	#setupGL() {
		const gl = this.#gl!;
		const vs = `attribute vec2 p; varying vec2 v; void main(){ v = p * 0.5 + 0.5; v.y = 1.0 - v.y; gl_Position = vec4(p, 0.0, 1.0); }`;
		const fs = `precision mediump float;
varying vec2 v; uniform sampler2D tex; uniform vec2 lres, ores; uniform float crt, time; uniform vec3 wob, fx; uniform vec4 flash;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 at(vec2 uv){ return texture2D(tex, uv).rgb; }
void main(){
	vec2 c = v * 2.0 - 1.0;
	float k = 0.045 * crt;
	c = c * (1.0 + k * dot(c, c)) / (1.0 + 2.0 * k);
	vec2 uv = (c / fx.y) * 0.5 + 0.5;
	uv.x += wob.x / lres.x * sin(uv.y * wob.y * 6.2832 + wob.z);
	if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
	vec2 px = 1.0 / lres;
	float ca = 0.45 * crt * px.x;
	vec3 col = vec3(at(uv + vec2(ca, 0.0)).r, at(uv).g, at(uv - vec2(ca, 0.0)).b);
	vec3 glow = (at(uv + vec2(px.x * 1.5, 0.0)) + at(uv - vec2(px.x * 1.5, 0.0)) + at(uv + vec2(0.0, px.y * 1.5)) + at(uv - vec2(0.0, px.y * 1.5))) * 0.25;
	col += glow * glow * 0.35 * crt;
	float row = fract(uv.y * lres.y);
	col *= mix(1.0, 0.72 + 0.28 * sin(row * 3.14159), crt * 0.85);
	float m = mod(gl_FragCoord.x, 3.0);
	col *= 1.0 - 0.07 * crt + 0.07 * crt * vec3(step(m, 1.0), step(1.0, m) * step(m, 2.0), step(2.0, m)) * 1.5;
	col *= 1.0 - 0.32 * crt * pow(dot(c, c) * 0.5, 1.4);
	col += 0.035 * crt * smoothstep(0.08, 0.0, abs(fract(uv.y - time * 0.07) - 0.5));
	col += (h(gl_FragCoord.xy + fract(time) * 100.0) - 0.5) * 0.05 * crt;
	col = mix(col, 1.0 - col, fx.z);
	col = col * (1.0 - flash.a) + flash.rgb * flash.a;
	col *= 1.0 - fx.x;
	vec2 q = abs(c);
	float corner = 1.0 - smoothstep(0.975, 1.0, max(q.x, q.y)) * step(0.05, crt);
	gl_FragColor = vec4(col * corner, 1.0);
}`;
		const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
		const a = sh(gl.VERTEX_SHADER, vs), b = sh(gl.FRAGMENT_SHADER, fs);
		if (!a || !b) { this.#gl = null; return; }
		const p = gl.createProgram()!; gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p);
		if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { this.#gl = null; return; }
		gl.useProgram(p); this.#prog = p;
		const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
		const loc = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
		this.#tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.#tex);
		for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
		for (const n of ['lres', 'ores', 'crt', 'time', 'wob', 'fx', 'flash']) this.#u[n] = gl.getUniformLocation(p, n);
	}
}
