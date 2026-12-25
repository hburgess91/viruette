// The band's Meta pixel, for one question: which adverts lead a visitor to tap through to the advertised song on Spotify.
// It does nothing unless BOTH hold: the build switched it on (META_PIXEL=1, off by default: routes/+layout.server.ts),
// and this visitor has agreed to marketing tracking (lib/consent.ts). Before that there is no Meta script, request,
// cookie or waiting event, and what a visitor did before agreeing is never sent afterwards.
// Scope: song pages only. One PageView for each visit to a song page, and one SpotifyClick each time the song's own
// Spotify track link is activated (tap, click or keyboard). Nothing else on the site is watched: not the player,
// not the mailing list, not any other link. A SpotifyClick is a sign of interest in listening, nothing more.
// Only on viruette.com does anything reach Meta. On any other host (a local build, a preview) the same calls go to
// window.__pixelMock when a test has put a function there, and otherwise nowhere.
import { consent } from './consent.ts';
import { SONG_PATH } from './ad.svelte.ts';

export const PIXEL_ID = '1901643983573691';
const LIVE_HOST = 'viruette.com';
export interface SongSeen { slug: string; trackId: string | null; spotify: string | null }
type Fbq = ((...args: unknown[]) => void) & { callMethod?: (...a: unknown[]) => void; queue?: unknown[]; push?: unknown; loaded?: boolean; version?: string; disablePushState?: boolean };
declare global { interface Window { fbq?: Fbq; _fbq?: Fbq; __pixelMock?: (...args: unknown[]) => void; __consent?: typeof consent } }

let enabled = false, booted = false, started = false, blocked = false, revoked = false;
let song: SongSeen | null = null, viewSent = false;
const live = () => location.hostname === LIVE_HOST;
const allowed = () => enabled && !blocked && consent.state === 'granted';
// a pixel that is blocked or broken must never get in the way of the page or of a link: its errors stop here
const send = (...args: unknown[]) => { try { if (live()) window.fbq?.(...args); else window.__pixelMock?.(...args); } catch { /* nothing to do */ } };

/** Set the pixel up, once, the first time something is to be sent. */
function start() {
	if (started) return true;
	// another Meta pixel already on the page (one put there by something outside this site's code) would double-count
	// or mix two pixels' events: stand aside rather than add a second
	if (window.fbq) { blocked = true; console.warn('Meta pixel: another pixel is already on this page, so the site\'s own stays off.'); return false; }
	started = true;
	if (live()) {
		const n: Fbq = (window.fbq = function (...a: unknown[]) { if (n.callMethod) n.callMethod(...a); else n.queue!.push(a); } as Fbq);
		window._fbq ??= n; n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
		// this site reports its own page views (song pages only); without this the pixel would also report every
		// address change, on every page
		n.disablePushState = true;
		const s = document.createElement('script'); s.async = true; s.src = 'https://connect.facebook.net/en_US/fbevents.js'; document.head.append(s);
	}
	// no automatic events: the pixel must not read buttons, page details or form fields (the mailing-list form) by itself
	send('set', 'autoConfig', false, PIXEL_ID);
	send('init', PIXEL_ID);
	return true;
}
function view() {
	if (viewSent || !song || !allowed() || !start()) return;
	viewSent = true;
	send('trackSingle', PIXEL_ID, 'PageView');
}

// Campaign labels from the address of the page being looked at, and only values of the expected shape: the two Meta
// placements, paid social, and short lower-case identifiers. Anything else is left out, as is everything not listed
// here (fbclid included). They are read at the moment of the click and kept nowhere, so they never follow a visitor
// to another song or another visit.
const LABELS: Record<string, RegExp> = {
	utm_source: /^(?:instagram|facebook)$/,
	utm_medium: /^paid_social$/,
	utm_campaign: /^viruette_[a-z0-9]{1,20}(?:_[a-z0-9]{1,20}){0,8}$/,
	utm_content: /^[a-z0-9]{1,20}(?:_[a-z0-9]{1,20}){0,3}$/
};
export function campaign(search: string) {
	const q = new URLSearchParams(search), out: Record<string, string> = {};
	for (const [k, ok] of Object.entries(LABELS)) { const v = q.getAll(k); if (v.length === 1 && ok.test(v[0])) out[k] = v[0]; }
	return out;
}

const counted = new WeakSet<Event>();
function onClick(e: MouseEvent) {
	// a real press of the main button, a tap, or Enter on the link; not a script's click, not the middle button
	if (!e.isTrusted || e.button !== 0 || counted.has(e) || !song?.trackId || !SONG_PATH.test(location.pathname)) return;
	const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[data-spotify-track]') : null;
	if (!a || a.href !== song.spotify || !allowed() || !start()) return;
	counted.add(e);
	// the link itself is left alone: nothing is added to its address and the browser follows it as usual
	send('trackSingleCustom', PIXEL_ID, 'SpotifyClick', { song_slug: song.slug, spotify_track_id: song.trackId, ...campaign(location.search) });
}

export const pixel = {
	/** Called once by the layout with the build's switch. Off: nothing is read, listened to or kept. */
	boot(on: boolean) {
		if (booted) return; booted = true; enabled = on;
		if (!live()) window.__consent = consent; // so a local test can answer the consent question; never on the public site
		if (!on) return;
		consent.load();
		document.addEventListener('click', onClick);
		consent.onChange((now, was) => {
			if (now === 'granted') { if (revoked) { revoked = false; send('consent', 'grant'); } view(); } // the page being looked at counts; earlier clicks do not
			else if (was === 'granted' && started) { revoked = true; send('consent', 'revoke'); forget(); }
		});
	},
	/** A song page has been arrived at: one PageView for this visit to it. */
	seen(s: SongSeen) { song = s; viewSent = false; view(); },
	/** The visitor has left the song page. */
	left() { song = null; viewSent = false; }
};
/** On withdrawal, remove the pixel's own cookies from this site. */
function forget() {
	for (const name of ['_fbp', '_fbc']) for (const domain of ['', `; domain=.${location.hostname}`]) document.cookie = `${name}=; Max-Age=0; path=/${domain}`;
}
