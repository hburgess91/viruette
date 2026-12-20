import { all, photo } from '#lib/server/archive.ts';
import { sentence, when } from '#lib/format.ts';
export const load = () => ({ objects: [...all('objects')].sort((a, b) => (a.dated?.value ?? '').localeCompare(b.dated?.value ?? '')).map((o) => ({ href: `/objects/${o.slug}`, title: o.title as string, type: sentence(o.type ?? 'object'), dated: when(o.dated), pic: photo(o.picture), fixture: !!o.fixture })) });
