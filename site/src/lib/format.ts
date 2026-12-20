// Dates are printed only as precisely as they are known.
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export interface When { value?: string; end?: string; precision?: string }

function plain(v: string, upTo: 'year' | 'month' | 'day') {
	const [y, m, d] = v.slice(0, 10).split('-');
	if (upTo === 'year' || !m) return y;
	if (upTo === 'month' || !d) return `${MONTHS[+m - 1]} ${y}`;
	return `${+d} ${MONTHS[+m - 1]} ${y}`;
}
export function when(w?: When | null): string {
	if (!w?.value) return 'Date unknown';
	const natural = w.value.length >= 10 ? 'day' : w.value.length >= 7 ? 'month' : 'year';
	switch (w.precision) {
		case 'year': return plain(w.value, 'year');
		case 'month': return plain(w.value, natural === 'year' ? 'year' : 'month');
		case 'approximate': return `About ${plain(w.value, natural)}`;
		case 'range': return w.end ? `${plain(w.value, natural)} to ${plain(w.end, w.end.length >= 10 ? 'day' : w.end.length >= 7 ? 'month' : 'year')}` : `From ${plain(w.value, natural)}`;
		default: return plain(w.value, natural);
	}
}
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const sentence = (s: string) => s.replace(/[-_]/g, ' ').replace(/^./, (c) => c.toUpperCase());
