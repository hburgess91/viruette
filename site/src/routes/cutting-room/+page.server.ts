import { counts, eras, meta, releases, songs, songView } from '#lib/server/cuttingRoom.ts';
export const load = () => ({
	counts: counts(), fixture: meta.fixture,
	eras: [...eras.map((e) => ({ key: e.key, label: e.label })), ...(songs.some((s) => s.versions.some((v) => v.before)) ? [{ key: 'before', label: 'Before Viruette' }] : [])],
	releases: releases.map((r) => ({ key: r.key, label: r.title })),
	// the whole index, for the search box only: it is never shown as one list
	index: [...songs].sort((a, b) => a.title.localeCompare(b.title)).map((s) => ({ ...songView(s), era: s.era, rel: s.release, early: s.versions.some((v) => v.before) }))
});
