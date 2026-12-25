// Sweeps every advertising landing page and the ordinary pages of a local tracking build, and checks that each tracker
// counts each thing once. Stand-ins record what Google Analytics, the Meta pixel and Metricool would be sent; every
// request to another host is stopped, so nothing leaves this machine.
//   node tools/tracking_sweep.cjs http://localhost:4182 <path to that build>
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const BASE = process.argv[2], BUILD = process.argv[3];
let pass = 0; const fails = [];
const ok = (cond, what, detail = '') => { if (cond) pass++; else { fails.push(what); console.log('  FAIL  ' + what + (detail ? '  -> ' + detail : '')); } };
(async () => {
	const browser = await chromium.launch();
	async function visitor({ analytics, marketing, free = false } = {}) {
		const ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
		const out = [];
		await ctx.route((u) => !/^http:\/\/localhost:\d+\//.test(u.href), (route) => { out.push(route.request().url()); return route.abort(); });
		if (free) await ctx.route((u) => /^http:\/\/localhost:\d+\/(?!_app\/|art\/|media\/|viz\/)[^.]*$/.test(u.href.split(/[?#]/)[0]), async (route) => { const r = await route.fetch(); return route.fulfill({ response: r, body: (await r.text()).replace('<html ', '<html data-consent="free" ') }); });
		await ctx.addInitScript(([a, m]) => {
			window.__calls = []; window.__ga = []; window.__mc = [];
			window.__pixelMock = (...x) => window.__calls.push(JSON.parse(JSON.stringify(x)));
			window.__gaMock = (...x) => window.__ga.push(JSON.parse(JSON.stringify(x)));
			window.__metricoolMock = (x) => window.__mc.push({ ...x });
			try { if (!sessionStorage.getItem('seeded')) { if (a) localStorage.setItem('viruette-analytics-consent', a); if (m) localStorage.setItem('viruette-marketing-consent', m); sessionStorage.setItem('seeded', '1'); } } catch {}
		}, [analytics ?? null, marketing ?? null]);
		const page = await ctx.newPage(); const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
		ctx.on('page', (p) => { if (p !== page) p.close().catch(() => {}); });
		const read = () => page.evaluate(() => ({ ga: window.__ga.filter((c) => c[0] === 'event').map((c) => ({ name: c[1], ...c[2] })), px: window.__calls.map((c) => c[2] ?? c[1]), pxRaw: window.__calls, mc: window.__mc,
			landing: document.documentElement.classList.contains('ad-view') && !!document.querySelector('.ad-hub')?.getClientRects().length, doc: document.documentElement.scrollHeight, vh: innerHeight, strip: !!document.querySelector('.consent'),
			spotify: document.querySelector('.ad-hub .hub-main')?.href ?? null }));
		return { ctx, page, out, errors, read, go: async (p) => { await page.goto(BASE + p, { waitUntil: 'networkidle' }); await page.waitForTimeout(350); }, close: () => ctx.close() };
	}
	const n = (list, name) => list.filter((x) => (x.name ?? x) === name).length;

	const slugs = fs.readdirSync(path.join(BUILD, 'songs')).filter((f) => f.endsWith('.html') && fs.readFileSync(path.join(BUILD, 'songs', f), 'utf8').includes('class="ad-hub')).map((f) => f.slice(0, -5)).sort();
	console.log(`1. Every advertising landing page (${slugs.length}), as a visitor who agreed to both`);
	const tracks = new Set();
	for (const slug of slugs) {
		const u = slug.replace(/-/g, '_'), v = await visitor({ analytics: 'granted', marketing: 'granted' });
		await v.go(`/songs/${slug}?utm_source=instagram&utm_medium=paid_social&utm_campaign=viruette_${u}&utm_content=${u}_test&utm_term=instagram_reels&fbclid=Sweep123`);
		let r = await v.read(); const pv = r.ga.filter((e) => e.name === 'page_view');
		ok(r.landing && r.doc <= r.vh, `${slug}: landing view, one screen`, JSON.stringify({ landing: r.landing, doc: r.doc, vh: r.vh }));
		ok(pv.length === 1 && pv[0].page_kind === 'landing' && pv[0].song_slug === slug && pv[0].creative_id === `${u}_test` && pv[0].ad_campaign === `viruette_${u}` && pv[0].placement === 'instagram_reels' && !pv[0].page_location.includes('fbclid'), `${slug}: Google Analytics, one page view with the song and the advert`, JSON.stringify(pv));
		ok(n(r.px, 'PageView') === 1 && n(r.px, 'SpotifyClick') === 0, `${slug}: Meta pixel, one PageView`, JSON.stringify(r.px));
		ok(r.mc.length === 1 && r.mc[0].u.includes(`/songs/${slug}?utm_source=instagram`) && !r.mc[0].u.includes('fbclid'), `${slug}: Metricool, one count`, JSON.stringify(r.mc));
		ok(/^https:\/\/open\.spotify\.com\/track\/[A-Za-z0-9]{22}$/.test(r.spotify ?? ''), `${slug}: the Spotify key goes to a track, with nothing added`, r.spotify); tracks.add(r.spotify);
		await v.page.tap('.ad-hub .hub-main'); await v.page.waitForTimeout(250); await v.page.tap('.ad-hub .hub-second'); await v.page.waitForTimeout(250); r = await v.read();
		ok(n(r.ga, 'spotify_click') === 1 && n(r.ga, 'instagram_click') === 1 && n(r.ga, 'page_view') === 1 && r.ga.find((e) => e.name === 'spotify_click').song_slug === slug, `${slug}: taps: one spotify_click, one instagram_click, no extra page view`, JSON.stringify(r.ga.map((e) => e.name)));
		ok(n(r.px, 'SpotifyClick') === 1 && n(r.px, 'PageView') === 1 && r.mc.length === 1, `${slug}: taps: one SpotifyClick to Meta, nothing more to Metricool`, JSON.stringify(r.px));
		ok(v.out.filter((x) => x.startsWith('https://open.spotify.com/')).join() === r.spotify && v.errors.length === 0 && !v.out.some((x) => /google|facebook|metricool/.test(x)), `${slug}: the tap opened that track; no page error; nothing sent out`, v.errors.concat(v.out).join(' '));
		await v.close();
	}
	ok(tracks.size === slugs.length, 'every landing page has its own Spotify track', `${tracks.size} tracks for ${slugs.length} pages`);

	const first = (dir) => { const d = path.join(BUILD, dir); return fs.existsSync(d) ? fs.readdirSync(d).filter((f) => f.endsWith('.html')).map((f) => `/${dir}/${f.slice(0, -5)}`)[0] : null; };
	const pages = ['/', '/music', '/shows', '/cutting-room', '/lyrics', '/songs', '/objects', '/epk', '/videos', '/photos', first('releases'), first('records'), first('recordings'), first('photos'), '/songs/swaya', '/songs/deadtooth'].filter(Boolean);
	console.log(`2. Ordinary pages (${pages.length}), as a visitor outside the UK and EU (not asked)`);
	for (const p of pages) {
		const v = await visitor({ free: true }); await v.go(p); const r = await v.read(), song = /^\/songs\/[^/]+$/.test(p);
		ok(!r.strip && !r.landing, `${p}: no consent strip, not the landing view`);
		ok(n(r.ga, 'page_view') === 1 && r.ga[0].page_kind === 'site' && r.ga.every((e) => !/_click$/.test(e.name)), `${p}: Google Analytics, one page view`, JSON.stringify(r.ga.map((e) => e.name)));
		ok(r.mc.length === 1 && new URL(r.mc[0].u).pathname === p, `${p}: Metricool, one count`, JSON.stringify(r.mc));
		ok(song ? n(r.px, 'PageView') === 1 && r.px.length <= 3 : r.pxRaw.length === 0, `${p}: Meta pixel ${song ? 'counts the song page once' : 'does nothing here'}`, JSON.stringify(r.px));
		ok(v.errors.length === 0 && !v.out.some((x) => /google|facebook|metricool/.test(x)), `${p}: no page error; nothing sent out`, v.errors.concat(v.out).join(' ')); await v.close();
	}

	console.log('3. A UK or EU visitor');
	for (const p of ['/', '/music', '/lyrics', '/songs/swaya', '/songs/swaya?ref=ad']) {
		let v = await visitor(); await v.go(p); let r = await v.read();
		ok(r.strip && r.ga.length === 0 && r.pxRaw.length === 0 && r.mc.length === 0 && r.doc <= Math.max(r.vh, r.doc) && !v.out.some((x) => /google|facebook|metricool/.test(x)), `${p}: asked first; nothing counted by anyone before an answer`, JSON.stringify({ strip: r.strip, ga: r.ga.length, px: r.pxRaw.length, mc: r.mc.length })); await v.close();
		v = await visitor({ analytics: 'denied', marketing: 'denied' }); await v.go(p); r = await v.read();
		ok(!r.strip && r.ga.length === 0 && r.pxRaw.length === 0 && r.mc.length === 0, `${p}: answered No: no strip, nothing counted`); await v.close();
	}
	{ const v = await visitor({ analytics: 'granted', marketing: 'denied' }); await v.go('/songs/swaya?ref=ad'); await v.page.tap('.ad-hub .hub-main'); await v.page.waitForTimeout(250); const r = await v.read();
		ok(n(r.ga, 'spotify_click') === 1 && r.mc.length === 1 && r.pxRaw.length === 0, 'analytics only: Google and Metricool count, Meta gets nothing'); await v.close(); }
	{ const v = await visitor({ analytics: 'denied', marketing: 'granted' }); await v.go('/songs/swaya?ref=ad'); await v.page.tap('.ad-hub .hub-main'); await v.page.waitForTimeout(250); const r = await v.read();
		ok(r.ga.length === 0 && r.mc.length === 0 && n(r.px, 'SpotifyClick') === 1, 'marketing only: Meta gets the SpotifyClick, Google and Metricool get nothing'); await v.close(); }

	await browser.close();
	console.log(`\n${pass} passed, ${fails.length} failed`); if (fails.length) process.exit(1);
})().catch((e) => { console.error(e); process.exit(2); });
