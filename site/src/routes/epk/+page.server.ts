import { all, bandLinks, desk, featured, get, photo, releases, upcomingShows } from '#lib/server/archive.ts';
import { when } from '#lib/format.ts';

// newest year first, undated last
const byYear = <T extends { year: string }>(items: T[]) => { const m = new Map<string, T[]>(); for (const i of items) m.set(i.year, [...(m.get(i.year) ?? []), i]); return [...m].map(([year, items]) => ({ year, items })); };

export const load = () => {
	const home = get(desk?.homeAct?.uid), latest = releases()[0];
	return {
		fixture: !!desk?.fixture, name: (home?.displayName ?? 'Viruette') as string,
		short: (desk?.bioShort ?? null) as string | null, long: (desk?.bioLong ?? null) as string | null,
		booking: (desk?.bookingContact ?? null) as string | null, press: (desk?.pressContact ?? null) as string | null,
		links: ((desk?.links ?? []) as { label: string; url: string }[]),
		elsewhere: bandLinks(),
		featured: featured(),
		latest: latest ? { href: `/releases/${latest.slug}`, title: latest.title as string, issued: when(latest.issued) } : null,
		// only frames cleared for press reuse are offered here
		photos: all('photos').filter((p) => p.pressOk && p.image).map((p) => ({ ...photo(p as any)!, file: `viruette-${p.slug ?? p.uid}.${String(p.image.url).split('.').pop()}` })),
		quotes: all('press').filter((p) => p.excerptIfApproved).sort((a, b) => (b.published?.value ?? '').localeCompare(a.published?.value ?? '')).map((p) => ({ text: p.excerptIfApproved as string, outlet: p.outlet as string, url: (p.url ?? null) as string | null, date: when(p.published) })),
		coverage: byYear(all('press').filter((p) => !p.excerptIfApproved).sort((a, b) => (b.published?.value ?? '').localeCompare(a.published?.value ?? '')).map((p) => ({ title: p.title as string, outlet: p.outlet as string, url: (p.url ?? null) as string | null, date: when(p.published), year: String(p.published?.value ?? '').slice(0, 4) || 'Undated', fixture: !!p.fixture }))),
		shows: upcomingShows().slice(0, 5).map((s) => ({ href: `/shows/${s.uid}`, when: when(s.localDate), where: (get(s.venue?.uid)?.name ?? s.venue?.title ?? '') as string }))
	};
};
