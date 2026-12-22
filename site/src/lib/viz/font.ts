// A 5 by 7 bitmap face, so words on the screens are drawn in whole pixels like the rest of the picture.
// Each glyph is seven rows of five bits, the left pixel the highest bit.
const RAW: Record<string, string> = {
	A: '14,17,17,31,17,17,17', B: '30,17,17,30,17,17,30', C: '14,17,16,16,16,17,14', D: '30,17,17,17,17,17,30',
	E: '31,16,16,30,16,16,31', F: '31,16,16,30,16,16,16', G: '14,17,16,23,17,17,15', H: '17,17,17,31,17,17,17',
	I: '14,4,4,4,4,4,14', J: '7,2,2,2,2,18,12', K: '17,18,20,24,20,18,17', L: '16,16,16,16,16,16,31',
	M: '17,27,21,21,17,17,17', N: '17,17,25,21,19,17,17', O: '14,17,17,17,17,17,14', P: '30,17,17,30,16,16,16',
	Q: '14,17,17,17,21,18,13', R: '30,17,17,30,20,18,17', S: '15,16,16,14,1,1,30', T: '31,4,4,4,4,4,4',
	U: '17,17,17,17,17,17,14', V: '17,17,17,17,17,10,4', W: '17,17,17,21,21,21,10', X: '17,17,10,4,10,17,17',
	Y: '17,17,10,4,4,4,4', Z: '31,1,2,4,8,16,31',
	'0': '14,17,19,21,25,17,14', '1': '4,12,4,4,4,4,14', '2': '14,17,1,2,4,8,31', '3': '31,2,4,2,1,17,14',
	'4': '2,6,10,18,31,2,2', '5': '31,16,30,1,1,17,14', '6': '6,8,16,30,17,17,14', '7': '31,1,2,4,8,8,8',
	'8': '14,17,17,14,17,17,14', '9': '14,17,17,15,1,2,12',
	':': '0,12,12,0,12,12,0', '.': '0,0,0,0,0,12,12', ',': '0,0,0,0,12,4,8', '-': '0,0,0,31,0,0,0',
	'/': '1,2,2,4,8,8,16', '!': '4,4,4,4,4,0,4', '?': '14,17,1,2,4,0,4', "'": '4,4,8,0,0,0,0',
	'(': '2,4,8,8,8,4,2', ')': '8,4,2,2,2,4,8', '&': '12,18,20,8,21,18,13', '+': '0,4,4,31,4,4,0',
	'>': '16,24,28,30,28,24,16', '<': '1,3,7,15,7,3,1', '*': '0,14,31,31,31,14,0', '=': '0,0,31,0,31,0,0', ' ': '0,0,0,0,0,0,0',
	'|': '31,31,31,31,31,31,31', '_': '0,0,0,0,0,0,31',
};
const GLYPH: Record<string, number[]> = Object.fromEntries(Object.entries(RAW).map(([k, v]) => [k, v.split(',').map(Number)]));
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'").replace(/[“”]/g, "'").toUpperCase();
/** Width in pixels of a line of text at a scale. */
export const textWidth = (s: string, k = 1) => plain(s).length * 6 * k - k;
/** Draw text in whole pixels; `align` 0 left, 0.5 centre, 1 right. */
export function text(c: CanvasRenderingContext2D, s: string, x: number, y: number, colour: string, k = 1, align = 0) {
	const str = plain(s);
	let px = Math.round(x - textWidth(str, k) * align);
	c.fillStyle = colour;
	for (const ch of str) {
		const g = GLYPH[ch] ?? GLYPH['?'];
		for (let r = 0; r < 7; r++) { const row = g[r]; if (!row) continue; for (let b = 0; b < 5; b++) if (row & (16 >> b)) c.fillRect(px + b * k, Math.round(y) + r * k, k, k); }
		px += 6 * k;
	}
}
/** One glyph's pixels, for looks that place letters one by one. */
export const glyph = (ch: string) => GLYPH[plain(ch)] ?? GLYPH['?'];
