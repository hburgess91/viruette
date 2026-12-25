// Whether this visitor has agreed to tracking, kept separately for two purposes: marketing (the Meta pixel, lib/pixel.ts)
// and analytics (Google Analytics, lib/analytics.ts). Each is 'pending' until answered, then 'granted' or 'denied'; either
// can be granted without the other, and each tool reads only its own.
// The question is asked by components/Consent.svelte, which exists only when the site is built with a tool switched on and
// with the owner's approved wording; otherwise nothing can call grant() and nothing is sent.
// The answers are the one thing kept between visits (a visitor must not be asked again on every page); a change in one
// tab reaches the others through the storage event.
// The owner's rule: only visitors in the UK and the EU are asked. The server marks the page for everyone it knows to be
// elsewhere (data-consent="free" on <html>: tools/preview-worker/worker.js); with no mark, the visitor is asked. An answer
// already given always wins.
export type Consent = 'pending' | 'granted' | 'denied';
const free = () => document.documentElement.dataset.consent === 'free';
function make(KEY: string) {
	let state: Consent = 'pending', loaded = false;
	const heard = new Set<(now: Consent, was: Consent) => void>();
	const read = (): Consent => { let v: string | null = null; try { v = localStorage.getItem(KEY); } catch { /* private mode */ } return v === 'granted' || v === 'denied' ? v : free() ? 'granted' : 'pending'; };
	function set(next: Consent, keep: boolean) {
		if (keep) try { if (next === 'pending') localStorage.removeItem(KEY); else localStorage.setItem(KEY, next); } catch { /* private mode: the answer lasts for this page only */ }
		const was = state; state = keep && next === 'pending' ? read() : next;
		if (was !== state) heard.forEach((fn) => fn(state, was));
	}
	return {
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
}
/** Marketing: the Meta pixel. */
export const consent = make('viruette-marketing-consent');
/** Analytics: Google Analytics. */
export const analyticsConsent = make('viruette-analytics-consent');
