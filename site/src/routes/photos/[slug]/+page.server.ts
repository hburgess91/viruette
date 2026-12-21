import { error } from '@sveltejs/kit';
import { all, get, photo, photosOf } from '#lib/server/archive.ts';
import { when } from '#lib/format.ts';
export const entries = () => all('shoots').map((s) => ({ slug: s.slug as string }));
export const load = ({ params }) => {
	const s = all('shoots').find((x) => x.slug === params.slug);
	if (!s) error(404, 'No such shoot');
	const raw = photosOf(s.uid), frames = raw.map((p) => photo({ uid: p.uid })!).filter(Boolean);
	// a live set points at its show
	const showRef = raw.flatMap((p) => p.depicts ?? []).find((d: { kind: string }) => d.kind === 'shows'), show = get(showRef?.uid);
	const venue = get(show?.venue?.uid);
	const sorted = all('shoots').filter((x) => photosOf(x.uid).length).sort((a, b) => (b.dated?.value ?? '0').localeCompare(a.dated?.value ?? '0'));
	const i = sorted.findIndex((x) => x.uid === s.uid), near = (x?: Record<string, any>) => (x ? { slug: x.slug as string, title: x.title as string } : null);
	return {
		uid: s.uid as string, slug: s.slug as string, title: s.title as string, when: s.dated?.value ? when(s.dated) : 'Undated', by: (get(s.photographer?.uid)?.publicName ?? s.photographer?.title ?? null) as string | null,
		show: show ? { href: `/shows/${show.uid}`, text: `${venue?.name ?? show.title}, ${when(show.localDate)}` } : null,
		frames, newer: near(sorted[i - 1]), older: near(sorted[i + 1]),
		og: { title: `${s.title} / Photos / Viruette`, description: [s.dated?.value ? when(s.dated) : null, `${frames.length} photographs`].filter(Boolean).join(', '), image: (photo(s.cover) ?? frames[0])?.url }
	};
};
