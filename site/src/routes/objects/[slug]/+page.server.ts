import { error } from '@sveltejs/kit';
import { all, bySlug, get, href, nextSteps, photo, playable, type Ref } from '#lib/server/archive.ts';
import { sentence, when } from '#lib/format.ts';

export const entries = () => all('objects').map((o) => ({ slug: o.slug as string }));
export const load = ({ params }) => {
	const o = bySlug('objects', params.slug);
	if (!o) error(404, 'No such object');
	const about = ((o.about ?? []) as Ref[]).map((a) => ({ title: a.title, href: href(a), what: a.kind === 'recordings' ? 'Recording' : a.kind === 'works' ? 'Song' : a.kind === 'shows' ? 'Show' : a.kind === 'releases' ? 'Release' : '', play: a.kind === 'recordings' ? playable(get(a.uid)) : null }));
	return {
		title: o.title as string, fixture: !!o.fixture, pic: photo(o.picture),
		facts: [sentence(o.type ?? 'object'), when(o.dated), o.maker ? `Made by ${o.maker.title}` : null, o.dimensions ?? null, o.materials ?? null].filter(Boolean) as string[],
		story: o.story ?? null, provenance: o.provenancePublic ?? null, transcription: o.transcription ?? null,
		about,
		next: nextSteps(o.uid)
	};
};
