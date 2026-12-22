import { all, get, href, photo } from '#lib/server/archive.ts';
import { when } from '#lib/format.ts';
// Films the band have cleared for embedding. Nothing loads from YouTube until a visitor presses play.
const ID = /(?:v=|shorts\/|youtu\.be\/)([A-Za-z0-9_-]{11})/;
export const load = () => {
	const films = all('films').filter((f) => f.embedOk && ID.test(f.externalUrl ?? '')).sort((a, b) => (b.premiered?.value ?? '').localeCompare(a.premiered?.value ?? '')).map((f) => {
		const p = photo(f.poster), still = get(f.poster?.uid), song = (f.about ?? []).map((a: { uid: string }) => get(a.uid)).find((w: Record<string, any> | undefined) => w?.kind === 'works');
		return { uid: f.uid as string, title: f.title as string, kind: f.type as string, live: f.type === 'live' || f.type === 'session', short: /\/shorts\//.test(f.externalUrl), yt: ID.exec(f.externalUrl)![1], url: f.externalUrl as string,
			when: when(f.premiered), year: String(f.premiered?.value ?? '').slice(0, 4), still: p ? { url: p.url, alt: ((still?.caption as string) || `Still from ${f.title}`) } : null, song: song ? { title: song.title as string, href: href(song) } : null, director: (get(f.director?.uid)?.title ?? f.director?.title ?? null) as string | null, fixture: !!f.fixture };
	});
	return { videos: films.filter((f) => !f.live), live: films.filter((f) => f.live) };
};
