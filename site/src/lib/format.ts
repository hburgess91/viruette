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

/** Both sizes of a picture for `srcset`, so a phone takes the small copy and a large screen the full one. */
export const srcsetOf = (a: { url: string; thumb?: string; width?: number } | null | undefined) =>
	a ? (a.thumb && a.thumb !== a.url ? `${a.thumb} 480w, ${a.url} ${a.width ?? 1600}w` : undefined) : undefined;

/** The band's merch: the Bandcamp shop's merch page, from their Bandcamp link (null without one). */
export const merchUrl = (links: { service: string; url: string }[]) => { const b = links.find((l) => l.service === 'bandcamp'); return b ? b.url.replace(/\/+$/, '') + '/merch' : null; };

/** Structured data for search engines, as a script tag, with `<` escaped so nothing in it can close the tag. */
export const ldJson = (o: object) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

/** A record's title reduced for matching across services: no featured artists, edition words, case or punctuation. */
export const titleKey = (t: string) => t.toLowerCase().replace(/\s*[([](feat|with|ft)\.?[^)\]]*[)\]]/g, '').replace(/ - (single|ep)$/, '').replace(/[^a-z0-9]+/g, '');
