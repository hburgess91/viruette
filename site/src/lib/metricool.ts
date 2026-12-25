// Metricool's website tracker, so the band's Metricool account can show visits to the site beside its social figures.
// This is Metricool's own script (tracker.metricool.com/resources/be.js) and its own call, beTracker.t({ hash }): for each
// page it asks for one small image, whose address carries the account's hash, the page's address, the window's size and
// the page the visitor came from. It sets no cookie of ours.
// It does nothing unless BOTH hold: the site was built with METRICOOL=1 (off by default: routes/+layout.server.ts), and
// this visitor's analytics consent is granted (lib/consent.ts: the same consent as Google Analytics, separate from
// marketing). Before that there is no Metricool script and no request, and earlier pages are never sent afterwards.
// Only on viruette.com does anything reach Metricool. On any other host (a local build, a preview) a stand-in that reads
// the page exactly as be.js does hands the result to window.__metricoolMock when a test has put a function there.
// One count per page looked at, the same rule as lib/analytics.ts, so the two agree and neither counts twice. The script
// is fetched once, after consent and after the page has loaded, so it never holds up the page.
import { analyticsConsent } from './consent.ts';

export const METRICOOL_HASH = 'f80294faa735fb362cf29ea688350e0f';
const LIVE_HOST = 'viruette.com', SRC = 'https://tracker.metricool.com/resources/be.js';
type Sent = Record<string, string | number>;
interface Tracker { t(a?: Sent): void }
declare global { interface Window { beTracker?: Tracker; __metricoolMock?: (sent: Sent) => void } }

let on = false, booted = false, blocked = false, lastPage: string | null = null;
let tracker: Promise<Tracker | null> | null = null;
const live = () => location.hostname === LIVE_HOST;
const allowed = () => on && !blocked && analyticsConsent.state === 'granted';

// what be.js does, without the request: used only off the public site, so the checks exercise the same reading of the page
const standIn: Tracker = { t(a = {}) { a.u = document.location.href; a.bw = innerWidth; a.bh = innerHeight; if (document.referrer) a.ref = document.referrer; window.__metricoolMock?.(a); } };
function load(): Promise<Tracker | null> {
	if (!live()) return Promise.resolve(window.__metricoolMock ? standIn : null);
	return new Promise((done) => {
		const add = () => { const s = document.createElement('script'); s.async = true; s.src = SRC; s.onload = () => done(window.beTracker ?? null); s.onerror = () => done(null); document.head.append(s); };
		// never in the way of the page's own loading
		if (document.readyState === 'complete') add(); else addEventListener('load', add, { once: true });
	});
}
// The page's address as Metricool is given it: the page, and only the campaign labels and the landing switch from its
// query (the same rule as Google Analytics). Click identifiers such as fbclid are left out: they are personal to the
// visitor, and each would otherwise appear in Metricool as a page of its own.
const KEEP = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_id', 'ref'];
function cleanAddress() {
	const q = new URLSearchParams(location.search), out = new URLSearchParams();
	for (const k of KEEP) { const v = q.get(k); if (v !== null && /^[\w.-]{1,80}$/.test(v)) out.set(k, v); }
	const s = out.toString();
	return location.pathname + (s ? '?' + s : '');
}
function count(t: Tracker) {
	// be.js reads the address bar itself. Where the address carries more than the campaign labels, it is shown the cleaned
	// address for the instant of the call and the real one is put straight back: nothing navigates and nothing is redrawn.
	const real = location.pathname + location.search + location.hash, clean = cleanAddress();
	const swap = clean !== location.pathname + location.search || !!location.hash;
	try { if (swap) history.replaceState(history.state, '', clean); t.t({ hash: METRICOOL_HASH }); }
	catch { /* a blocked or broken tracker must never get in the way of the page */ }
	finally { if (swap) try { history.replaceState(history.state, '', real); } catch { /* nothing to do */ } }
}

export const metricool = {
	/** Called by the layout with the build's switch (false: off, and nothing is read, listened to or kept). */
	boot(enabled: boolean) {
		if (booted) return; booted = true; on = enabled;
		if (!on) return;
		// Metricool's snippet already on the page (pasted in by hand, or put there by something else) would count everything twice
		if (window.beTracker || document.querySelector('script[src*="tracker.metricool.com"]')) { blocked = true; console.warn('Metricool: its tracker is already on this page, so the site\'s own stays off.'); return; }
		analyticsConsent.load();
		analyticsConsent.onChange((now) => { if (now === 'granted') metricool.page(); else lastPage = null; }); // the page being looked at counts; what came before does not
	},
	/** A page is being looked at: one count for each. */
	page() {
		const key = location.pathname + location.search;
		if (!allowed() || key === lastPage) return;
		lastPage = key;
		(tracker ??= load()).then((t) => { if (t && allowed() && location.pathname + location.search === key) count(t); });
	}
};
