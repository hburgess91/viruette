import { linksOf, photo, releases, tracksOf } from '#lib/server/archive.ts';
import { recordShelf } from '#lib/server/cuttingRoom.ts';
import { when } from '#lib/format.ts';
const SERVICE: Record<string, string> = { bandcamp: 'Bandcamp', 'apple-music': 'Apple Music', spotify: 'Spotify', youtube: 'YouTube' };
export const load = () => {
	const shelves = recordShelf();
	const list = releases().map((r) => {
		const href = `/releases/${r.slug}`, shelf = shelves.find((x) => x.release.href === href);
		return {
			href, title: r.title as string, kind: r.releaseType as string, issued: when(r.issued), year: String(r.issued?.value ?? '').slice(0, 4), tracks: tracksOf(r.uid).length,
			art: photo(r.artwork), fixture: !!r.fixture,
			listen: linksOf(r.uid).filter((l) => l.linkStatus !== 'dead').map((l) => ({ text: (SERVICE[l.service] ?? l.linkText) as string, url: l.canonicalUrl as string })),
			demos: shelf?.songs.length ? { key: shelf.release.single ? 'singles' : shelf.release.key, run: shelf.songs.map((s) => s.lead.play) } : null
		};
	});
	return { lead: list[0] ?? null, rest: list.slice(1) };
};
