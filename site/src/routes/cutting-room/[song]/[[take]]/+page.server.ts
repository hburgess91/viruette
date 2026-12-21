import { error } from '@sveltejs/kit';
import { eras, floorShelfOf, releaseOf, songBySlug, songs, songView } from '#lib/server/cuttingRoom.ts';
export const entries = () => songs.flatMap((s) => [{ song: s.slug, take: undefined }, ...s.versions.map((v) => ({ song: s.slug, take: v.slug }))]);
export const load = ({ params }) => {
	const s = songBySlug(params.song); if (!s) error(404, 'No such song down here');
	const take = params.take ? s.versions.find((v) => v.slug === params.take) : null; if (params.take && !take) error(404, 'No such recording');
	const r = releaseOf(s), era = eras.find((e) => e.key === s.era) ?? null;
	const f = floorShelfOf(s.slug), shelf = { name: f?.title ?? 'Demos', href: f ? `/cutting-room#${f.key}` : '/cutting-room' };
	const og = { title: `${s.title} (demos) / Viruette`, description: `${s.versions.length} ${s.versions.length === 1 ? 'recording' : 'recordings'} on the Cutting Room Floor`, image: r?.href ? `/media/og/${r.href.split('/').pop()}.png` : undefined };
	return { og, song: songView(s), marked: take?.id ?? null, markedLabel: take?.label ?? null, shelf,
		release: r ? { title: r.title, year: r.year, href: r.href, art: r.art ? '/' + r.art.url : null, single: r.single } : null,
		era: era ? era.label : null, alsoBefore: null as string | null };
};
