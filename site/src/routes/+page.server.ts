import { get, linksOf, photo, releases, upcomingShows } from '#lib/server/archive.ts';
import { counts, meta as floor } from '#lib/server/cuttingRoom.ts';
import { when } from '#lib/format.ts';

const KIND: Record<string, string> = { album: 'Album', ep: 'EP', single: 'Single', live: 'Live', compilation: 'Compilation' };
const card = (r: Record<string, any>) => ({ href: `/releases/${r.slug}`, title: r.title as string, kind: KIND[r.releaseType] ?? 'Release', issued: when(r.issued), year: String(r.issued?.value ?? '').slice(0, 4), art: photo(r.artwork), fixture: !!r.fixture });

export const load = () => {
	const [latest, ...rest] = releases();
	return {
		latest: latest ? { ...card(latest), links: linksOf(latest.uid).filter((l) => l.linkStatus !== 'dead').map((l) => ({ text: l.linkText as string, url: l.canonicalUrl as string })) } : null,
		shows: upcomingShows().slice(0, 3).map((s) => { const v = get(s.venue?.uid); return { href: `/shows/${s.uid}`, when: when(s.localDate), where: [v?.name ?? s.venue?.title ?? s.title, v?.city].filter(Boolean).join(', ') }; }),
		floor: floor.recordings ? { ...counts(), recordings: floor.recordings as number } : null,
		more: rest.slice(0, 6).map(card)
	};
};
