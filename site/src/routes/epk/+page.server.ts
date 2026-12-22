import { all, desk } from '#lib/server/archive.ts';
import { when } from '#lib/format.ts';

// newest year first, undated last
const byYear = <T extends { year: string }>(items: T[]) => { const m = new Map<string, T[]>(); for (const i of items) m.set(i.year, [...(m.get(i.year) ?? []), i]); return [...m].map(([year, items]) => ({ year, items })); };

export const load = () => ({
	// the band's bio, in their own words (front desk)
	bio: (desk?.bioShort ?? null) as string | null,
	// press is the archive of coverage: everything written about the band, newest first
		// award nominations sit apart from the coverage
		awards: all('press').filter((p) => p.type === 'award').sort((a, b) => (b.published?.value ?? '').localeCompare(a.published?.value ?? '')).map((p) => ({ title: (p.title as string).replace(/^Nominated:\s*/, ''), honour: !/^Nominated:/.test(p.title as string), outlet: (p.outlet ?? '') as string, year: String(p.published?.value ?? '').slice(0, 4), fixture: !!p.fixture })),
		coverage: byYear(all('press').filter((p) => p.type !== 'award').sort((a, b) => (b.published?.value ?? '').localeCompare(a.published?.value ?? '')).map((p) => ({ title: p.title as string, outlet: p.outlet as string, url: (p.url ?? null) as string | null, date: when(p.published), year: String(p.published?.value ?? '').slice(0, 4) || 'Undated', fixture: !!p.fixture })))
});
