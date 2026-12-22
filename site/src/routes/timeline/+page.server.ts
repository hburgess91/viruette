import { all, get } from '#lib/server/archive.ts';
import { item, songs } from '#lib/server/cuttingRoom.ts';
import { when } from '#lib/format.ts';
import type { Item } from '#lib/player.svelte.ts';
// Everything with a date, in one run: demos, records, shows, press, films and photo shoots. Nothing here is new information;
// each line comes from its own section, dated as that section dates it.
type Kind = 'demo' | 'record' | 'show' | 'press' | 'video' | 'photos';
export interface Line { key: string; date: string; when: string; kind: Kind; title: string; sub: string; href: string | null; out: boolean; play: Item | null }
const TYPE: Record<string, string> = { album: 'Album', ep: 'EP', single: 'Single' };
export const load = () => {
	const lines: Line[] = [];
	for (const s of songs) for (const v of s.versions) if (v.primary && v.date)
		lines.push({ key: `d-${v.id}`, date: v.date, when: v.dateText, kind: 'demo', title: s.title, sub: v.label, href: `/cutting-room#song-${s.slug}`, out: false, play: { ...item(s, v), alt: undefined } });
	for (const r of all('releases')) if (r.issued?.value)
		lines.push({ key: r.uid, date: r.issued.value, when: when(r.issued), kind: 'record', title: r.title, sub: TYPE[r.releaseType] ?? 'Release', href: `/releases/${r.slug}`, out: false, play: null });
	for (const s of all('shows')) if (s.localDate?.value) {
		const v = get(s.venue?.uid);
		lines.push({ key: s.uid, date: s.localDate.value, when: when(s.localDate), kind: 'show', title: (v?.name ?? s.venue?.title ?? s.title) as string, sub: [v?.city, s.status === 'played' || s.status === 'announced' ? null : s.status].filter(Boolean).join(' / '), href: `/shows/${s.uid}`, out: false, play: null });
	}
	for (const p of all('press')) if (p.published?.value)
		lines.push({ key: p.uid, date: p.published.value, when: when(p.published), kind: 'press', title: p.outlet ?? p.title, sub: p.title, href: p.url ?? null, out: !!p.url, play: null });
	for (const f of all('films')) if (f.embedOk && f.premiered?.value)
		lines.push({ key: f.uid, date: f.premiered.value, when: when(f.premiered), kind: 'video', title: f.title, sub: f.type === 'music-video' ? 'Music video' : f.type === 'live' ? 'Live film' : 'Session', href: '/videos', out: false, play: null });
	for (const s of all('shoots')) if (s.dated?.value)
		lines.push({ key: s.uid, date: s.dated.value, when: when(s.dated), kind: 'photos', title: s.title, sub: get(s.photographer?.uid)?.publicName ?? '', href: `/photos/${s.slug}`, out: false, play: null });
	// newest first throughout, as the years run
	lines.sort((a, b) => b.date.localeCompare(a.date) || a.kind.localeCompare(b.kind));
	const years = [...new Set(lines.map((l) => l.date.slice(0, 4)))].sort().reverse();
	return { years: years.map((y) => ({ year: y, lines: lines.filter((l) => l.date.startsWith(y)) })) };
};
