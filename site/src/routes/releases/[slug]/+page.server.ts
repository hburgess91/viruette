import { recordShelf } from '#lib/server/cuttingRoom.ts';
import { error } from '@sveltejs/kit';
import { releases, all, bySlug, creditGroup, get, href, listenLinks, lyricsOf, photo, playable, tracksOf, worksOf } from '#lib/server/archive.ts';
import { clock, when } from '#lib/format.ts';
import { trackItem as released } from '#lib/server/cuttingRoom.ts';

export const entries = () => all('releases').map((r) => ({ slug: r.slug as string }));
export const load = ({ params }) => {
	const r = bySlug('releases', params.slug);
	if (!r) error(404, 'No such release');
	const tracks = tracksOf(r.uid).map((t) => {
		const rec = get(t.recording?.uid), work = rec ? worksOf(rec.uid)[0] : undefined;
		return { n: t.position as number, side: t.side ?? null, title: t.displayTitle as string, length: rec?.durationS ? clock(rec.durationS) : '', href: rec ? `/recordings/${rec.uid}` : null,
			play: released(rec, r.title as string), song: work ? { href: href(work), words: lyricsOf(work.uid).some((l) => l.body) } : null };
	});
	const og = { title: `${r.title} / Viruette`, description: [r.releaseType === 'ep' ? 'EP' : r.releaseType === 'album' ? 'Album' : 'Single', when(r.issued)].filter(Boolean).join(', '), image: `/media/og/${r.slug}.png` };
	return { og, iso: ((r.issued?.value ?? '') as string) || null, slug: params.slug, title: r.title as string, kind: r.releaseType as string, issued: when(r.issued), label: r.label ?? null, by: r.act?.title ?? null, notes: r.notesPublic ?? null, fixture: !!r.fixture,
		art: photo(r.artwork), tracks, queue: tracks.map((t) => t.play).filter((p) => p !== null), credits: creditGroup(r.uid),
		links: listenLinks(r), demos: recordShelf().find((x) => x.release.href === `/releases/${r.slug}`)?.songs ?? [],
		// every record, for the strip of sleeves along the top: newest first, as on Listen
		crate: releases().map((x) => { const a = photo(x.artwork); return { href: `/releases/${x.slug}`, title: x.title as string, art: a?.thumb ?? a?.url ?? null, here: x.uid === r.uid }; }),
		press: all('press').filter((p) => p.about?.some((a: { uid: string }) => a.uid === r.uid)).map((p) => ({ title: p.title as string, outlet: p.outlet ?? '', url: p.url ?? null, summary: p.originalSummary ?? '' })) };
};
