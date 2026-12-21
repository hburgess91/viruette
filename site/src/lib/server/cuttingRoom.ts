// The demo archive, as the publisher wrote it. Nothing here decides what is public.
import fs from 'node:fs';
import path from 'node:path';
import type { Item } from '#lib/player.svelte.ts';

export interface Take { id: string; slug: string; label: string; kind: 'demo' | 'sketch' | 'alternate' | 'section' | 'remix' | 'export'; before: boolean; date: string; dateText: string; basis: 'file' | 'band' | 'filename' | 'stems'; dateNote: string | null; durationS: number; url: string; peaks: number[]; primary: boolean; near: string[]; provisional: boolean; sessionTag: string | null; note: string | null; fixture?: boolean }
export interface Song { slug: string; title: string; shelf: 'records' | 'outtakes' | 'before'; release: string | null; trackNos: number[]; finished: string | null; words: string | null; era: string | null; provisional: boolean; lead: string | null; leadBefore: string | null; years: string[]; versions: Take[]; fixture?: boolean }
export interface Release { key: string; title: string; single: boolean; year: string | null; href: string | null; art: { url: string; width: number; height: number } | null }
export interface Era { key: string; label: string; from: string | null; to: string | null; provisional: boolean }

const file = path.join(path.resolve(process.env.SNAPSHOT_DIR ?? '../snapshot'), 'data', 'cutting-room.json');
const room = (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { meta: { recordings: 0, songs: 0, fixture: false }, releases: [], eras: [], songs: [] }) as { meta: { recordings: number; songs: number; fixture: boolean }; releases: Release[]; eras: Era[]; songs: Song[] };

export const meta = room.meta, releases = room.releases, eras = room.eras, songs = room.songs;
export const songBySlug = (slug: string) => songs.find((s) => s.slug === slug);
export const releaseOf = (s: Song) => releases.find((r) => r.key === s.release) ?? null;
export const KIND: Record<Take['kind'], string> = { demo: 'Demo', sketch: 'Sketch', alternate: 'Alternate', section: 'Section', remix: 'Archive remix', export: 'Near-identical export' };
const BASIS: Record<Take['basis'], string> = { file: 'Dated from the file', band: 'Date from the band', filename: 'Dated from the file name', stems: 'Stems dated from their files' };
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** What the player needs for one take. */
export const item = (s: Song, v: Take): Item => ({ uid: `take:${v.id}`, title: s.title, sub: `${v.label} / ${v.dateText}`, url: '/' + v.url, durationS: v.durationS, href: `/cutting-room/${s.slug}/${v.slug}`, fixture: !!v.fixture, art: releaseOf(s)?.art ? '/' + releaseOf(s)!.art!.url : null, peaks: v.peaks });

export interface TakeView { id: string; href: string; label: string; kind: Take['kind']; kindText: string; when: string; length: string; before: boolean; primary: boolean; provisional: boolean; tag: string | null; note: string | null; detail: string[]; play: Item }
export interface SongView { slug: string; href: string; title: string; no: string; shelf: Song['shelf']; provisional: boolean; fixture: boolean; count: number; extras: number; lead: TakeView; takes: TakeView[]; finished: string | null; words: string | null; release: { title: string; href: string | null } | null; single: boolean; aside: string | null; search: string }

export function takeView(s: Song, v: Take): TakeView {
	const detail = [BASIS[v.basis]];
	if (v.dateNote) detail.push(v.dateNote);
	if (v.near.length) detail.push(`${v.primary ? 'Close to' : 'A near-identical export of'} ${v.near.join(' and ')}`);
	if (v.provisional) detail.push('Filed under this song by its title. Not yet confirmed.');
	if (v.before) detail.push('Recorded before Viruette');
	return { id: v.id, href: `/cutting-room/${s.slug}/${v.slug}`, label: v.label, kind: v.kind, kindText: KIND[v.kind], when: v.dateText, length: clock(v.durationS), before: v.before, primary: v.primary, provisional: v.provisional, tag: v.sessionTag, note: v.note, detail, play: item(s, v) };
}
/** One song as a shelf shows it. `only` narrows it to the takes that belong on that shelf. */
export function songView(s: Song, only?: (v: Take) => boolean, leadId?: string | null): SongView {
	const vs = only ? s.versions.filter(only) : s.versions, takes = vs.map((v) => takeView(s, v));
	const lead = takes.find((t) => t.id === (leadId ?? s.lead)) ?? takes.find((t) => t.primary) ?? takes[0];
	const r = releaseOf(s);
	return { slug: s.slug, href: `/cutting-room/${s.slug}`, title: s.title, no: s.trackNos.map((n) => String(n).padStart(2, '0')).join('/'), shelf: s.shelf, provisional: s.provisional, fixture: !!s.fixture,
		count: takes.filter((t) => t.primary).length, extras: takes.filter((t) => !t.primary).length, lead, takes, finished: s.finished, words: s.words, release: r ? { title: r.title, href: r.href } : null, single: !!r?.single, aside: null,
		search: [s.title, ...vs.flatMap((v) => [v.label, v.id])].join(' ').toLowerCase() };
}

const firstDate = (s: Song, before = false) => s.versions.filter((v) => v.before === before).map((v) => v.date).sort()[0] ?? '9999';
/** The Records: each release, its songs in the official running order. */
export const recordShelf = () => releases.map((r) => ({ release: r, songs: songs.filter((s) => s.release === r.key).sort((a, b) => (a.trackNos[0] ?? 99) - (b.trackNos[0] ?? 99) || a.title.localeCompare(b.title)).map((s) => songView(s)) }));
/** The Outtakes: by era, oldest first within each. */
export const outtakeShelf = () => eras.map((e) => ({ era: e, songs: songs.filter((s) => s.shelf === 'outtakes' && s.era === e.key).sort((a, b) => firstDate(a).localeCompare(firstDate(b)) || a.title.localeCompare(b.title)).map((s) => songView(s, (v) => !v.before)) }));
/** Before Viruette: by year, and only the takes from before the band. */
export function beforeShelf() {
	const early = songs.filter((s) => s.versions.some((v) => v.before));
	const years = [...new Set(early.map((s) => firstDate(s, true).slice(0, 4)))].sort();
	return years.map((year) => ({ year, songs: early.filter((s) => firstDate(s, true).slice(0, 4) === year).sort((a, b) => firstDate(a, true).localeCompare(firstDate(b, true)) || a.title.localeCompare(b.title)).map((s) => songView(s, (v) => v.before, s.leadBefore)) }));
}
export const counts = () => ({ records: songs.filter((s) => s.release).length, outtakes: songs.filter((s) => s.shelf === 'outtakes').length, before: songs.filter((s) => s.versions.some((v) => v.before)).length, recordings: meta.recordings, songs: meta.songs });
