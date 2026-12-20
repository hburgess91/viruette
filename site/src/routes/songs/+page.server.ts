import { all, lyricsOf, recordingsOf } from '#lib/server/archive.ts';
export const load = () => ({ songs: [...all('works')].sort((a, b) => (a.sortTitle ?? a.title).localeCompare(b.sortTitle ?? b.title)).map((w) => ({ href: `/songs/${w.slug}`, title: w.title as string, takes: recordingsOf(w.uid).length, words: lyricsOf(w.uid).some((l) => l.body), fixture: !!w.fixture })) });
