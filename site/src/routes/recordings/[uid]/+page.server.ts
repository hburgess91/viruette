import { error } from '@sveltejs/kit';
import { all, coverOf, creditGroup, cuePairsOf, get, href, linksOf, lyricsOf, nextSteps, notesOf, objectsAbout, photo, playable, releasesOf, worksOf } from '#lib/server/archive.ts';
import { sentence, when } from '#lib/format.ts';

export const entries = () => all('recordings').map((r) => ({ uid: r.uid as string }));
export const load = ({ params }) => {
	const r = get(params.uid);
	if (!r || r.kind !== 'recordings') error(404, 'No such recording');
	const peaks: number[] = r.audio?.peaks ?? [], bars = 96, step = Math.max(1, Math.floor(peaks.length / bars));
	return {
		uid: r.uid as string, title: r.displayTitle as string, fixture: !!r.fixture, issued: !!r.issued,
		facts: [sentence(r.stage), r.form ? sentence(r.form) : null, r.recorded?.value ? when(r.recorded) : null, (() => { const s = get(r.session?.uid); return s?.placePublic ? `Recorded at ${s.placePublic}` : (s?.title ?? null); })(), r.displayFilename ?? null].filter(Boolean) as string[],
		story: r.storyPublic ?? null, quality: r.qualityNote ?? null, outcome: r.outcome && r.outcome !== 'unknown' ? sentence(r.outcome) : null,
		art: coverOf(r.uid), play: playable(r), elsewhere: releasesOf(r.uid).flatMap((x) => linksOf(x.release.uid)).filter((l) => l.linkStatus !== 'dead').map((l) => ({ text: l.linkText as string, url: l.canonicalUrl as string })), downloadOk: !!r.downloadOk,
		peaks: peaks.length ? Array.from({ length: Math.min(bars, peaks.length) }, (_, i) => Math.max(...peaks.slice(i * step, (i + 1) * step))) : [],
		songs: worksOf(r.uid).map((w) => ({ title: w.title, href: href(w) })),
		// the words sung on this recording if a version is tied to it, otherwise the song's first approved version
		words: worksOf(r.uid).flatMap((w) => { const v = lyricsOf(w.uid).filter((l) => l.body); const pick = v.find((l) => l.recording?.uid === r.uid) ?? v[0]; return pick ? [{ title: w.title, label: pick.versionLabel as string, body: pick.body as string, lang: (pick.language ?? 'en') as string, more: v.length > 1 ? `${href(w)}#words` : null }] : []; }),
		releases: releasesOf(r.uid).map((x) => ({ title: x.release.title as string, href: `/releases/${x.release.slug}`, as: x.track.displayTitle as string, n: x.track.position as number })),
		// the song's writers and this recording's players together, then the credits of each release it is on
		credits: [...(() => { const lines = [...worksOf(r.uid).flatMap((w) => creditGroup(w.uid)), ...creditGroup(r.uid)].flatMap((g) => g.lines); return lines.length ? [{ title: null, href: null, lines }] : []; })(), ...releasesOf(r.uid).flatMap((x) => creditGroup(x.release.uid, x.release.title, `/releases/${x.release.slug}`))],
		notes: notesOf(r.uid).map((n) => ({ by: n.author?.title ?? '', kind: sentence(n.type), body: n.bodyApproved as string, at: (n.recording?.uid === r.uid ? n.startS : null) as number | null })),
		compare: cuePairsOf(r.uid).map((c) => {
			const mineIsA = c.recordingA.uid === r.uid, other = get(mineIsA ? c.recordingB.uid : c.recordingA.uid)!;
			return { label: c.sectionLabel as string, mode: c.syncMode as string, here: (mineIsA ? c.startAS : c.startBS) as number, there: (mineIsA ? c.startBS : c.startAS) as number, other: playable(other)!, otherFacts: `${sentence(other.stage)}, ${when(other.recorded)}` };
		}).filter((c) => c.other),
		objects: objectsAbout(r.uid).map((o) => ({ title: o.title as string, href: `/objects/${o.slug}`, pic: photo(o.picture), kind: sentence(o.type) })),
		next: nextSteps(r.uid)
	};
};
