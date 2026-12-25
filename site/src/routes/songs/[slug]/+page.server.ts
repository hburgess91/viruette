import { error } from '@sveltejs/kit';
import { adHub, all, bySlug, songStreams, creditGroup, href, lyricsOf, playable, recordingsOf, relationsOf, releasesOf, showsWith } from '#lib/server/archive.ts';
import { sentence, when } from '#lib/format.ts';

export const entries = () => all('works').map((w) => ({ slug: w.slug as string }));
export const load = ({ params }) => {
	const w = bySlug('works', params.slug);
	if (!w) error(404, 'No such song');
	const shows = showsWith(w.uid).filter((s) => s.status === 'played');
	return {
		title: w.title as string, slug: w.slug as string, streams: songStreams(w.uid), hub: adHub(w.uid),
		credits: [...creditGroup(w.uid), ...recordingsOf(w.uid).flatMap((r) => { const on = releasesOf(r.uid)[0]?.release; return creditGroup(r.uid, on ? `On ${on.title}` : (r.displayTitle as string), `/recordings/${r.uid}`); })], hasWords: lyricsOf(w.uid).some((l) => l.body), fixture: !!w.fixture, summary: w.summaryPublic ?? null, story: w.story ?? null,
		facts: [w.origin === 'cover' ? `Cover${w.originalAct ? ` of ${w.originalAct.title}` : ''}` : null, w.keyText ?? null, w.meterText ?? null, w.tuning ?? null, w.outcome === 'abandoned' ? 'Abandoned' : null].filter(Boolean) as string[],
		words: lyricsOf(w.uid).filter((l) => l.body).map((l) => ({ body: l.body as string, dated: l.dated?.value ? when(l.dated) : null, lang: (l.language ?? 'en') as string })),
		takes: recordingsOf(w.uid).map((r) => ({ href: `/recordings/${r.uid}`, title: r.displayTitle as string, stage: (r.issued && releasesOf(r.uid)[0]?.release.title) || sentence(r.stage), when: r.recorded?.value ? when(r.recorded) : '', play: playable(r) })),
		// only what is documented: never "first performance"
		shows: shows.map((s) => ({ href: `/shows/${s.uid}`, title: s.title as string })), earliest: shows[0] ? when(shows[0].localDate) : null,
		links: relationsOf(w.uid).map((r) => ({ phrase: r.phrase, title: r.other.title, href: href(r.other), reason: r.reason }))
	};
};
