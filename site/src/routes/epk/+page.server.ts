import { all, get, photo, releases, tracksOf } from '#lib/server/archive.ts';
import { trackItem } from '#lib/server/cuttingRoom.ts';
import { when } from '#lib/format.ts';

// newest year first, undated last
const byYear = <T extends { year: string }>(items: T[]) => { const m = new Map<string, T[]>(); for (const i of items) m.set(i.year, [...(m.get(i.year) ?? []), i]); return [...m].map(([year, items]) => ({ year, items })); };

// the press kit at the top: three songs to hear at once (the newest record's title track and lead single, and the
// Boston Music Awards' song of the year), the newest live film, and the files a booker or editor asks for
const KIT_SONGS = ['MERIDIAN', 'SWAYA', 'Capture'];
const kitTracks = () => KIT_SONGS.flatMap((name) => {
	for (const r of releases().filter((x) => x.releaseType === 'album')) for (const t of tracksOf(r.uid)) {
		if ((t.displayTitle as string).toLowerCase() !== name.toLowerCase()) continue;
		const item = trackItem(get(t.recording?.uid), r.title as string);
		if (item) return [{ item, record: r.title as string }];
	}
	return [];
});
const liveFilm = () => {
	const f = all('films').filter((x) => x.type === 'live' && x.embedOk && x.externalUrl).sort((a, b) => (b.premiered?.value ?? '').localeCompare(a.premiered?.value ?? ''))[0];
	if (!f) return null; const p = photo(f.poster);
	return { title: f.title as string, url: f.externalUrl as string, poster: p ? { src: p.thumb, srcset: p.thumb !== p.url ? `${p.thumb} 480w, ${p.url} ${p.width}w` : undefined } : null };
};
// photos the band has cleared for press, full size to download, each with its credit
const pressPhotos = () => all('photos').filter((p) => p.pressOk).map((p) => photo({ uid: p.uid as string })).filter((p) => p !== null).map((p) => ({ ...p!, file: p!.url.split('/').pop() }));
const covers = () => releases().map((r) => ({ title: r.title as string, art: photo(r.artwork) })).filter((c) => c.art).map((c) => ({ title: c.title, thumb: c.art!.thumb, url: c.art!.url }));

export const load = () => ({
	kit: { tracks: kitTracks(), film: liveFilm(), photos: pressPhotos(), covers: covers(), logo: '/art/logo/logo.png' },
	// press is the archive of coverage: everything written about the band, newest first
		// award nominations sit apart from the coverage
		awards: all('press').filter((p) => p.type === 'award').sort((a, b) => (b.published?.value ?? '').localeCompare(a.published?.value ?? '')).map((p) => ({ title: (p.title as string).replace(/^Nominated:\s*/, ''), honour: !/^Nominated:/.test(p.title as string), outlet: (p.outlet ?? '') as string, year: String(p.published?.value ?? '').slice(0, 4), fixture: !!p.fixture })),
		coverage: byYear(all('press').filter((p) => p.type !== 'award').sort((a, b) => (b.published?.value ?? '').localeCompare(a.published?.value ?? '')).map((p) => ({ title: p.title as string, outlet: p.outlet as string, url: (p.url ?? null) as string | null, date: when(p.published), year: String(p.published?.value ?? '').slice(0, 4) || 'Undated', fixture: !!p.fixture })))
});
