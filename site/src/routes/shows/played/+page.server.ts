import { all, get, setOf } from '#lib/server/archive.ts';
import { when } from '#lib/format.ts';

// Every song in a known setlist, against every show that has one, oldest show first.
export const load = () => {
	const shows = all('shows')
		.map((s) => ({ s, set: setOf(s.uid).filter((i) => i.playedStatus === 'played') }))
		.filter((x) => x.set.length)
		.sort((a, b) => (a.s.localDate?.value ?? '').localeCompare(b.s.localDate?.value ?? ''));
	const cols = shows.map(({ s }) => ({ href: `/shows/${s.uid}`, when: when(s.localDate), year: ((s.localDate?.value ?? '') as string).slice(0, 4), venue: (get(s.venue?.uid)?.name ?? s.venue?.title ?? '') as string }));
	const rows = new Map<string, { title: string; href: string | null; cover: string | null; on: number[] }>();
	shows.forEach(({ set }, c) => {
		for (const i of set) {
			const w = get(i.work?.uid);
			const key = w ? w.uid : 'cover:' + (i.displayAlias ?? '').toLowerCase();
			if (!w && !i.displayAlias) continue;
			const r = rows.get(key) ?? { title: (w?.title ?? i.displayAlias) as string, href: w ? `/songs/${w.slug}` : null, cover: i.coverAct ? ((get(i.coverAct.uid)?.title ?? i.coverAct.title) as string) : null, on: [] };
			if (!r.on.includes(c)) r.on.push(c);
			rows.set(key, r);
		}
	});
	const list = [...rows.values()].sort((a, b) => b.on.length - a.on.length || a.on[0] - b.on[0]);
	const years = cols.reduce<{ year: string; span: number }[]>((acc, c) => { const l = acc.at(-1); if (l && l.year === c.year) l.span++; else acc.push({ year: c.year, span: 1 }); return acc; }, []);
	return { cols, rows: list, years, played: all('shows').filter((s) => s.status === 'played').length };
};
