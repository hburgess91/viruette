import { error } from '@sveltejs/kit';
import { all, billOf, get, objectsAbout, photo, photosOf, setOf } from '#lib/server/archive.ts';
import { sentence, when } from '#lib/format.ts';

const QUALITY: Record<string, string> = { complete: 'Complete set list', partial: 'Partial set list', reconstructed: 'Set list reconstructed afterwards', planned: 'The planned set; what was played may differ', unknown: '' };
export const entries = () => all('shows').map((s) => ({ uid: s.uid as string }));
export const load = ({ params }) => {
	const s = get(params.uid);
	if (!s || s.kind !== 'shows') error(404, 'No such show');
	const v = get(s.venue?.uid), money = (n?: number) => (n == null ? null : `${s.currency === 'USD' || !s.currency ? '$' : s.currency + ' '}${n}`);
	const coming = s.status === 'announced' || s.status === 'postponed';
	// photographs of the night: the first few frames of each shoot that points at this show
	const shots = all('shoots').flatMap((sh) => {
		const ps = photosOf(sh.uid), here = ps.filter((p) => (p.depicts ?? []).some((d: { uid: string }) => d.uid === s.uid));
		return here.length ? [{ slug: sh.slug as string, title: sh.title as string, by: (get(sh.photographer?.uid)?.publicName ?? '') as string, count: here.length,
			frames: here.slice(0, 6).map((p) => ({ ...photo({ uid: p.uid })!, n: ps.indexOf(p) + 1 })) }] : [];
	});
	return {
		shots,
		title: `${v?.name ?? s.title}, ${when(s.localDate)}`, fixture: !!s.fixture, date: when(s.localDate), iso: (s.localDate?.value ?? null) as string | null,
		venue: v ? { name: v.name as string, room: (v.room ?? null) as string | null, place: [v.city, v.region].filter(Boolean).join(', ') } : null,
		status: sentence(s.status), coming,
		facts: [s.doorsLocal ? `Doors ${s.doorsLocal}` : null, s.startLocal ? `Start ${s.startLocal}` : null, s.ageRule ?? null, coming && money(s.advancePrice) ? `${money(s.advancePrice)} advance` : null, coming && money(s.doorPrice) ? `${money(s.doorPrice)} door` : null, s.promoterPublic ?? null].filter(Boolean) as string[],
		tickets: (coming && s.ticketsUrl) || null, notes: s.notesPublic ?? null, poster: photo(s.poster),
		bill: billOf(s.uid).map((b) => ({ act: b.act?.title as string, note: [b.headlinerStatus === 'support' ? 'Support' : '', b.appearedStatus === 'cancelled' ? 'Did not appear' : ''].filter(Boolean).join(', ') })),
		setQuality: QUALITY[s.setQuality] ?? '',
		set: setOf(s.uid).map((i) => ({ n: i.position as number, title: (i.work?.title ?? i.displayAlias ?? 'Unidentified') as string, href: i.work ? `/songs/${i.work.slug}` : null, aside: [i.notes ?? '', i.coverAct ? `${i.coverAct.title} cover` : '', i.playedStatus === 'unknown' ? 'Not confirmed' : '', i.segue ? 'Runs into the next' : ''].filter(Boolean).join(', ') })),
		objects: objectsAbout(s.uid).map((o) => ({ title: o.title as string, href: `/objects/${o.slug}`, pic: photo(o.picture), type: sentence(o.type ?? 'object') }))
	};
};
