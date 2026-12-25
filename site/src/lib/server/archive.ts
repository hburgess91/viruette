// Reads the public snapshot at build time and answers questions about it.
// The snapshot was already filtered on the private side; nothing here decides what is public.
import fs from 'node:fs';
import path from 'node:path';

export type Rec = Record<string, any>;
export interface Ref { kind: string; uid: string; slug: string | null; title: string }

const dir = path.resolve(process.env.SNAPSHOT_DIR ?? '../snapshot');
const file = path.join(dir, 'data', 'archive.json');
if (!fs.existsSync(file)) throw new Error(`No snapshot at ${file}. Run the publisher in the private archive first.`);
const snap = JSON.parse(fs.readFileSync(file, 'utf8')) as { meta: Rec; desk: Rec | null; records: Record<string, Rec[]> };
if (process.env.RELEASE === '1' && (snap.meta.mode !== 'production' || snap.meta.fixtures))
	throw new Error('RELEASE=1 needs a production snapshot with no fixtures. This one is a preview.');

export const meta = snap.meta;
export const desk = snap.desk;
export const all = (kind: string): Rec[] => snap.records[kind] ?? [];
const byUid = new Map<string, Rec>();
for (const list of Object.values(snap.records)) for (const r of list) byUid.set(r.uid, r);
export const get = (uid?: string | null): Rec | undefined => (uid ? byUid.get(uid) : undefined);
export const bySlug = (kind: string, slug: string) => all(kind).find((r) => r.slug === slug || r.aliases?.some((a: Rec) => a.alias === slug));

export const href = (r?: { kind: string; uid: string; slug: string | null } | null): string | null => {
	if (!r) return null;
	switch (r.kind) {
		case 'recordings': return `/recordings/${r.uid}`;
		case 'releases': return `/releases/${r.slug}`;
		case 'works': return `/songs/${r.slug}`;
		case 'objects': return `/objects/${r.slug}`;
		case 'shows': return `/shows/${r.uid}`;
		default: return null; // no page of its own yet: shown as plain text
	}
};
const pos = (a: Rec, b: Rec) => (a.position ?? 0) - (b.position ?? 0);
const dateKey = (d?: Rec) => d?.value ?? '';

export const releases = () => [...all('releases')].sort((a, b) => dateKey(b.issued).localeCompare(dateKey(a.issued)));
export const tracksOf = (release: string) => all('tracks').filter((t) => t.release?.uid === release).sort((a, b) => (a.disc ?? 1) - (b.disc ?? 1) || pos(a, b));
export const worksOf = (recording: string) => all('segments').filter((s) => s.recording?.uid === recording).sort(pos).map((s) => s.work as Ref);
export const recordingsOf = (work: string) => [...new Set(all('segments').filter((s) => s.work?.uid === work).map((s) => s.recording.uid))].map((u) => get(u)!).filter(Boolean).sort((a, b) => dateKey(a.recorded).localeCompare(dateKey(b.recorded)));
export const releasesOf = (recording: string) => all('tracks').filter((t) => t.recording?.uid === recording).map((t) => ({ track: t, release: get(t.release.uid)! })).filter((x) => x.release);
export interface CreditLine { name: string; text: string; nameFirst: boolean }
export interface CreditGroup { title: string | null; href: string | null; lines: CreditLine[] }
const names = (n: string[]) => (n.length < 3 ? n.join(' and ') : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`);
/** Credits as a sleeve prints them: players one line each with what they played, then one line per job. */
export function creditLines(uid: string): CreditLine[] {
	const players = new Map<string, string[]>(), jobs = new Map<string, string[]>();
	// IDs are issued in order, so sorting by them keeps the order the sleeve printed
	for (const c of all('credits').filter((x) => x.entity?.uid === uid).sort((a, b) => String(a.uid).localeCompare(String(b.uid)))) {
		const who = (c.creditedAs ?? c.person?.title ?? c.act?.title ?? '') as string, role = (c.role?.title ?? '') as string;
		if (!who || !role) continue;
		const playing = get(c.role?.uid)?.family === 'performance', book = playing ? players : jobs, key = playing ? who : role, value = playing ? role.toLowerCase() : who;
		if (!book.get(key)?.includes(value)) book.set(key, [...(book.get(key) ?? []), value]);
	}
	return [...[...players].map(([who, parts]) => ({ name: who, text: parts.join(', '), nameFirst: true })),
		...[...jobs].map(([role, who]) => ({ name: names(who), text: /\bby$/i.test(role) ? role : `${role}:`, nameFirst: false }))];
}
export const creditGroup = (uid: string, title: string | null = null, link: string | null = null): CreditGroup[] => { const lines = creditLines(uid); return lines.length ? [{ title, href: link, lines }] : []; };
export const notesOf = (uid: string) => all('notes').filter((n) => n.subject?.uid === uid);
export const linksOf = (uid: string) => all('connections').filter((c) => c.entity?.uid === uid);
// the band's own pages elsewhere (Bandcamp first: it pays the band best), linked from every page
const SERVICES = ['bandcamp', 'spotify', 'apple-music', 'youtube', 'instagram'];
export const bandLinks = () => linksOf(desk?.homeAct?.uid ?? 'act_viruette').filter((c) => c.linkStatus !== 'dead' && SERVICES.includes(c.service))
	.sort((a, b) => SERVICES.indexOf(a.service) - SERVICES.indexOf(b.service)).map((c) => ({ service: c.service as string, text: c.linkText as string, url: c.canonicalUrl as string }));
/** Where to hear or buy a release: albums go to Bandcamp for the vinyl, then streaming; everything else to streaming only. */
export const listenLinks = (r: Rec) => {
	const album = r.releaseType === 'album', order = album ? ['bandcamp', 'spotify', 'apple-music'] : ['spotify', 'apple-music'];
	return linksOf(r.uid).filter((l) => l.linkStatus !== 'dead' && order.includes(l.service)).sort((a, b) => order.indexOf(a.service) - order.indexOf(b.service))
		.map((l) => ({ service: l.service as string, text: l.service === 'bandcamp' ? 'Vinyl on Bandcamp' : l.service === 'spotify' ? 'Spotify' : 'Apple Music', url: l.canonicalUrl as string }));
};
/** Where to stream one song: its released track's own Spotify and Apple Music pages (the earliest release that has them). */
export const songStreams = (work: string) => {
	const order = ['spotify', 'apple-music'];
	const tracks = all('tracks').filter((t) => t.recording && worksOf(t.recording.uid).some((w) => w.uid === work))
		.sort((a, b) => String(get(a.release?.uid)?.issued?.value ?? '9').localeCompare(String(get(b.release?.uid)?.issued?.value ?? '9')));
	for (const t of tracks) {
		const l = linksOf(t.recording.uid).filter((c) => c.linkStatus !== 'dead' && order.includes(c.service)).sort((a, b) => order.indexOf(a.service) - order.indexOf(b.service));
		if (l.length) return l.map((c) => ({ service: c.service as string, text: c.service === 'spotify' ? 'Spotify' : 'Apple Music', url: c.canonicalUrl as string }));
	}
	return [] as { service: string; text: string; url: string }[];
};
export const lyricsOf = (work: string) => all('lyric-versions').filter((l) => l.work?.uid === work);
export const cuePairsOf = (recording: string) => all('cue-pairs').filter((c) => c.recordingA?.uid === recording || c.recordingB?.uid === recording);
export const setOf = (show: string) => all('set-items').filter((i) => i.show?.uid === show).sort((a, b) => (a.setNo ?? 1) - (b.setNo ?? 1) || pos(a, b));
export const billOf = (show: string) => all('bill-rows').filter((b) => b.show?.uid === show).sort(pos);
export const showsWith = (work: string) => all('set-items').filter((i) => i.work?.uid === work).map((i) => get(i.show.uid)!).filter(Boolean).sort((a, b) => dateKey(a.localDate).localeCompare(dateKey(b.localDate)));
export const photosOf = (shoot: string) => all('photos').filter((p) => p.shoot?.uid === shoot).sort(pos);
export const objectsAbout = (uid: string) => all('objects').filter((o) => o.about?.some((a: Ref) => a.uid === uid));
// A photo's label for screen readers and search engines: what it is and where it is from (the album and frame, the
// record's cover, the video's still), never a written description of what is in the picture (the owner's choice).
const plainLabel = (p: Rec) => ((p.caption as string) || (p.shoot?.title ? `${p.shoot.title}, photo ${p.position ?? ''}`.trim() : 'Viruette')).replace(/, frame (\d+)$/, ', photo $1');
export const photo = (ref?: Pick<Ref, 'uid'> | null) => { const p = get(ref?.uid); return p?.image ? { uid: p.uid, url: '/' + p.image.url, width: p.image.width, height: p.image.height, thumb: '/' + (p.image.thumb ?? p.image).url, alt: plainLabel(p), caption: p.caption as string, credit: (p.creditPublic ?? p.image.credit ?? null) as string | null, pressOk: !!p.pressOk } : null; };

const INVERSE: Record<string, [string, string]> = {
	depicts: ['depicts', 'is depicted in'], discusses: ['discusses', 'is discussed in'], developed_from: ['grew out of', 'led to'],
	incorporates_part_of: ['reuses part of', 'has a part reused in'], editorial_pairing: ['is paired with', 'is paired with']
};
/** Special links in both directions, each with the reason the archive gives for showing it. */
export const relationsOf = (uid: string) => all('relations').flatMap((r) => {
	if (r.from?.uid === uid) return [{ phrase: INVERSE[r.verb][0], other: r.to as Ref, reason: r.publicReason as string, certainty: r.certainty as string }];
	if (r.to?.uid === uid) return [{ phrase: INVERSE[r.verb][1], other: r.from as Ref, reason: r.publicReason as string, certainty: r.certainty as string }];
	return [];
});
/** Up to three places to go next, each with a stated reason. Nothing is suggested just because it is nearby. */
export function nextSteps(uid: string): { label: string; reason: string; href: string }[] {
	const out: { label: string; reason: string; href: string }[] = [];
	for (const s of all('steps').filter((x) => x.entity?.uid === uid)) {
		const after = all('steps').filter((x) => x.exhibit?.uid === s.exhibit?.uid && x.position === s.position + 1)[0];
		const h = after && href(after.entity);
		if (after && h) out.push({ label: after.actionLabel, reason: `Next on the trail "${s.exhibit.title}"`, href: h });
	}
	for (const r of relationsOf(uid)) { const h = href(r.other); if (h) out.push({ label: r.other.title, reason: r.reason, href: h }); }
	const seen = new Set<string>();
	return out.filter((x) => !seen.has(x.href) && seen.add(x.href)).slice(0, 3);
}

/** What the player needs to know about a recording, and nothing else. */
/** A song page reached from an advert offers six ways on, together (lib/components/AdHub.svelte). These are the first
 *  five, in order, each the most exact address the archive holds and never a guessed one: the song's own Spotify track;
 *  the band on Instagram; the song's official video, else the band's channel; the song on Apple Music, else the band
 *  there; the song's Bandcamp track, else its release, else the band's page. `exact` says which was found. A song with
 *  no Spotify track of its own has no advert view. The sixth, the mailing list, is the site's own form. */
export const adHub = (work: string) => {
	const live = (uid: string | undefined, service: string) => (uid ? linksOf(uid).find((c) => c.linkStatus !== 'dead' && c.service === service) : undefined);
	const TRACK = /^https:\/\/open\.spotify\.com\/track\/([A-Za-z0-9]{22})$/, VIDEO = /^https:\/\/(?:www\.youtube\.com\/watch\?v=|youtu\.be\/)[A-Za-z0-9_-]{11}$/;
	const tracks = all('tracks').filter((t) => t.recording && worksOf(t.recording.uid).some((w) => w.uid === work))
		.sort((a, b) => String(get(a.release?.uid)?.issued?.value ?? '9').localeCompare(String(get(b.release?.uid)?.issued?.value ?? '9')));
	const t = tracks.find((t) => TRACK.test((live(t.recording.uid, 'spotify')?.canonicalUrl ?? '') as string));
	if (!t) return null;
	const rec = t.recording.uid as string, band = (desk?.homeAct?.uid ?? 'act_viruette') as string, spotify = live(rec, 'spotify')!;
	const film = all('films').find((f) => f.type === 'music-video' && f.embedOk && VIDEO.test(f.externalUrl ?? '') && (f.about ?? []).some((a: Ref) => a.uid === work));
	const apple = live(rec, 'apple-music'), bcTrack = live(rec, 'bandcamp'), bcRelease = releasesOf(rec).map((x) => live(x.release.uid as string, 'bandcamp')).find(Boolean);
	// the words are the ones these links already carry elsewhere on the site: the service's name on a song's own page,
	// and "Viruette on <service>" as the spoken name of a link to the band's page (components/Elsewhere.svelte)
	const own = (service: string, text: string, url: string, exact: string) => ({ service, text, url, exact, name: null as string | null });
	const bands = (service: string, url?: string, exact = 'band') => { const c = live(band, service); return c ? { service, text: c.linkText as string, url: url ?? (c.canonicalUrl as string), exact, name: `Viruette on ${c.linkText}` } : null; };
	const links = [
		own('spotify', 'Spotify', spotify.canonicalUrl as string, 'track'),
		bands('instagram'),
		bands('youtube', film?.externalUrl as string | undefined, film ? 'video' : 'band'),
		apple ? own('apple-music', 'Apple Music', apple.canonicalUrl as string, 'track') : bands('apple-music'),
		bands('bandcamp', (bcTrack ?? bcRelease)?.canonicalUrl as string | undefined, bcTrack ? 'track' : bcRelease ? 'release' : 'band')
	].filter((l) => l !== null);
	// whose song it is, said beside the title (a visitor from an advert may know neither name); never said of a song first recorded by another act
	const by = get(work)?.originalAct ? null : ((get(band)?.title ?? 'Viruette') as string);
	return { trackId: TRACK.exec(spotify.canonicalUrl as string)![1], spotify: spotify.canonicalUrl as string, by, links };
};
/** The sleeve a recording came in: the artwork of the first release it is on. */
export const coverOf = (recording: string) => releasesOf(recording).map((x) => photo(x.release.artwork)).find((p) => p !== null) ?? null;
export const playable = (r?: Rec | null) => r?.audio ? { uid: r.uid as string, title: r.displayTitle as string, url: '/' + r.audio.url, durationS: (r.audio.durationS ?? r.durationS ?? 0) as number, href: `/recordings/${r.uid}`, fixture: !!r.fixture, art: coverOf(r.uid)?.thumb ?? null } : null;
export const featured = () => playable(get(desk?.featuredRecording?.uid)) ?? playable(all('recordings').filter((r) => r.audio && r.issued).sort((a, b) => dateKey(b.recorded).localeCompare(dateKey(a.recorded)))[0]);
export const upcomingShows = (today = new Date().toISOString().slice(0, 10)) => all('shows').filter((s) => ['announced', 'postponed'].includes(s.status) && dateKey(s.localDate) >= today).sort((a, b) => dateKey(a.localDate).localeCompare(dateKey(b.localDate)));
