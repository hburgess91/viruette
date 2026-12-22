// The visualizer: a small picture (about 150 pixels on its short side) drawn each frame by one of the looks,
// then shown full screen through a CRT pass. What moves it was worked out ahead of time from the recording itself
// (tools/analyse_songs.py): its beats, where its choruses fall, and how loud it is from moment to moment.
// Verses and choruses each have their own look; when one gives way to the other the picture tears across like tape.
import { LOOKS, type Look } from './looks.ts';
import { text } from './font.ts';

export interface Analysis { d: number; bpm: number; bar: number; b: number[]; s: [number, number, string, number][]; e: number[]; h: number[] }
export interface Meta { t: string; g: string | null; y: string | null; look: [string, string]; pal: string[]; art: string | null; pics: string[] }
export interface Frame {
	t: number; dt: number; playing: boolean;
	beat: number; kick: number; bar: number; barKick: number; spb: number; bpm: number;
	energy: number; hit: number;
	kind: string; chorus: boolean; secI: number; secT: number; secLen: number; change: number; alt: boolean;
}
export interface G {
	c: CanvasRenderingContext2D; W: number; H: number; f: Frame; meta: Meta; pal: string[];
	art: HTMLImageElement | null; pics: HTMLImageElement[]; logo: HTMLImageElement | null;
	s: Record<string, any>; // the look's own memory, kept while the song lasts
	time: number; // seconds since the screen opened, for things that drift whether or not the song plays
}

const SHORT = 150;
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
	#out: HTMLCanvasElement; #pic = document.createElement('canvas'); #prev = document.createElement('canvas');
	#c = this.#pic.getContext('2d', { willReadFrequently: true })!;
	#gl: WebGLRenderingContext | null = null; #prog: WebGLProgram | null = null; #tex: WebGLTexture | null = null; #u: Record<string, WebGLUniformLocation | null> = {};
	#raf = 0; #started = performance.now(); #last = 0;
	#song: { key: string; a: Analysis; meta: Meta; art: HTMLImageElement | null; pics: HTMLImageElement[] } | null = null;
	#loading = '';
	#logo: HTMLImageElement | null = null;
	#look: Look | null = null; #lookName = ''; #state: Record<string, Record<string, any>> = {};
	#tear = 0; #secI = -1; #smoothE = 0; #crt = 0.6;
	#clock: () => { t: number; playing: boolean };
	constructor(out: HTMLCanvasElement, clock: () => { t: number; playing: boolean }) {
		this.#out = out; this.#clock = clock;
		this.#gl = out.getContext('webgl', { antialias: false, premultipliedAlpha: false }) as WebGLRenderingContext | null;
		if (this.#gl) this.#setupGL();
		load('/art/logo/logo_small.png').then((i) => (this.#logo = i));
		this.resize();
	}
	/** Load what a recording needs; the url's file name is its key. */
	async song(url: string, durationS: number) {
		const key = url.split('/').pop()!.replace(/\.[a-z0-9]+$/i, '');
		if (this.#song?.key === key || this.#loading === key) return;
		this.#loading = key;
		const [a, meta] = await Promise.all([analysisFor(key), metaFor(key)]);
		const m: Meta = meta ?? { t: '', g: null, y: null, look: ['vhs', 'saver'], pal: ['#14100c', '#2b3a3a', '#5d7a72', '#a9bfb9', '#e9c46a', '#fbf7ec'], art: null, pics: [] };
		const [art, ...pics] = await Promise.all([m.art ? load(m.art) : Promise.resolve(null), ...m.pics.map(load)]);
		if (this.#loading !== key) return;
		this.#song = { key, a: a ?? stand(durationS || 240), meta: m, art, pics: pics.filter(Boolean) as HTMLImageElement[] };
		this.#state = {}; this.#secI = -1; this.#lookName = '';
	}
	resize() {
		const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.max(1, Math.round(innerWidth * dpr)), h = Math.max(1, Math.round(innerHeight * dpr));
		this.#out.width = w; this.#out.height = h;
		const ratio = w / h;
		this.#pic.width = this.#prev.width = ratio >= 1 ? Math.round(SHORT * ratio) : SHORT;
		this.#pic.height = this.#prev.height = ratio >= 1 ? SHORT : Math.round(SHORT / ratio);
		this.#state = {};
	}
	start() { const go = (now: number) => { this.#raf = requestAnimationFrame(go); this.#frame(now); }; this.#raf = requestAnimationFrame(go); }
	stop() { cancelAnimationFrame(this.#raf); }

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
		const f: Frame = { t, dt, playing, beat, kick, bar, barKick, spb, bpm: a.bpm, energy: this.#smoothE, hit, kind, chorus, secI: si, secT: t - sec[0], secLen: sec[1] - sec[0], change: Math.max(0, 1 - (t - sec[0]) / 1.2), alt: kind === 'bridge' };
		// which look; a change of look tears across from the old picture
		const name = song.meta.look[chorus ? 1 : 0], look = LOOKS[name] ?? LOOKS.vhs;
		if (si !== this.#secI) {
			if (this.#secI >= 0 && name !== this.#lookName) { this.#prev.getContext('2d')!.drawImage(this.#pic, 0, 0); this.#tear = 1; }
			this.#secI = si;
		}
		this.#look = look; this.#lookName = name;
		const g: G = { c, W, H, f, meta: song.meta, pal: song.meta.pal, art: song.art, pics: song.pics, logo: this.#logo, s: (this.#state[name] ??= {}), time: (now - this.#started) / 1000 };
		c.save(); look.draw(g); c.restore();
		if (this.#tear > 0) {
			// the old picture holds in bands that slip sideways and fall away
			const p = this.#tear, band = 6;
			for (let y = 0; y < H; y += band) {
				const keep = Math.sin(y * 12.9898 + Math.floor(now / 60) * 78.233) * 43758.5453 % 1;
				if (Math.abs(keep) < p) c.drawImage(this.#prev, 0, y, W, band, Math.round((Math.abs(keep) - 0.5) * 24 * (1 - p)), y, W, band);
			}
			this.#tear = Math.max(0, p - dt / 0.45);
		}
		this.#crt += (look.crt - this.#crt) * Math.min(1, dt * 3);
		this.#present(this.#crt, now);
	}

	#present(crt: number, now: number) {
		const gl = this.#gl;
		if (!gl || !this.#prog) { const o = this.#out.getContext('2d'); if (o) { o.imageSmoothingEnabled = false; o.drawImage(this.#pic, 0, 0, this.#out.width, this.#out.height); } return; }
		gl.viewport(0, 0, this.#out.width, this.#out.height);
		gl.bindTexture(gl.TEXTURE_2D, this.#tex);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.#pic);
		gl.uniform2f(this.#u.lres, this.#pic.width, this.#pic.height);
		gl.uniform2f(this.#u.ores, this.#out.width, this.#out.height);
		gl.uniform1f(this.#u.crt, crt);
		gl.uniform1f(this.#u.time, now / 1000);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
	}
	#setupGL() {
		const gl = this.#gl!;
		const vs = `attribute vec2 p; varying vec2 v; void main(){ v = p * 0.5 + 0.5; v.y = 1.0 - v.y; gl_Position = vec4(p, 0.0, 1.0); }`;
		const fs = `precision mediump float;
varying vec2 v; uniform sampler2D tex; uniform vec2 lres, ores; uniform float crt, time;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 at(vec2 uv){ return texture2D(tex, uv).rgb; }
void main(){
	vec2 c = v * 2.0 - 1.0;
	float k = 0.045 * crt;
	c = c * (1.0 + k * dot(c, c)) / (1.0 + 2.0 * k);
	vec2 uv = c * 0.5 + 0.5;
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
		for (const n of ['lres', 'ores', 'crt', 'time']) this.#u[n] = gl.getUniformLocation(p, n);
	}
}
