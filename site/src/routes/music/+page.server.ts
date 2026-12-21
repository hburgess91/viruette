import { listenLinks, photo, releases, tracksOf } from '#lib/server/archive.ts';
import { recordRun, recordShelf } from '#lib/server/cuttingRoom.ts';
import { when } from '#lib/format.ts';
export const load = () => {
	const shelves = recordShelf();
	const list = releases().map((r) => {
		const href = `/releases/${r.slug}`, shelf = shelves.find((x) => x.release.href === href);
		return {
			href, title: r.title as string, kind: r.releaseType as string, issued: when(r.issued), year: String(r.issued?.value ?? '').slice(0, 4), tracks: tracksOf(r.uid).length,
			art: photo(r.artwork), fixture: !!r.fixture,
			listen: listenLinks(r), run: recordRun(r),
			demos: shelf?.songs.length ? { key: shelf.release.single ? 'singles' : shelf.release.key, run: shelf.songs.map((s) => s.lead.play) } : null
		};
	});
	const og = list[0] ? { title: 'Music / Viruette', description: `Latest: ${list[0].title}`, image: `/media/og/${list[0].href.split('/').pop()}.png` } : undefined;
	return { og, lead: list[0] ?? null, rest: list.slice(1) };
};
