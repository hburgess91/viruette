import { all, bandLinks, desk, featured, get, meta, releases, upcomingShows } from '#lib/server/archive.ts';
import { titleKey } from '#lib/format.ts';
import { when } from '#lib/format.ts';
import { meta as floor } from '#lib/server/cuttingRoom.ts';

export const load = () => {
	// a department appears in the directory only when it has something in it
	const rooms = [
		{ name: 'Music', room: 'Records', href: '/music', n: all('releases').length },
		{ name: 'Shows', room: 'Transport', href: '/shows', n: all('shows').length },
		{ name: 'Cutting room floor', room: 'Basement', href: '/cutting-room', n: floor.recordings },
		{ name: 'Lyrics', room: 'Reading room', href: '/lyrics', n: all('lyric-versions').filter((l) => l.body).length },
		{ name: 'Songs', room: 'Card index', href: '/songs', n: all('works').length },
		{ name: 'Objects', room: 'Stores', href: '/objects', n: all('objects').length },
		{ name: 'Press', room: 'Enquiries', href: '/epk', n: all('press').length },
		{ name: 'Videos', room: 'Screening room', href: '/videos', n: all('films').filter((f) => f.embedOk).length },
		{ name: 'Photos', room: 'Darkroom', href: '/photos', n: all('shoots').length }
	].filter((r) => r.n > 0);
	// the header: a few plain words, the same on every page and every screen
	const nav = [
		{ text: 'Listen', href: '/music', show: true, lead: true },
		{ text: 'Demos', href: '/cutting-room', show: floor.recordings > 0, second: true, long: 'The demo archive' },
		{ text: 'Shows', href: '/shows', show: true },
		{ text: 'Videos', href: '/videos', show: all('films').some((f) => f.embedOk) },
		{ text: 'Photos', href: '/photos', show: all('shoots').length > 0 },
		{ text: 'Lyrics', href: '/lyrics', show: rooms.some((r) => r.href === '/lyrics') },
		{ text: 'Press', href: '/epk', show: true }
	].filter((n) => n.show).map(({ text, href, lead, second, long }) => ({ text, href, lead: !!lead, second: !!second, long: long ?? text }));
	// the next show, for the stub on the home page (the page hides it again once its day has passed)
	const n = upcomingShows()[0], v = get(n?.venue?.uid);
	const next = n ? { date: (n.localDate?.value ?? '') as string, when: when(n.localDate), venue: (v?.name ?? n.venue?.title ?? n.title) as string, place: (v?.city ?? '') as string, href: `/shows/${n.uid}`, tickets: (n.status === 'announced' && n.ticketsUrl) || null } : null;
	// where the site lives, for link previews (absolute addresses); set SITE_ORIGIN when it moves to its own domain
	const origin = (process.env.SITE_ORIGIN ?? 'https://viruette-preview.viruetteband.workers.dev').replace(/\/$/, '');
	// what the archive already has, so the daily news check (/live.json) shows only what it does not
	const known = { showDates: all('shows').map((s) => (s.localDate?.value ?? '') as string).filter(Boolean), titles: all('releases').map((r) => titleKey(r.title as string)),
		newest: ((releases()[0]?.issued?.value ?? '') as string).slice(0, 10) };
	// the albums and EPs, for the band's search data on the home page
	const albums = releases().filter((r) => r.releaseType !== 'single').map((r) => ({ title: r.title as string, href: `/releases/${r.slug}`, date: ((r.issued?.value ?? '') as string) || undefined }));
	// the band's Meta pixel on song pages (lib/pixel.ts): off unless a build is made with META_PIXEL=1, and even then
	// nothing is sent until a visitor agrees to marketing tracking
	const tracking = process.env.META_PIXEL === '1';
	// The consent notice's wording is the owner's to approve, so none of it lives in the code: it is given when the site is built
	// (CONSENT_ASK, CONSENT_YES, CONSENT_NO; CONSENT_AGAIN for the link that asks again; CONSENT_CHOOSE, CONSENT_ANALYTICS, CONSENT_MARKETING and CONSENT_SAVE to let a visitor pick one purpose without the other). Without all of the first three there
	// is no notice, nobody can agree, and the pixel sends nothing.
	const e = process.env;
	// Google Analytics: off unless the site is built with the property's measurement id (GA_MEASUREMENT_ID=G-...). See lib/analytics.ts
	const ga = /^G-[A-Z0-9]{6,14}$/.test(e.GA_MEASUREMENT_ID ?? '') ? (e.GA_MEASUREMENT_ID as string) : null;
	// Metricool's website tracker: off unless the site is built with METRICOOL=1. See lib/metricool.ts
	const metricool = e.METRICOOL === '1';
	const consentWords = (tracking || ga || metricool) && e.CONSENT_ASK && e.CONSENT_YES && e.CONSENT_NO ? { ask: e.CONSENT_ASK, yes: e.CONSENT_YES, no: e.CONSENT_NO, again: e.CONSENT_AGAIN ?? null,
		choose: e.CONSENT_CHOOSE ?? null, analytics: e.CONSENT_ANALYTICS ?? null, marketing: e.CONSENT_MARKETING ?? null, save: e.CONSENT_SAVE ?? null } : null;
	// the band's nominations and honours, as plain lines for its search data on the home page (they show on Press)
	const awards = all('press').filter((p) => p.type === 'award' && !p.fixture).sort((x, y) => String(y.published?.value ?? '').localeCompare(String(x.published?.value ?? '')))
		.map((p) => `${p.title} (${[p.outlet, String(p.published?.value ?? '').slice(0, 4)].filter(Boolean).join(', ')})`);
	return { tracking, ga, metricool, consentWords, albums, awards, bio: (desk?.bioShort ?? null) as string | null, known, nav, next, origin, meta: { fixtures: meta.fixtures as number, asIfApproved: !!meta.asIfApproved, mode: meta.mode as string }, rooms, featured: featured(), social: bandLinks(), contact: (desk?.bookingContact ?? desk?.pressContact ?? null) as string | null };
};
