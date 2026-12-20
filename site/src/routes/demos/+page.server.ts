import { all, playable } from '#lib/server/archive.ts';
import { clock, sentence, when } from '#lib/format.ts';
const ORDER = ['fragment', 'writing', 'rehearsal', 'arrangement', 'studio', 'issued'];
export const load = () => ({
	takes: all('recordings').filter((r) => !r.issued).sort((a, b) => ORDER.indexOf(a.stage) - ORDER.indexOf(b.stage) || (a.recorded?.value ?? '').localeCompare(b.recorded?.value ?? ''))
		.map((r) => ({ href: `/recordings/${r.uid}`, title: r.displayTitle as string, stage: sentence(r.stage), when: r.recorded?.value ? when(r.recorded) : '', length: r.durationS ? clock(r.durationS) : '', play: playable(r), fixture: !!r.fixture }))
});
