// What a world is: its palette, its pictures, and a draw() that paints one frame of it.
import type { Analysis, Frame, Meta } from './engine.ts';
import type { Frames, Img } from './kit.ts';

export interface Post {
	/** the name of the place or camera set-up being drawn this frame, e.g. 'laundromat' or 'street-wide': a new name is a cut. Read by tools/world_film.cjs */
	shot?: string;
	/** hold the frame to the world's palette, with an ordered dither of this strength (0 = none) */
	dither: number;
	/** rows slide sideways: [amplitude in pixels, waves per screen, speed] */
	wobble: [number, number, number];
	/** 0..1 to black */
	fade: number;
	/** a colour added over everything, 0..1 */
	flash: [string, number];
	/** zoom about the middle, 1 = none */
	zoom: number;
	/** 0..1 photographic negative */
	invert: number;
	/** how much CRT, 0..1 */
	crt: number;
}
export interface WG { c: CanvasRenderingContext2D; W: number; H: number; f: Frame; post: Post; time: number }
export interface Ctx {
	img: Record<string, Img>; anim: Record<string, Frames>;
	meta: Meta; a: Analysis; pal: string[];
	/** fresh for every play: extras and small choices may change between listens */ seed: number; rand: () => number;
	/** fixed for the song, 0..999: picks the song's own version of the world (weather, time, colours, choreography) */ variant: number;
}
export interface WorldDef {
	id: string;
	/** dark to light, then accents; every pixel ends on one of these */
	pal: string[];
	/** pixels on the short side of the picture */
	short?: number;
	/** single pictures: name -> file in /art/worlds/<id>/ */
	img?: Record<string, string>;
	/** strips of frames side by side: name -> [file, frame count] (or [file, -frame width] when the count varies) */
	anim?: Record<string, [string, number]>;
	/** pal: the song's own colours for the world's palette slots, same order (optional) */
	create(ctx: Ctx): { draw(g: WG): void; pal?: string[] };
}
