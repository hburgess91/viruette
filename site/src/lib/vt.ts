// Animation between states, the way the main keys move between pages: the browser takes a picture of the page,
// the change is made, and everything that carries the same name on both sides glides from its old place to its new
// one while the rest crossfades. Browsers without view transitions just make the change.
import { tick } from 'svelte';

// a name for something that should carry over (a record's cover, a song's title), safe to use as a CSS name
export const vtName = (kind: string, id: string) => `vt-${kind}-${id.toLowerCase().replace(/[^a-z0-9-]+/g, '-')}`;

let running: { skipTransition(): void } | null = null;
// a change within the page: shorter, and with the shelf, the year list and the song rows named for the moment
export function within(update: () => void) {
	const doc = document as Document & { startViewTransition?: (cb: () => Promise<void>) => { finished: Promise<void>; ready: Promise<void>; skipTransition(): void } };
	if (!doc.startViewTransition) return update();
	running?.skipTransition();
	const html = document.documentElement;
	html.classList.add('vt-micro');
	const t = doc.startViewTransition(async () => { update(); await tick(); });
	running = t;
	t.ready.catch(() => {}); // a quick second tap cuts this one short: expected, not an error
	t.finished.catch(() => {}).finally(() => { if (running === t) { running = null; html.classList.remove('vt-micro'); } });
}
