// Whether this visitor has agreed to marketing tracking: 'pending' until they answer, then 'granted' or 'denied'.
// The question is asked by components/Consent.svelte, which exists only when the site is built with tracking on and with
// the owner's approved wording; otherwise nothing can call grant() and lib/pixel.ts sends nothing.
// The answer is the one thing kept between visits (a visitor must not be asked again on every page); a withdrawal in
// one tab reaches the others through the storage event.
export type Consent = 'pending' | 'granted' | 'denied';
const KEY = 'viruette-marketing-consent';
let state: Consent = 'pending', loaded = false;
const heard = new Set<(now: Consent, was: Consent) => void>();
// The owner's rule: only visitors in the UK and the EU are asked. The server marks the page for everyone it knows to be elsewhere
// (data-consent="free" on <html>: tools/preview-worker/worker.js); with no mark, the visitor is asked. An answer already given wins.
const free = () => document.documentElement.dataset.consent === 'free';
const read = (): Consent => { let v: string | null = null; try { v = localStorage.getItem(KEY); } catch { /* private mode */ } return v === 'granted' || v === 'denied' ? v : free() ? 'granted' : 'pending'; };
function set(next: Consent, keep: boolean) {
	if (keep) try { if (next === 'pending') localStorage.removeItem(KEY); else localStorage.setItem(KEY, next); } catch { /* private mode: the answer lasts for this page only */ }
	const was = state; state = next;
	if (was !== next) heard.forEach((fn) => fn(next, was));
}
export const consent = {
	get state() { return state; },
	/** True where the visitor is not asked (outside the UK and the EU). */
	get free() { return free(); },
	/** Read the stored answer (once), and follow changes made in other tabs. */
	load() {
		if (loaded) return state; loaded = true;
		state = read();
		addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) set(read(), false); });
		return state;
	},
	grant() { set('granted', true); },
	/** A refusal, or a withdrawal of an earlier yes. */
	deny() { set('denied', true); },
	/** Forget the answer, so the question would be asked again. */
	reset() { set('pending', true); },
	onChange(fn: (now: Consent, was: Consent) => void) { heard.add(fn); return () => heard.delete(fn); }
};
