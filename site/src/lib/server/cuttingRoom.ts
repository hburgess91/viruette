// The demo archive, as the publisher wrote it. Nothing here decides what is public.
import fs from 'node:fs';
import path from 'node:path';
import type { Item } from '#lib/player.svelte.ts';
import { get, playable, tracksOf, type Rec } from '#lib/server/archive.ts';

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
/** The released recording of a demo's song, as the player's other side. */
export const releasedItem = (s: Song): Item | undefined => {
	const p = s.finished?.startsWith('/recordings/') ? playable(get(s.finished.slice(12))) : null;
	return p ? { ...p, title: s.title, sub: `Released / ${releaseOf(s)?.title ?? ''}`.replace(/ \/ $/, ''), peaks: get(p.uid)?.audio?.peaks } : undefined;
};
export const item = (s: Song, v: Take): Item => ({ alt: releasedItem(s), uid: `take:${v.id}`, title: s.title, sub: `${v.label} / ${v.dateText}`, url: '/' + v.url, durationS: v.durationS, href: `/cutting-room#song-${s.slug}`, fixture: !!v.fixture, art: releaseOf(s)?.art ? '/' + releaseOf(s)!.art!.url : null, peaks: v.peaks });

export interface TakeView { id: string; href: string; label: string; kind: Take['kind']; kindText: string; when: string; length: string; before: boolean; primary: boolean; provisional: boolean; tag: string | null; note: string | null; detail: string[]; play: Item }
export interface SongView { slug: string; href: string; title: string; no: string; shelf: Song['shelf']; provisional: boolean; fixture: boolean; count: number; extras: number; lead: TakeView; takes: TakeView[]; finished: string | null; words: string | null; release: { title: string; href: string | null } | null; single: boolean; aside: string | null; search: string }

export function takeView(s: Song, v: Take): TakeView {
	const detail = [BASIS[v.basis]];
	if (v.dateNote) detail.push(v.dateNote);
	if (v.near.length) detail.push(`${v.primary ? 'Close to' : 'A near-identical export of'} ${v.near.join(' and ')}`);
	if (v.provisional) detail.push('Filed under this song by its title. Not yet confirmed.');
	if (v.before) detail.push('Recorded before Viruette');
	return { id: v.id, href: `/cutting-room#song-${s.slug}`, label: v.label, kind: v.kind, kindText: KIND[v.kind], when: v.dateText, length: clock(v.durationS), before: v.before, primary: v.primary, provisional: v.provisional, tag: v.sessionTag, note: v.note, detail, play: item(s, v) };
}
/** One song as a shelf shows it. `only` narrows it to the takes that belong on that shelf. */
export function songView(s: Song, only?: (v: Take) => boolean, leadId?: string | null): SongView {
	const vs = only ? s.versions.filter(only) : s.versions, takes = vs.map((v) => takeView(s, v));
	const lead = takes.find((t) => t.id === (leadId ?? s.lead)) ?? takes.find((t) => t.primary) ?? takes[0];
	const r = releaseOf(s);
	return { slug: s.slug, href: `/cutting-room#song-${s.slug}`, title: s.title, no: s.trackNos.map((n) => String(n).padStart(2, '0')).join('/'), shelf: s.shelf, provisional: s.provisional, fixture: !!s.fixture,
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
/** Every song once, by the date of its earliest recording, in year groups (oldest first). */
export function dateShelf() {
	const first = (x: Song) => x.versions.map((v) => v.date).sort()[0] ?? '9999';
	const list = [...songs].sort((a, b) => first(a).localeCompare(first(b)) || a.title.localeCompare(b.title));
	const years = [...new Set(list.map((x) => first(x).slice(0, 4)))];
	return years.map((year) => ({ year: year === '9999' ? 'Undated' : year, songs: list.filter((x) => first(x).slice(0, 4) === year).map((x) => songView(x)) }));
}
export const counts = () => ({ records: songs.filter((s) => s.release).length, outtakes: songs.filter((s) => s.shelf === 'outtakes').length, before: songs.filter((s) => s.versions.some((v) => v.before)).length, recordings: meta.recordings, songs: meta.songs });

/** The whole Cutting Room Floor on one page: the records (newest first, then the singles), then the songs that were
 *  never released, by era (newest first) and, last, the songs from before the band. Every take of a song stays
 *  with it, early ones included. */
export interface FloorShelf { key: string; kind: 'record' | 'era' | 'before'; title: string; sub: string; arts: string[]; meta: string; href: string | null; songs: SongView[] }
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
const takes = (list: SongView[]) => list.reduce((n, s) => n + s.count, 0);
export function floorShelves(): { label: string; shelves: FloorShelf[] }[] {
	const recs = recordShelf().filter((x) => x.songs.length), albums = recs.filter((x) => !x.release.single), singles = recs.filter((x) => x.release.single);
	const records: FloorShelf[] = albums.map((x) => ({ key: x.release.key, kind: 'record', title: x.release.title, sub: ['Demos', x.release.year, plural(x.songs.length, 'song')].filter(Boolean).join(' / '),
		arts: x.release.art ? ['/' + x.release.art.url] : [], meta: [x.release.year, `${plural(x.songs.length, 'song')}, ${plural(takes(x.songs), 'recording')}`].filter(Boolean).join(' / '), href: x.release.href,
		songs: x.songs.map((s) => ({ ...s, aside: s.takes.every((t) => t.before) ? 'before Viruette' : null })) }));
	if (singles.length) {
		const list = singles.flatMap((x) => x.songs.map((s) => ({ ...s, aside: [x.release.year ? `single, ${x.release.year}` : 'single', s.takes.every((t) => t.before) ? 'before Viruette' : null].filter(Boolean).join(' / ') })));
		records.push({ key: 'singles', kind: 'record', title: 'Singles', sub: `Demos / ${plural(list.length, 'song')}`, arts: singles.flatMap((x) => (x.release.art ? ['/' + x.release.art.url] : [])), meta: `${plural(list.length, 'song')}, ${plural(takes(list), 'recording')}`, href: null, songs: list });
	}
	const years = (e: Era) => (e.from === e.to ? e.from ?? '' : [e.from, e.to].filter(Boolean).join('–'));
	const unreleased: FloorShelf[] = eras.map((e) => {
		const list = songs.filter((s) => s.shelf === 'outtakes' && s.era === e.key).sort((a, b) => firstDate(a).localeCompare(firstDate(b)) || a.title.localeCompare(b.title)).map((s) => songView(s));
		return { key: `unreleased-${e.key}`, kind: 'era' as const, title: e.label, sub: [years(e), plural(list.length, 'song')].filter(Boolean).join(' / '), arts: [`/art/eras/${e.key}.png`], meta: [years(e), plural(list.length, 'song'), e.provisional ? 'filed provisionally' : ''].filter(Boolean).join(' / '), href: null, songs: list.map((s) => ({ ...s, aside: s.takes.find((t) => t.tag)?.tag ?? null })) };
	}).filter((x) => x.songs.length).reverse();
	const old = songs.filter((s) => s.shelf === 'before').sort((a, b) => firstDate(a, true).localeCompare(firstDate(b, true)) || a.title.localeCompare(b.title)).map((s) => songView(s));
	if (old.length) {
		const ys = old.map((s) => s.lead.when.match(/\d{4}/)?.[0]).filter(Boolean) as string[], span = ys.length ? (ys[0] === ys[ys.length - 1] ? ys[0] : `${ys[0]}–${ys[ys.length - 1]}`) : '';
		unreleased.push({ key: 'before-the-band', kind: 'before', title: 'Before the band', sub: [span, plural(old.length, 'song')].filter(Boolean).join(' / '), arts: ['/art/eras/before.png'], meta: [span, plural(old.length, 'song')].filter(Boolean).join(' / '), href: null, songs: old });
	}
	return [{ label: 'Record demos', shelves: records }, { label: 'Unreleased', shelves: unreleased }];
}
/** The shelf a song sits on, for links back from its own page. */
export function floorShelfOf(slug: string) {
	for (const g of floorShelves()) for (const x of g.shelves) if (x.songs.some((s) => s.slug === slug)) return { key: x.key, title: x.title };
	return null;
}

/** A released track for the player, carrying its song's main demo so the player can flip between them. */
export const trackItem = (rec: Rec | undefined, title: string): Item | null => {
	const p = playable(rec); if (!p || !rec) return null;
	const s = songs.find((x) => x.finished === `/recordings/${rec.uid}`), v = s && (s.versions.find((x) => x.id === s.lead) ?? s.versions[0]);
	return { ...p, sub: title, peaks: rec.audio?.peaks, alt: s && v ? { ...item(s, v), alt: undefined } : undefined };
};
/** A whole release, in running order, for the player. */
export const recordRun = (r: Rec) => tracksOf(r.uid).map((t) => trackItem(get(t.recording?.uid), r.title as string)).filter((x): x is Item => x !== null);
