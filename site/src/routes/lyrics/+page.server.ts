import { all, get, lyricsOf, photo, releases, tracksOf, worksOf } from '#lib/server/archive.ts';
import { when } from '#lib/format.ts';

// Only words the band has cleared reach the snapshot, so everything here may be read and searched.
export const load = () => {
	const sheet = (w: { uid: string; slug: string | null; title: string }, n?: number) => {
		const versions = lyricsOf(w.uid).filter((l) => l.body);
		return versions.length ? { n: n ?? null, title: w.title, href: `/songs/${w.slug}#words`, versions: versions.length, lines: [...new Set(versions.flatMap((l) => String(l.body).split('\n').map((s) => s.trim()).filter(Boolean)))] } : null;
	};
	const placed = new Set<string>();
	const shelves = releases().map((r) => ({
		title: r.title as string, href: `/releases/${r.slug}`, issued: when(r.issued), fixture: !!r.fixture, art: photo(r.artwork),
		sheets: tracksOf(r.uid).flatMap((t) => { const w = t.recording ? worksOf(t.recording.uid)[0] : undefined; if (!w || placed.has(w.uid)) return []; const s = sheet(w, t.position); if (s) placed.add(w.uid); return s ? [s] : []; })
	})).filter((s) => s.sheets.length);
	const loose = all('works').filter((w) => !placed.has(w.uid)).map((w) => sheet(w as any)).filter((s) => s !== null).sort((a, b) => a.title.localeCompare(b.title));
	return { shelves, loose, total: shelves.reduce((n, s) => n + s.sheets.length, 0) + loose.length, songs: all('works').length, any: !!get(all('works')[0]?.uid) };
};
