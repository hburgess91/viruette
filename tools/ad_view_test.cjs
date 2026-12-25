// Checks the advert view of the song pages and the (switched-off-by-default) Meta pixel, against two LOCAL builds:
//   node tools/ad_view_test.cjs <url of the default build> <url of a build made with META_PIXEL=1>
// Nothing leaves this machine: every request to another host is stopped and listed, Substack's sign-up address is
// answered by a stand-in, and the pixel's calls go to a stand-in function (window.__pixelMock) that only records them.
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const [OFF = 'http://localhost:4181', ON = 'http://localhost:4182'] = process.argv.slice(2);
const SONGS = {
	swaya: 'https://open.spotify.com/track/0sU0UM7sWhe8MVgKO7ZYbc',
	deadtooth: 'https://open.spotify.com/track/69F8WD5qIYhB6XcESfparK',
	punktured: 'https://open.spotify.com/track/7FyiWcifwfQZ4GBrqsAOtz'
};
const TAG = (source, content) => `utm_source=${source}&utm_medium=paid_social&utm_campaign=viruette_swaya&utm_content=${content}`;
const SUBSTACK = 'https://viruette.substack.com/api/v1/free';
let pass = 0; const fails = [], notes = [];
const ok = (cond, what, detail = '') => { if (cond) { pass++; console.log('  pass  ' + what); } else { fails.push(what); console.log('  FAIL  ' + what + (detail ? '  -> ' + detail : '')); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// follow one of the site's own links the way a visitor would, staying inside the site
const hop = async (page, href) => { await page.waitForSelector(`a[href^="${href}"]`, { state: 'attached' }); await page.evaluate((h) => document.querySelector(`a[href^="${h}"]`).click(), href); await page.waitForURL(`**${href}*`); await page.waitForTimeout(600); };

(async () => {
	const browser = await chromium.launch();
	// a fresh visitor: outbound stopped and listed; consent as given; the pixel's calls recorded in window.__calls
	async function visitor({ consent, phone = true, js = true, viewport, dpr = phone ? 2 : 1, substack = 200, foreign = false, broken = false, free = false } = {}) {
		const ctx = await browser.newContext({ viewport: viewport ?? (phone ? { width: 375, height: 667 } : { width: 1440, height: 900 }), isMobile: phone, hasTouch: phone, javaScriptEnabled: js, deviceScaleFactor: dpr });
		const out = [], posts = [];
		await ctx.route((u) => !/^http:\/\/localhost:\d+\//.test(u.href), (route) => {
			const req = route.request(), url = req.url();
			if (url.startsWith(SUBSTACK)) { posts.push({ url, method: req.method(), body: req.postData() }); return route.fulfill({ status: substack, contentType: 'text/html', body: '<title>stand-in</title>' }); }
			out.push(url); return route.abort();
		});
		// stands in for the Worker, which marks the page for a visitor outside the UK and the EU
		if (free) await ctx.route((u) => /^http:\/\/localhost:\d+\/(?!_app\/|art\/|media\/|viz\/)[^.]*$/.test(u.href.split(/[?#]/)[0]), async (route) => { const r = await route.fetch(); const t = await r.text(); return route.fulfill({ response: r, body: t.replace('<html ', '<html data-consent="free" ') }); });
		await ctx.addInitScript(([consent, foreign, broken]) => {
			window.__calls = [];
			window.__pixelMock = (...a) => { if (broken) throw new Error('blocked'); window.__calls.push(JSON.parse(JSON.stringify(a))); };
			if (foreign) window.fbq = () => {};
			try { if (consent && !sessionStorage.getItem('seeded')) { localStorage.setItem('viruette-marketing-consent', consent); sessionStorage.setItem('seeded', '1'); } } catch {}
		}, [consent ?? null, foreign, broken]);
		const page = await ctx.newPage();
		const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
		const go = async (base, path) => { await page.goto(base + path, { waitUntil: 'networkidle' }); await page.waitForTimeout(400); };
		const calls = () => page.evaluate(() => window.__calls);
		const count = async (name) => (await calls()).filter((c) => c[2] === name).length;
		const close = async () => { await ctx.close(); };
		// pages opened by a link (target=_blank) are closed again; where they tried to go is in `out`
		ctx.on('page', (p) => { if (p !== page) p.close().catch(() => {}); });
		return { ctx, page, go, calls, count, out, posts, errors, close };
	}
	const hubState = (page) => page.evaluate(() => {
		const vis = (el) => !!el && getComputedStyle(el).display !== 'none' && el.getClientRects().length > 0;
		const hub = document.querySelector('.ad-hub'), forms = [...document.querySelectorAll('form.list')];
		return {
			adClass: document.documentElement.classList.contains('ad-view'), hubShown: vis(hub), streamBtnsShown: vis(document.querySelector('.stream-btns')),
			links: hub ? [...hub.querySelectorAll('a[href]')].filter((a) => !a.closest('form')).map((a) => ({ text: a.textContent.trim(), name: a.getAttribute('aria-label') || a.textContent.trim(), href: a.href })) : [],
			forms: forms.length, formInHub: forms.some((f) => f.closest('.ad-hub')), formInFoot: forms.some((f) => f.closest('.foot')), formAfterLinks: !!hub && !!hub.querySelector('a ~ .hub-list form, p ~ .hub-list form'),
			ids: [...document.querySelectorAll('[id]')].map((e) => e.id).filter((id, i, all) => all.indexOf(id) !== i),
			footShown: vis(document.querySelector('.foot')), recordingsShown: vis(document.querySelector('.ledger.ad-off')), art: document.querySelector('.hub-art')?.getAttribute('src') ?? null,
			wordsShown: vis(document.querySelector('.lyrics')),
			keysShown: vis(document.querySelector('.keys-bar .keys')) && vis(document.querySelector('.crumb')) && !vis(document.querySelector('.ad-home')),
			canonical: document.querySelector('link[rel=canonical]')?.href ?? null, title: document.querySelector('h1')?.textContent, artShown: vis(document.querySelector('.hub-art')),
			wide: document.documentElement.scrollWidth > innerWidth
		};
	});

	// ---------- 1. the six destinations, for each song ----------
	console.log('\n1. Destinations (default build, ?ref=ad)');
	const matrix = {};
	for (const [slug, spotify] of Object.entries(SONGS)) {
		const v = await visitor(); await v.go(OFF, `/songs/${slug}?ref=ad`);
		const s = await hubState(v.page); matrix[slug] = s.links;
		ok(s.hubShown && s.adClass, `${slug}: advert view shows`);
		ok(same(s.links.map((l) => l.text), ['Spotify', 'Instagram', 'YouTube', 'Apple Music', 'Bandcamp']), `${slug}: five links in order, then the form`, JSON.stringify(s.links.map((l) => l.text)));
		ok(s.links[0]?.href === spotify, `${slug}: Spotify is the advertised track`, s.links[0]?.href);
		ok(s.links[1]?.href === 'https://www.instagram.com/viruette.band/', `${slug}: Instagram is the band's profile`);
		ok(s.forms === 1 && s.formInHub && !s.formInFoot && s.formAfterLinks, `${slug}: one mailing-list form, in the block, after the links`, JSON.stringify([s.forms, s.formInHub, s.formInFoot]));
		ok(s.ids.length === 0, `${slug}: no repeated ids`, s.ids.join());
		ok(s.canonical === `https://viruette.com/songs/${slug}`, `${slug}: canonical address unchanged by the advert address`, s.canonical);
		ok(v.errors.length === 0, `${slug}: no page errors`, v.errors.join(' | '));
		await v.close();
	}

	// ---------- 2. when the advert view shows, and when it does not ----------
	console.log('\n2. Which addresses get the advert view');
	const shows = ['?ref=ad', '?' + TAG('instagram', 'swaya_chorus'), '?' + TAG('instagram', 'swaya_verse'), '?' + TAG('facebook', 'swaya_chorus'), '?ref=ad&' + TAG('instagram', 'swaya_chorus'), '?utm_medium=paid_social', '?ref=ad&fbclid=abc123'];
	const plain = ['', '#words', '?ref=other', '?utm_medium=email', '?utm_source=instagram', '?ref=ad2'];
	for (const q of shows) { const v = await visitor(); await v.go(OFF, '/songs/swaya' + q); const s = await hubState(v.page); ok(s.hubShown && !s.streamBtnsShown && !s.wordsShown && !s.footShown && !s.recordingsShown && s.art === '/art/hero/bust.png' && s.forms === 1 && s.formInHub && s.artShown && s.title === 'SWAYA' && s.canonical === 'https://viruette.com/songs/swaya', `advert view at /songs/swaya${q.slice(0, 60)}`, JSON.stringify(s)); await v.close(); }
	for (const q of plain) { const v = await visitor(); await v.go(OFF, '/songs/swaya' + q); const s = await hubState(v.page); ok(!s.hubShown && !s.adClass && s.streamBtnsShown && s.wordsShown && s.footShown && s.recordingsShown && s.forms === 1 && s.formInFoot && !s.artShown && s.keysShown, `normal page at /songs/swaya${q}`, JSON.stringify(s)); await v.close(); }
	{ const v = await visitor(); await v.go(OFF, '/songs/swaya#words'); const y = await v.page.evaluate(() => [scrollY, Math.round(document.getElementById('words')?.getBoundingClientRect().top)]); notes.push(`#words on the normal page: scrolled ${y[0]}px, the words' top edge at ${y[1]}px (compare with the untouched site separately)`); ok(y[0] > 0, '#words still scrolls down to the words', JSON.stringify(y)); await v.close(); }
	{ // leaving the advert address inside the site: the next song is a normal page, and the footer form is back
		const v = await visitor(); await v.go(OFF, '/songs/swaya?ref=ad'); await hop(v.page, '/lyrics');
		const a = await v.page.evaluate(() => ({ ad: document.documentElement.classList.contains('ad-view'), foot: !!document.querySelector('.foot form.list') })); ok(!a.ad && a.foot, 'moving on to another page drops the advert view and returns the footer form', JSON.stringify(a));
		await hop(v.page, '/songs/deadtooth');
		const s = await hubState(v.page); ok(!s.hubShown && s.streamBtnsShown && s.formInFoot, 'another song reached from inside the site is a normal page', JSON.stringify(s));
		await v.page.goBack(); await v.page.goBack(); await v.page.waitForTimeout(600); const b = await hubState(v.page); ok(b.hubShown && b.forms === 1 && b.formInHub, 'going back to the advert address shows the advert view again'); await v.close(); }
	{ // the page file itself is the same whatever the address: nothing for a cache to mix up
		const get = async (q) => (await (await fetch(OFF + '/songs/swaya' + q)).text()); ok((await get('')) === (await get('?ref=ad')) && (await get('')) === (await get('?' + TAG('instagram', 'swaya_chorus'))), 'the served page is byte-for-byte the same with and without the advert address'); }

	// ---------- 3. layout ----------
	console.log('\n3. Layout');
	for (const [name, viewport, phone, dpr] of [['360x560 at 3x (a small Android phone inside Instagram\'s browser)', { width: 360, height: 560 }, true, 3], ['375x553 (a small phone inside Instagram\'s browser)', { width: 375, height: 553 }, true, 2], ['375x667 at 2x', { width: 375, height: 667 }, true, 2], ['390x844 at 3x', { width: 390, height: 844 }, true, 3], ['390x844 at 2x', { width: 390, height: 844 }, true, 2], ['desktop 1440x900', { width: 1440, height: 900 }, false, 1]]) {
		const v = await visitor({ viewport, phone, dpr });
		await v.ctx.addInitScript(() => { window.__cls = 0; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch {} });
		await v.go(OFF, '/songs/swaya?' + TAG('instagram', 'swaya_chorus')); await v.page.waitForTimeout(800);
		const m = await v.page.evaluate(() => {
			const box = (el) => { const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top), bottom: Math.round(r.bottom), left: r.left }; };
			const hub = document.querySelector('.ad-hub'), t = [...hub.querySelectorAll('a[href], input[type=email], button')].filter((e) => !e.closest('.list-note'));
			const page = document.querySelector('.page'), cs = getComputedStyle(page);
			const vis = (el) => !!el && getComputedStyle(el).display !== 'none' && el.getClientRects().length > 0;
			const lines = (e) => { const r = document.createRange(); r.selectNodeContents(e); return new Set([...r.getClientRects()].filter((q) => q.width > 1 && q.height > 6 && q.height < 30).map((q) => Math.round(q.top))).size; };
			const tiles = [...hub.querySelectorAll('.hub-tile')].map((e) => ({ text: e.textContent.trim(), lines: lines(e), size: parseFloat(getComputedStyle(e).fontSize) }));
			return { tiles, keys: vis(document.querySelector('.keys-bar .keys')), home: vis(document.querySelector('.keys-bar a.brand[href="/"]')), homeKey: (() => { const k = document.querySelector('.keys-bar a.ad-home[href="/"]'); return vis(k) ? { text: k.textContent.trim(), ...box(k) } : null; })(), crumb: vis(document.querySelector('.crumb')), form: box(hub.querySelector('form.list')), second: box(hub.querySelector('.hub-second')), content: Math.round(page.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)), main: box(hub.querySelector('.hub-main')), title: box(document.querySelector('h1')), art: box(document.querySelector('.hub-art')), logo: box(document.querySelector('.brand-logo')), small: t.map((e) => ({ what: (e.textContent || e.type).trim().slice(0, 14), ...box(e) })).filter((b) => b.w < 44 || b.h < 44), wide: document.documentElement.scrollWidth > innerWidth, vh: innerHeight, cls: window.__cls, note: box(hub.querySelector('.list-note a')) };
		});
		ok(m.main.bottom <= m.vh && m.title.top >= 0 && m.art.top >= 0 && m.logo.bottom > 0, `${name}: wordmark, song title, artwork and the Spotify key are on the first screen`, JSON.stringify(m));
		ok(!m.keys && !m.crumb && m.home && m.homeKey && m.homeKey.text === 'Full site' && m.homeKey.w >= 44 && m.homeKey.h >= 44 && m.homeKey.top >= 0, `${name}: the row of keys and the line of links are hidden; a Full site key (at least 44 x 44) sits beside the wordmark`, JSON.stringify(m.homeKey));
		notes.push(`${name}: artwork ${m.art.w}px wide; Instagram ends at ${m.second.bottom}, the sign-up form at ${m.form.bottom}, of ${m.vh}`);
		ok(m.form.bottom <= m.vh, `${name}: all six choices, the sign-up form included, are on the first screen (form ends at ${m.form.bottom} of ${m.vh})`);
		ok(m.art.h >= 60 && Math.abs(m.art.w / m.art.h - 212 / 308) < 0.03, `${name}: the mannequin keeps its shape and is at least 60px tall (${m.art.w}x${m.art.h})`);
		ok(Math.abs((m.art.left + m.art.w / 2) - (m.main.left + m.main.w / 2)) <= 1 && Math.abs((m.title.left + m.title.w / 2) - (m.main.left + m.main.w / 2)) <= 1, `${name}: artwork, title and keys share one centre line`);
		if (phone) ok(m.main.w >= m.content - 2, `${name}: the Spotify key spans the full width (${m.main.w} of ${m.content})`);
		ok(m.tiles.every((t) => t.size >= 12 && (t.text.includes(' ') ? t.lines <= 3 : t.lines <= 2)) && m.tiles.filter((t) => !t.text.includes(' ')).every((t) => t.lines === 2), `${name}: tile names are ${m.tiles[0].size.toFixed(1)}px and no single word is broken across lines`, JSON.stringify(m.tiles));
		ok(m.small.length === 0, `${name}: every control in the block is at least 44 x 44`, JSON.stringify(m.small));
		ok(!m.wide, `${name}: no sideways scrolling`);
		ok(m.cls < 0.02, `${name}: nothing jumps as the page settles (layout shift ${m.cls.toFixed(4)})`);
		notes.push(`${name}: Spotify key ${m.main.w}x${m.main.h}, its bottom edge at ${m.main.bottom} of ${m.vh}`);
		if (!phone) { await v.page.keyboard.press('Tab'); let found = null; for (let i = 0; i < 14 && !found; i++) { await v.page.keyboard.press('Tab'); found = await v.page.evaluate(() => { const a = document.activeElement; return a?.classList.contains('hub-main') ? { ow: getComputedStyle(a).outlineWidth, os: getComputedStyle(a).outlineStyle, fv: a.matches(':focus-visible') } : null; }); }
			ok(found && found.fv && found.os !== 'none' && parseFloat(found.ow) >= 2, `${name}: the Spotify key shows a keyboard focus ring`, JSON.stringify(found)); }
		await v.close();
	}

	{ // the email field must not make an iPhone zoom; the one moving thing is brief and respects the reduce-motion setting
		const v = await visitor(); await v.go(OFF, '/songs/swaya?ref=ad');
		const f = await v.page.evaluate(() => { const i = document.querySelector('.ad-hub input[type=email]'); const a = document.querySelector('.hub-main').getAnimations({ subtree: true }); return { input: parseFloat(getComputedStyle(i).fontSize), anims: a.map((x) => ({ name: x.animationName, ends: x.effect.getComputedTiming().endTime })), all: document.getAnimations().filter((x) => x.effect?.getComputedTiming().iterations === Infinity && x.effect.target?.closest?.('.ad-head')).length }; });
		ok(f.input >= 16, `the email field's text is ${f.input}px (16px or more, so an iPhone does not zoom in on it)`);
		ok(f.anims.length === 1 && f.anims[0].ends <= 5000 && f.all === 0, `one glint on the Spotify key, over in ${(f.anims[0]?.ends / 1000).toFixed(1)}s, nothing looping`, JSON.stringify(f));
		await v.close();
		const ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, reducedMotion: 'reduce' }); await ctx.route((u) => !/^http:\/\/localhost:\d+\//.test(u.href), (r) => r.abort()); const p = await ctx.newPage(); await p.goto(OFF + '/songs/swaya?ref=ad', { waitUntil: 'networkidle' });
		ok((await p.evaluate(() => document.querySelector('.hub-main').getAnimations({ subtree: true }).length)) === 0, 'with reduce-motion set, the glint does not play'); await ctx.close(); }
	for (const [name, w, h] of [['320x568 (the narrowest phones)', 320, 568], ['667x375 (a phone on its side)', 667, 375]]) {
		const v = await visitor({ viewport: { width: w, height: h } }); await v.go(OFF, '/songs/swaya?ref=ad');
		const m = await v.page.evaluate(() => ({ sideways: document.documentElement.scrollWidth > innerWidth + 1, clipped: [...document.querySelectorAll('.ad-hub a, .ad-home, .ad-hub button, .ad-head h1')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent.trim()), key: Math.round(document.querySelector('.hub-main').getBoundingClientRect().bottom), vh: innerHeight }));
		ok(!m.sideways && m.clipped.length === 0 && m.key <= m.vh, `${name}: no sideways scrolling, no cut-off names, Spotify key on the first screen (${m.key} of ${m.vh})`, JSON.stringify(m)); await v.close(); }

	// ---------- 4. without JavaScript ----------
	console.log('\n4. JavaScript off');
	{ const v = await visitor({ js: false }); await v.page.goto(OFF + '/songs/swaya?ref=ad');
		const s = await v.page.locator('.stream-btns a').first().getAttribute('href'); const hub = await v.page.locator('.ad-hub').isVisible(); const foot = await v.page.locator('.foot form.list').count();
		ok(s === SONGS.swaya && !hub && foot === 1, 'the normal page, with the real Spotify link and the footer form', JSON.stringify([s, hub, foot])); await v.close(); }

	// ---------- 5. the pixel ----------
	console.log('\n5. Pixel (build with META_PIXEL=1; calls recorded by the stand-in, nothing sent)');
	const URL_C = '/songs/swaya?' + TAG('instagram', 'swaya_chorus'), URL_V = '/songs/swaya?' + TAG('instagram', 'swaya_verse'), URL_F = '/songs/swaya?' + TAG('facebook', 'swaya_chorus');
	const main = '.ad-hub .hub-main';
	const samples = {};
	for (const [label, consent] of [['pending', undefined], ['denied', 'denied']]) {
		const v = await visitor({ consent }); await v.go(ON, URL_C); await v.page.tap(main); await v.page.waitForTimeout(300);
		const c = await v.calls(), st = await v.page.evaluate(() => ({ fbq: typeof window.fbq, cookie: document.cookie, scripts: [...document.scripts].filter((s) => /facebook|fbevents/.test(s.src)).length }));
		ok(c.length === 0 && st.fbq === 'undefined' && !/_fb/.test(st.cookie) && st.scripts === 0, `consent ${label}: no pixel, no call, no cookie, no script, even after tapping Spotify`, JSON.stringify([c, st]));
		ok(v.out.filter((u) => u.startsWith('https://open.spotify.com/')).join() === SONGS.swaya, `consent ${label}: the tap still opens the exact track`, v.out.join()); await v.close();
	}
	for (const [key, path] of [['chorus', URL_C], ['verse', URL_V], ['facebook', URL_F]]) {
		const v = await visitor({ consent: 'granted' }); await v.go(ON, path); await v.page.waitForTimeout(900);
		let c = await v.calls();
		ok(same(c, [['set', 'autoConfig', false, '1901643983573691'], ['init', '1901643983573691'], ['trackSingle', '1901643983573691', 'PageView']]), `${key}: consent granted -> set up once, one PageView, to the Viruette pixel only`, JSON.stringify(c));
		await v.page.tap(main); await v.page.waitForTimeout(300); c = await v.calls(); samples[key] = c.find((x) => x[2] === 'SpotifyClick');
		const want = { song_slug: 'swaya', spotify_track_id: '0sU0UM7sWhe8MVgKO7ZYbc', utm_source: key === 'facebook' ? 'facebook' : 'instagram', utm_medium: 'paid_social', utm_campaign: 'viruette_swaya', utm_content: key === 'verse' ? 'swaya_verse' : 'swaya_chorus' };
		ok(c.filter((x) => x[2] === 'SpotifyClick').length === 1 && same(samples[key], ['trackSingleCustom', '1901643983573691', 'SpotifyClick', want]), `${key}: one tap -> one SpotifyClick with the right labels`, JSON.stringify(samples[key]));
		ok(v.out.filter((u) => u.includes('spotify')).join() === SONGS.swaya, `${key}: the link opens the exact track, nothing added to its address`, v.out.join());
		await v.page.waitForTimeout(600); await v.page.tap(main); await v.page.waitForTimeout(300);
		ok((await v.count('SpotifyClick')) === 2 && (await v.count('PageView')) === 1 && (await v.calls()).filter((x) => x[0] === 'init').length === 1, `${key}: a second deliberate tap -> a second SpotifyClick; still one PageView and one set-up`);
		ok(v.out.every((u) => !/facebook|fbcdn|meta\./.test(u)), `${key}: no request towards Meta`, v.out.join()); await v.close();
	}
	{ // an ordinary visit: no campaign labels; the normal page's own Spotify button counts
		const v = await visitor({ consent: 'granted' }); await v.go(ON, '/songs/swaya'); await v.page.tap('.stream-btns a[data-spotify-track]'); await v.page.waitForTimeout(300);
		const e = (await v.calls()).find((x) => x[2] === 'SpotifyClick'); samples.organic = e; ok(e && same(e[3], { song_slug: 'swaya', spotify_track_id: '0sU0UM7sWhe8MVgKO7ZYbc' }), 'ordinary visit: SpotifyClick carries no campaign labels', JSON.stringify(e)); await v.close(); }
	{ // labels that are not the expected shape are dropped; nothing else from the address is sent
		const v = await visitor({ consent: 'granted' }); await v.go(ON, '/songs/swaya?utm_source=tiktok&utm_medium=paid_social&utm_campaign=%3Cscript%3E&utm_content=SWAYA_Chorus&fbclid=IwAR123&email=a%40b.co&name=Sam'); await v.page.tap(main); await v.page.waitForTimeout(300);
		const e = (await v.calls()).find((x) => x[2] === 'SpotifyClick'); ok(e && same(e[3], { song_slug: 'swaya', spotify_track_id: '0sU0UM7sWhe8MVgKO7ZYbc', utm_medium: 'paid_social' }), 'unexpected label values, fbclid, email and name are left out', JSON.stringify(e)); await v.close(); }
	for (const slug of ['deadtooth', 'punktured']) { const v = await visitor({ consent: 'granted' }); await v.go(ON, `/songs/${slug}?ref=ad`); await v.page.tap(main); await v.page.waitForTimeout(300);
		const e = (await v.calls()).find((x) => x[2] === 'SpotifyClick'); ok(e && e[3].song_slug === slug && e[3].spotify_track_id === SONGS[slug].split('/').pop() && v.out.filter((u) => u.includes('spotify')).join() === SONGS[slug], `${slug}: SpotifyClick names this song and opens its track`, JSON.stringify(e)); await v.close(); }
	{ // keyboard, mouse, the icon inside the link, and a click made by a script
		const v = await visitor({ consent: 'granted', phone: false }); await v.go(ON, URL_C);
		await v.page.focus(main); await v.page.keyboard.press('Enter'); await v.page.waitForTimeout(300); ok((await v.count('SpotifyClick')) === 1, 'keyboard: Enter on the link -> one SpotifyClick');
		await v.page.click(main); await v.page.waitForTimeout(300); ok((await v.count('SpotifyClick')) === 2, 'mouse: one click -> one more');
		await v.page.click(main + ' img'); await v.page.waitForTimeout(300); ok((await v.count('SpotifyClick')) === 3, 'a click on the icon inside the link -> exactly one more');
		await v.page.evaluate((s) => document.querySelector(s).click(), main); await v.page.waitForTimeout(300); ok((await v.count('SpotifyClick')) === 3, 'a click made by a script is not counted');
		await v.page.hover(main); await v.page.mouse.wheel(0, 600); await v.page.waitForTimeout(300); ok((await v.count('SpotifyClick')) === 3 && (await v.count('PageView')) === 1, 'hovering and scrolling send nothing'); await v.close(); }
	{ // everything that is not the song's own Spotify link
		const v = await visitor({ consent: 'granted' }); await v.go(ON, URL_C);
		for (const name of ['Viruette on Instagram', 'Viruette on YouTube', 'Apple Music', 'Viruette on Bandcamp']) await v.page.locator('.ad-hub').getByRole('link', { name, exact: true }).tap();
		await v.page.fill('.ad-hub input[type=email]', 'listener@example.com'); await v.page.tap('.ad-hub form button'); await v.page.waitForTimeout(500);
		const c = await v.calls(); ok(c.filter((x) => x[2] === 'SpotifyClick').length === 0 && c.length === 3, 'Instagram, YouTube, Apple Music, Bandcamp and the mailing list send nothing', JSON.stringify(c.slice(3)));
		ok(v.posts.length === 1 && !JSON.stringify(c).includes('example') && v.out.every((u) => !u.includes('example')), 'the address typed into the form reaches the sign-up stand-in once, and never the pixel or any other address');
		const want = ['https://www.instagram.com/viruette.band/', 'https://www.youtube.com/watch?v=hrhxgWVL_7Y', 'https://music.apple.com/us/album/swaya/6772457460?i=6772457465', 'https://viruette.bandcamp.com/album/meridian'];
		ok(want.every((u) => v.out.includes(u)), 'each of those links opened its own destination', v.out.join(' ')); await v.close(); }
	{ // the Home key
		const v = await visitor({ consent: 'granted' }); await v.go(ON, URL_C); await v.page.tap('.keys-bar .ad-home'); await v.page.waitForURL((u) => u.pathname === '/'); await v.page.waitForTimeout(600);
		const c = await v.calls(), st = await v.page.evaluate(() => ({ ad: document.documentElement.classList.contains('ad-view'), path: location.pathname + location.search }));
		ok(st.path === '/' && !st.ad && c.filter((x) => x[2] === 'SpotifyClick').length === 0 && c.filter((x) => x[2] === 'PageView').length === 1, 'the Home key goes to the home page, drops the advert view, and sends nothing', JSON.stringify([st, c.slice(3)])); await v.close(); }
	{ // an ordinary visit: the footer's artist link and the on-site player send nothing
		const v = await visitor({ consent: 'granted' }); await v.go(ON, '/songs/swaya');
		await v.page.locator('.foot').getByRole('link', { name: 'Viruette on Spotify' }).tap(); await v.page.locator('button[aria-label^="Play "]').first().tap(); await v.page.waitForTimeout(500);
		const c = await v.calls(); ok(c.filter((x) => x[2] === 'SpotifyClick').length === 0 && c.length === 3 && v.out.includes('https://open.spotify.com/artist/2kl8y8hFG2jSgn27mz5D7i'), 'ordinary visit: the footer artist link and the on-site player send nothing', JSON.stringify(c.slice(3))); await v.close(); }
	{ // the consent strip (this build was given stand-in wording; the site's own code holds none)
		const strip = '.consent', yes = '.consent button >> nth=0', no = '.consent button >> nth=1';
		let v = await visitor(); await v.go(ON, URL_C);
		const m = await v.page.evaluate(() => { const r = (s) => document.querySelector(s)?.getBoundingClientRect(); const s = r('.consent'), b = [...document.querySelectorAll('.consent button')].map((e) => e.getBoundingClientRect()); return s ? { top: s.top, h: s.height, vh: innerHeight, insta: r('.hub-second').bottom, tiles: r('.hub-rest').bottom, form: r('.ad-hub form.list').bottom, btn: b.map((q) => [Math.round(q.width), Math.round(q.height)]), fixed: getComputedStyle(document.querySelector('.consent')).position } : null; });
		ok(m && m.fixed === 'fixed' && m.h <= 96 && m.h / m.vh <= 0.15, `consent pending: a strip along the bottom, ${m && Math.round(m.h)}px of ${m && m.vh}`, JSON.stringify(m));
		ok(m && m.tiles <= m.top && m.form <= m.top + 1, 'the strip covers none of the six choices, the sign-up form included', JSON.stringify(m));
		ok(m && m.btn.length === 2 && m.btn.every((q) => q[0] >= 44 && q[1] >= 44) && Math.abs(m.btn[0][1] - m.btn[1][1]) <= 1, 'both answers are at least 44 x 44 and the same height', JSON.stringify(m && m.btn));
		await v.page.tap(main); await v.page.waitForTimeout(300); ok((await v.calls()).length === 0 && v.out.filter((u) => u.includes('spotify')).join() === SONGS.swaya, 'tapping Spotify without answering opens the track and sends nothing');
		await v.page.tap(yes); await v.page.waitForTimeout(400); let c = await v.calls();
		ok(c.length === 3 && c[2][2] === 'PageView' && !(await v.page.locator(strip).count()), 'answering yes: the strip goes, the pixel starts, one PageView, and the earlier tap is not replayed', JSON.stringify(c));
		await v.page.tap(main); await v.page.waitForTimeout(300); ok((await v.count('SpotifyClick')) === 1, 'a tap after yes is counted');
		await v.page.reload({ waitUntil: 'networkidle' }); await v.page.waitForTimeout(500); ok(!(await v.page.locator(strip).count()) && (await v.page.evaluate(() => document.documentElement.classList.contains('consent-done'))), 'the answer is remembered: no strip on the next visit, and no room kept for it');
		ok((await v.page.locator('.consent-again button').count()) === 1, 'a link to change the answer is on the page'); await v.page.locator('.consent-again button').tap(); await v.page.waitForTimeout(300);
		c = await v.calls(); ok((await v.page.locator(strip).count()) === 1 && same(c[c.length - 1], ['consent', 'revoke']), 'changing the answer: the strip returns and the pixel is told to stop', JSON.stringify(c.slice(-2))); await v.close();
		v = await visitor(); await v.go(ON, URL_C); await v.page.tap(no); await v.page.waitForTimeout(300); await v.page.tap(main); await v.page.waitForTimeout(300);
		ok((await v.calls()).length === 0 && !(await v.page.locator(strip).count()) && (await v.page.evaluate(() => typeof window.fbq)) === 'undefined', 'answering no: the strip goes and nothing is ever sent'); await v.close();
		v = await visitor(); await v.go(ON, '/lyrics'); ok(!(await v.page.locator(strip).count()), 'no strip on pages where the pixel does nothing'); await v.close();
		v = await visitor(); await v.go(OFF, URL_C); ok(!(await v.page.locator(strip).count()) && !(await v.page.locator('.consent-again').count()), 'default build: no strip at all'); await v.close(); }
	{ // the owner's rule: only the UK and the EU are asked. Elsewhere there is no strip and the visit is counted
		let v = await visitor({ free: true }); await v.go(ON, URL_C); let c = await v.calls();
		const look = await v.page.evaluate(() => ({ mark: document.documentElement.dataset.consent, strip: !!document.querySelector('.consent'), again: !!document.querySelector('.consent-again'), pad: getComputedStyle(document.querySelector('main')).paddingBottom, stored: localStorage.getItem('viruette-marketing-consent') }));
		ok(look.mark === 'free' && !look.strip && !look.again && look.pad === '0px' && look.stored === null, 'outside the UK and EU: no strip, no link, no room kept for one, nothing stored', JSON.stringify(look));
		ok(c.length === 3 && c[2][2] === 'PageView', 'outside the UK and EU: the visit is counted without asking', JSON.stringify(c));
		await v.page.tap(main); await v.page.waitForTimeout(300); ok((await v.count('SpotifyClick')) === 1, 'outside the UK and EU: a Spotify tap is counted'); await v.close();
		v = await visitor({ free: true, consent: 'denied' }); await v.go(ON, URL_C); await v.page.tap(main); await v.page.waitForTimeout(300);
		ok((await v.calls()).length === 0 && (await v.page.locator('.consent-again button').count()) === 1, 'a visitor who once said no is still not counted, wherever they are, and can change the answer'); await v.close();
		v = await visitor({ free: true }); await v.go(OFF, URL_C); await v.page.tap(main); await v.page.waitForTimeout(300);
		ok((await v.calls()).length === 0 && !(await v.page.locator('.consent').count()), 'default build: nothing is sent to anyone, marked or not'); await v.close();
		// the Worker's own rule, run as written
		const src = fs.readFileSync(path.join(__dirname, 'preview-worker/worker.js'), 'utf8'), rule = src.slice(src.indexOf('// >>> ask-first rule'), src.indexOf('// <<< ask-first rule'));
		const { freeToCount, marked } = new Function(rule + '; return { freeToCount, marked };')();
		const cf = (country, isEUCountry) => ({ country, isEUCountry });
		ok(['US', 'CA', 'AU', 'JP', 'BR', 'MX'].every((x) => freeToCount(cf(x))), 'Worker: the US, Canada, Australia, Japan, Brazil and Mexico are not asked');
		ok(['GB', 'IE', 'FR', 'DE', 'ES', 'IT', 'NL', 'SE', 'PL', 'NO', 'IS', 'CH', 'JE'].every((x) => !freeToCount(cf(x))) && !freeToCount(cf('ZZ', '1')), 'Worker: the UK, EU and EEA countries and Switzerland are asked');
		ok([undefined, null, {}, cf('XX'), cf('T1'), cf('us'), cf(''), cf(44)].every((x) => !freeToCount(x)), 'Worker: an unknown, hidden or malformed country is asked');
		const html = fs.readFileSync(path.join(__dirname, '../site/build/songs/swaya.html')), us = Buffer.from(marked(html, cf('US'))).toString(), gb = marked(html, cf('GB'));
		ok(us.startsWith('<!doctype html>\n<html data-consent="free" lang="en">') && us.length === html.toString().length + 20 && us.replace('data-consent="free" ', '') === html.toString(), 'Worker: a US visitor\'s page gains the mark and nothing else changes');
		ok(gb === html && marked(Buffer.from('not a page'), cf('US')).toString() === 'not a page', 'Worker: a UK visitor\'s page is served untouched; a file with no <html is left alone'); }
	{ // page views: once per visit to a song page, across real moves around the site
		const v = await visitor({ consent: 'granted' }); await v.go(ON, URL_C);
		await v.page.evaluate(() => { location.hash = 'words'; }); await v.page.waitForTimeout(500);
		ok((await v.count('PageView')) === 1, 'a change of #anchor does not count the page again');
		await hop(v.page, '/lyrics'); ok((await v.count('PageView')) === 1, 'a page that is not a song page is not counted');
		await hop(v.page, '/songs/deadtooth'); ok((await v.count('PageView')) === 2, 'another song, reached inside the site -> one PageView');
		await v.page.tap('.stream-btns a[data-spotify-track]'); await v.page.waitForTimeout(300); const e = (await v.calls()).filter((x) => x[2] === 'SpotifyClick').pop();
		ok(e && same(e[3], { song_slug: 'deadtooth', spotify_track_id: '69F8WD5qIYhB6XcESfparK' }), 'the advert\'s labels do not follow the visitor to another song', JSON.stringify(e));
		await hop(v.page, '/lyrics'); await hop(v.page, '/songs/swaya'); ok((await v.count('PageView')) === 3, 'coming back to the first song later -> one more PageView');
		await v.page.goBack(); await v.page.waitForTimeout(700); const mid = await v.count('PageView'); await v.page.goForward(); await v.page.waitForTimeout(700); const end = await v.count('PageView');
		ok(mid === 3 && end === 4 && (await v.calls()).filter((x) => x[0] === 'init').length === 1, 'back (to a page that is not a song) then forward: the song page counts once more; set-up still happened once', JSON.stringify([mid, end, v.page.url()])); await v.close(); }
	{ // agreeing part-way through: the page being looked at counts, the earlier tap does not
		const v = await visitor(); await v.go(ON, URL_C); await v.page.tap(main); await v.page.waitForTimeout(300); await v.page.evaluate(() => window.__consent.grant()); await v.page.waitForTimeout(300);
		const c = await v.calls(); ok(c.length === 3 && c[2][2] === 'PageView' && !c.some((x) => x[2] === 'SpotifyClick'), 'agreeing later: one PageView for the open page; the earlier tap is not replayed', JSON.stringify(c));
		await v.page.tap(main); await v.page.waitForTimeout(300); ok((await v.count('SpotifyClick')) === 1, 'a tap after agreeing counts'); await v.close(); }
	{ // withdrawing
		const v = await visitor({ consent: 'granted' }); await v.go(ON, URL_C); await v.page.evaluate(() => { document.cookie = '_fbp=fb.1.test; path=/'; window.__consent.deny(); }); await v.page.waitForTimeout(200);
		let c = await v.calls(); ok(same(c[c.length - 1], ['consent', 'revoke']) && !(await v.page.evaluate(() => document.cookie)).includes('_fbp'), 'withdrawing tells the pixel to stop and clears its cookie', JSON.stringify(c));
		const n = c.length; await v.page.tap(main); await v.page.waitForTimeout(300); await hop(v.page, '/lyrics'); await hop(v.page, '/songs/deadtooth');
		ok((await v.calls()).length === n, 'after withdrawing: no SpotifyClick and no PageView');
		await v.page.reload({ waitUntil: 'networkidle' }); await v.page.waitForTimeout(500); ok((await v.calls()).length === 0, 'the withdrawal is remembered on the next page load'); await v.close(); }
	{ // another pixel already on the page
		const v = await visitor({ consent: 'granted', foreign: true }); await v.go(ON, URL_C); await v.page.tap(main); await v.page.waitForTimeout(300); ok((await v.calls()).length === 0, 'another pixel already present -> the site\'s own stays off'); await v.close(); }
	{ // a pixel that throws (blocked or broken) must not get in the way
		const v = await visitor({ consent: 'granted', broken: true }); await v.go(ON, URL_C); await v.page.tap(main); await v.page.waitForTimeout(300); ok(v.out.filter((u) => u.includes('spotify')).join() === SONGS.swaya && v.errors.length === 0, 'a blocked or broken pixel: the link still opens the track, and the page has no errors', v.errors.join()); await v.close(); }
	{ // switched off (the default build), even for a visitor who has agreed
		const v = await visitor({ consent: 'granted' }); await v.go(OFF, URL_C); await v.page.tap(main); await v.page.waitForTimeout(300);
		const st = await v.page.evaluate(() => ({ fbq: typeof window.fbq, cookie: document.cookie })); ok((await v.calls()).length === 0 && st.fbq === 'undefined' && !/_fb/.test(st.cookie), 'default build (switch off): nothing at all, even with consent granted'); await v.close(); }

	// ---------- 6. the mailing list, in the advert view ----------
	console.log('\n6. Mailing list (Substack answered by a stand-in)');
	{ const v = await visitor({ consent: 'granted' }); await v.go(ON, URL_C);
		await v.page.fill('.ad-hub input[type=email]', 'not-an-address'); await v.page.tap('.ad-hub form button'); await v.page.waitForTimeout(400);
		const inv = await v.page.evaluate(() => ({ valid: document.querySelector('.ad-hub input[type=email]').validity.valid, note: document.querySelector('.ad-hub .list-note').textContent.trim() }));
		ok(v.posts.length === 0 && !inv.valid && inv.note.startsWith('Sent by'), 'an invalid address is stopped by the form; nothing is sent', JSON.stringify(inv));
		await v.page.fill('.ad-hub input[type=email]', 'listener@example.com'); await v.page.tap('.ad-hub form button'); await v.page.waitForTimeout(500);
		const note = await v.page.locator('.ad-hub .list-note').textContent();
		ok(v.posts.length === 1 && v.posts[0].method === 'POST' && v.posts[0].url === SUBSTACK + '?nojs=true' && v.posts[0].body === 'email=listener%40example.com&source=embed' && note.trim() === 'Substack will email you to confirm.', 'a valid address: one POST to the existing Substack address, with the existing confirmation line', JSON.stringify([v.posts, note]));
		ok(!JSON.stringify(await v.calls()).includes('example') && !v.page.url().includes('example'), 'the address is not in any pixel call or in the page address'); await v.close(); }
	{ const v = await visitor({ substack: 500 }); await v.go(OFF, '/songs/swaya?ref=ad'); await v.page.fill('.ad-hub input[type=email]', 'listener@example.com'); await v.page.tap('.ad-hub form button'); await v.page.waitForTimeout(500);
		const note = (await v.page.locator('.ad-hub .list-note').textContent()).trim(); ok(v.posts.length === 1, 'a failed sign-up: the form still posts once'); notes.push(`failed sign-up (stand-in answered 500): the form's line on the site reads "${note}" - the site cannot see Substack's answer, which opens in a new tab (existing behaviour, unchanged)`); await v.close(); }

	await browser.close();
	console.log('\nDestinations found on the pages:'); for (const [slug, links] of Object.entries(matrix)) { console.log('  ' + slug); for (const l of links) console.log(`    ${l.text.padEnd(12)} ${l.name.padEnd(22)} ${l.href}`); }
	console.log('\nSample recorded calls:'); for (const [k, e] of Object.entries(samples)) console.log(`  ${k}: ${JSON.stringify(e)}`);
	console.log('\nNotes:'); notes.forEach((n) => console.log('  ' + n));
	console.log(`\n${pass} passed, ${fails.length} failed`); if (fails.length) { fails.forEach((f) => console.log('  FAILED: ' + f)); process.exit(1); }
})().catch((e) => { console.error(e); process.exit(2); });
