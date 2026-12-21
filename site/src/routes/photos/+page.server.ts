import { all, get, photo, photosOf } from '#lib/server/archive.ts';
import { when } from '#lib/format.ts';
// Every shoot, newest first; one without a date goes last.
export const load = () => {
	const shoots = all('shoots').filter((s) => photosOf(s.uid).length).sort((a, b) => (b.dated?.value ?? '0').localeCompare(a.dated?.value ?? '0')).map((s) => {
		const frames = photosOf(s.uid).map((p) => photo({ uid: p.uid })!).filter(Boolean);
		const cover = photo(s.cover) ?? frames[0];
		return { slug: s.slug as string, title: s.title as string, when: s.dated?.value ? when(s.dated) : 'Undated', by: (get(s.photographer?.uid)?.publicName ?? s.photographer?.title ?? null) as string | null,
			count: frames.length, cover, strip: frames.filter((f) => f.uid !== cover?.uid).slice(0, 5) };
	});
	const og = shoots[0] ? { title: 'Photos / Viruette', description: `${shoots.length} shoots, ${shoots.reduce((n, s) => n + s.count, 0)} photographs`, image: shoots[0].cover?.url } : undefined;
	return { shoots, og };
};
