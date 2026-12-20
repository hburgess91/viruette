import { featured, photo, releases, upcomingShows } from '#lib/server/archive.ts';
import { when } from '#lib/format.ts';

export const load = () => {
	const next = upcomingShows()[0];
	return {
		featured: featured(),
		nextShow: next ? { href: `/shows/${next.uid}`, when: when(next.localDate), where: next.venue?.title ?? '' } : null,
		releases: releases().slice(0, 4).map((r) => ({ href: `/releases/${r.slug}`, title: r.title as string, kind: r.releaseType as string, issued: when(r.issued), art: photo(r.artwork), fixture: !!r.fixture }))
	};
};
