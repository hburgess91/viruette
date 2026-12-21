import { all, get, upcomingShows } from '#lib/server/archive.ts';
import { sentence, when } from '#lib/format.ts';
const row = (s: Record<string, any>) => { const v = get(s.venue?.uid); return { year: ((s.localDate?.value ?? '') as string).slice(0, 4) || 'Undated', href: `/shows/${s.uid}`, when: when(s.localDate), venue: (v?.name ?? s.venue?.title ?? s.title) as string, place: [v?.city, v?.region].filter(Boolean).join(', '), status: s.status === 'played' || s.status === 'announced' ? '' : sentence(s.status), tickets: (s.status === 'announced' && s.ticketsUrl) || null, fixture: !!s.fixture }; };
export const load = () => {
	const coming = upcomingShows(), ids = new Set(coming.map((s) => s.uid));
	return { coming: coming.map(row), past: all('shows').filter((s) => !ids.has(s.uid)).sort((a, b) => (b.localDate?.value ?? '').localeCompare(a.localDate?.value ?? '')).map(row) };
};
