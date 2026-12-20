import { photo, releases, tracksOf } from '#lib/server/archive.ts';
import { when } from '#lib/format.ts';
export const load = () => ({ releases: releases().map((r) => ({ href: `/releases/${r.slug}`, title: r.title as string, kind: r.releaseType as string, issued: when(r.issued), tracks: tracksOf(r.uid).length, art: photo(r.artwork), fixture: !!r.fixture })) });
