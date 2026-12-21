import { error } from '@sveltejs/kit';
import { all, bySlug, creditGroup, get, href, linksOf, lyricsOf, photo, playable, tracksOf, worksOf } from '#lib/server/archive.ts';
import { clock, when } from '#lib/format.ts';

export const entries = () => all('releases').map((r) => ({ slug: r.slug as string }));
export const load = ({ params }) => {
	const r = bySlug('releases', params.slug);
	if (!r) error(404, 'No such release');
	const tracks = tracksOf(r.uid).map((t) => {
		const rec = get(t.recording?.uid), work = rec ? worksOf(rec.uid)[0] : undefined;
		return { n: t.position as number, side: t.side ?? null, title: t.displayTitle as string, length: rec?.durationS ? clock(rec.durationS) : '', href: rec ? `/recordings/${rec.uid}` : null,
			play: playable(rec), song: work ? { href: href(work), words: lyricsOf(work.uid).some((l) => l.body) } : null };
	});
	return { slug: params.slug, title: r.title as string, kind: r.releaseType as string, issued: when(r.issued), label: r.label ?? null, by: r.act?.title ?? null, notes: r.notesPublic ?? null, fixture: !!r.fixture,
		art: photo(r.artwork), tracks, queue: tracks.map((t) => t.play).filter((p) => p !== null), credits: creditGroup(r.uid),
		links: linksOf(r.uid).filter((l) => l.linkStatus !== 'dead').map((l) => ({ text: l.linkText as string, url: l.canonicalUrl as string })),
		press: all('press').filter((p) => p.about?.some((a: { uid: string }) => a.uid === r.uid)).map((p) => ({ title: p.title as string, outlet: p.outlet ?? '', url: p.url ?? null, summary: p.originalSummary ?? '' })) };
};
