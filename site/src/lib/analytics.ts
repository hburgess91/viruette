// Google Analytics 4, for the band's own questions: who arrives from which advert or post, what they tap, and what else they
// do on the site. It does nothing unless BOTH hold: the site was built with a measurement id (GA_MEASUREMENT_ID, unset by
// default: routes/+layout.server.ts), and this visitor's analytics consent is granted (lib/consent.ts; it is separate from
// marketing consent, which governs the Meta pixel). Before that there is no Google script, request, cookie or waiting
// event, and what a visitor did before agreeing is never sent afterwards.
// Only on viruette.com does anything reach Google. On any other host (a local build, a preview) the same calls go to
// window.__gaMock when a test has put a function there, and otherwise nowhere.
// What is sent: one page_view per page looked at, and the named events below. Never a form's contents: the mailing-list
// event says only that the form was submitted and where on the site it stood. Advertising features are off.
import { analyticsConsent } from './consent.ts';
import { SONG_PATH, isAdSearch } from './ad.svelte.ts';

const LIVE_HOST = 'viruette.com';
type Params = Record<string, string | number>;
type Gtag = (...args: unknown[]) => void;
declare global { interface Window { dataLayer?: unknown[]; gtag?: Gtag; __gaMock?: Gtag; __analyticsConsent?: typeof analyticsConsent } }

let id: string | null = null, booted = false, started = false, blocked = false, revoked = false;
let lastPage: string | null = null, lastLocation: string | null = null;
const live = () => location.hostname === LIVE_HOST;
const allowed = () => !!id && !blocked && analyticsConsent.state === 'granted';
// a blocked or broken script must never get in the way of the page or of a link: its errors stop here
const send = (...args: unknown[]) => { try { if (live()) window.gtag?.(...args); else window.__gaMock?.(...args); } catch { /* nothing to do */ } };

const QUIET = { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false };
function start() {
	if (started) return true;
	// a Google tag already on the page (one put there by something outside this site's code) would count everything twice
	if (window.gtag || document.querySelector('script[src*="googletagmanager.com"]')) { blocked = true; console.warn('Analytics: another Google tag is already on this page, so the site\'s own stays off.'); return false; }
	started = true;
	if (live()) {
		window.dataLayer = window.dataLayer || [];
		// eslint-disable-next-line prefer-rest-params
		window.gtag = function () { window.dataLayer!.push(arguments); };
		const s = document.createElement('script'); s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${id}`; document.head.append(s);
	}
	// The ORDER of these four matters, and was found by trial against Google's own tag (25 December 2026). This property's
	// tag sets itself up the moment it meets 'js', and sends a page view of its own then, with the address exactly as it
	// stands (fbclid and all) and none of this file's labels; it ignores a 'config' that says otherwise. Only what is
	// already in the queue AHEAD of 'js' is respected. So: consent first, then a 'set' that switches the tag's own page
	// view off and gives it the cleaned address, then 'js'. The 'config' stays for a tag that does read it.
	// analytics only: nothing here is for advertising, whatever the visitor has said about marketing
	send('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
	// page views are sent by this file, one per page (below), so the tag must not also send its own
	send('set', { ...QUIET, page_location: cleanLocation(), page_title: document.title });
	send('js', new Date());
	send('config', id, QUIET);
	return true;
}

// The address as Google is given it: the page, and only the campaign labels and the landing switch from its query.
// Everything else in the query (fbclid and the like) is left out.
const KEEP = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_id', 'ref'];
function cleanLocation() {
	const q = new URLSearchParams(location.search), out = new URLSearchParams();
	for (const k of KEEP) { const v = q.get(k); if (v !== null && /^[\w.-]{1,80}$/.test(v)) out.set(k, v); }
	const s = out.toString();
	return location.origin + location.pathname + (s ? '?' + s : '');
}
// The campaign labels of the page being looked at, as event details, so one advert can be told from another in any report:
// which creative (utm_content), which campaign, which source and medium, which placement (utm_term). Short lower-case
// identifiers only; anything else is left out. They are read from the address at the moment of the event and kept nowhere.
// 'campaign_id' is a name Google's tag keeps for itself (it swallows it and sends its own short field instead), so the
// campaign label travels as 'ad_campaign'.
const LABELS: Record<string, string> = { creative_id: 'utm_content', ad_campaign: 'utm_campaign', traffic_source: 'utm_source', traffic_medium: 'utm_medium', placement: 'utm_term' };
const TOKEN = /^[a-z0-9]+(?:[_-][a-z0-9]+)*$/;
export function labels(search: string) {
	const q = new URLSearchParams(search), out: Record<string, string> = {};
	for (const [name, key] of Object.entries(LABELS)) { const all = q.getAll(key), v = (all[0] ?? '').toLowerCase(); if (all.length === 1 && v.length <= 60 && TOKEN.test(v)) out[name] = v; }
	return out;
}
/** What every event says about where it happened: landing view or the full site, which song, which advert. */
function here(): Params {
	const m = SONG_PATH.exec(location.pathname);
	const landing = !!m && isAdSearch(location.search) && !!document.querySelector('.has-hub');
	return { page_kind: landing ? 'landing' : 'site', ...(m ? { song_slug: m[1] } : {}), ...labels(location.search) };
}

const CLICKS = new Set(['spotify_click', 'instagram_click', 'youtube_click', 'apple_music_click', 'bandcamp_click', 'merch_click']);
const counted = new WeakSet<Event>();
function onClick(e: MouseEvent) {
	// a real press of the main button, a tap, or Enter on the link; not a script's click, not the middle button
	if (!e.isTrusted || e.button !== 0 || counted.has(e)) return;
	const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[data-ga]') : null, name = a?.dataset.ga;
	if (!a || !name || !CLICKS.has(name)) return;
	counted.add(e);
	// the link itself is left alone: nothing is added to its address and the browser follows it as usual
	analytics.event(name, a.dataset.gaTo ? { link_destination: a.dataset.gaTo } : {});
}
function onSubmit(e: SubmitEvent) {
	// the mailing-list form has been submitted (the browser has checked the address is the right shape). Substack answers in its
	// own tab, so whether the sign-up went through cannot be seen from here: this is an attempt, not a confirmed subscriber.
	// Nothing in the form is read.
	const f = e.target instanceof HTMLFormElement && e.target.matches('form.list') ? e.target : null;
	if (!f || !e.isTrusted || counted.has(e)) return;
	counted.add(e);
	analytics.event('mailing_list_submit', { form_location: f.closest('.ad-hub') ? 'landing' : f.closest('.foot') ? 'footer' : 'home' });
}

export const analytics = {
	/** Called by the layout with the build's measurement id (null: off, and nothing is read, listened to or kept). */
	boot(measurementId: string | null) {
		if (booted) return; booted = true; id = measurementId;
		if (!live()) window.__analyticsConsent = analyticsConsent; // so a local test can answer the question; never on the public site
		if (!id) return;
		analyticsConsent.load();
		document.addEventListener('click', onClick);
		document.addEventListener('submit', onSubmit);
		analyticsConsent.onChange((now, was) => {
			if (now === 'granted') { if (revoked) { revoked = false; send('consent', 'update', { analytics_storage: 'granted' }); } analytics.page(); } // the page being looked at counts; what came before does not
			else if (was === 'granted' && started) { revoked = true; lastPage = null; send('consent', 'update', { analytics_storage: 'denied' }); forget(); }
		});
	},
	/** A page is being looked at: one page_view for each. */
	page() {
		const key = location.pathname + location.search;
		if (!allowed() || key === lastPage || !start()) return;
		lastPage = key;
		const loc = cleanLocation(), ref = lastLocation; lastLocation = loc;
		send('set', { page_location: loc, page_title: document.title });
		send('event', 'page_view', { page_location: loc, page_title: document.title, ...(ref ? { page_referrer: ref } : {}), ...here() });
	},
	/** Something worth counting happened on the page being looked at. */
	event(name: string, params: Params = {}) {
		if (!allowed() || !start()) return;
		send('event', name, { ...here(), ...params });
	}
};
/** On withdrawal, remove Google Analytics' own cookies from this site. */
function forget() {
	const names = document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((n) => n === '_ga' || n.startsWith('_ga_'));
	for (const name of names) for (const domain of ['', `; domain=.${location.hostname}`]) document.cookie = `${name}=; Max-Age=0; path=/${domain}`;
}
