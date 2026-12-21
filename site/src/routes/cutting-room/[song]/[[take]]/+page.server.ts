import { error } from '@sveltejs/kit';
import { eras, releaseOf, songBySlug, songs, songView } from '#lib/server/cuttingRoom.ts';
export const entries = () => songs.flatMap((s) => [{ song: s.slug, take: undefined }, ...s.versions.map((v) => ({ song: s.slug, take: v.slug }))]);
export const load = ({ params }) => {
	const s = songBySlug(params.song); if (!s) error(404, 'No such song down here');
	const take = params.take ? s.versions.find((v) => v.slug === params.take) : null; if (params.take && !take) error(404, 'No such recording');
	const r = releaseOf(s), era = eras.find((e) => e.key === s.era) ?? null, early = s.versions.some((v) => v.before);
	const shelf = s.shelf === 'records' ? { name: 'The Records', href: `/cutting-room/records#${s.slug}` } : s.shelf === 'outtakes' ? { name: 'The Outtakes', href: `/cutting-room/outtakes#${s.slug}` } : { name: 'Before Viruette', href: `/cutting-room/before-viruette#${s.slug}` };
	return { song: songView(s), marked: take?.id ?? null, markedLabel: take?.label ?? null, shelf,
		release: r ? { title: r.title, year: r.year, href: r.href, art: r.art ? '/' + r.art.url : null, single: r.single } : null,
		era: era ? era.label : null, alsoBefore: early && s.shelf !== 'before' ? `/cutting-room/before-viruette#${s.slug}` : null };
};
