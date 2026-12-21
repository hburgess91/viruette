// Keyboard, no-script and target-size checks on the built site.  node tools/access_checks.cjs [base url]
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://localhost:4173';
const PAGES = ['/', '/music', '/videos', '/timeline', '/releases/fixture-release', '/recordings/rec_1maatf0x3k7rdy9s', '/objects/fixture-setlist-sheet', '/epk', '/lyrics', '/songs/fixture-song-one', '/shows', '/cutting-room', '/cutting-room/records', '/cutting-room/outtakes', '/cutting-room/before-viruette', '/cutting-room/fixture-song-one', '/directory', '/photos'];
(async () => {
	const b = await chromium.launch(); const out = [];
	// 1. without scripts every page still has its heading, its links and its content
	let ctx = await b.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } }), p = await ctx.newPage();
	for (const u of PAGES) { await p.goto(base + u); const h = await p.locator('h1, .brand-name').first().innerText(), links = await p.locator('main a[href]').count(); if (!h || !links) out.push(`no-script ${u}: heading "${h}", ${links} links`); }
	await ctx.close();
	// 2. small touch targets and unlabelled controls, phone size
	ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }); p = await ctx.newPage();
	for (const u of PAGES) {
		await p.goto(base + u, { waitUntil: 'networkidle' });
		const bad = await p.evaluate(() => [...document.querySelectorAll('a[href], button, input')].filter((e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (!r.width || s.visibility === 'hidden' || e.closest('dialog:not([open])') || e.classList.contains('skip')) return false; const inline = s.display === 'inline' && e.closest('p, figcaption, li'); return (!inline && (r.height < 24 || r.width < 24)) || !(e.innerText || e.getAttribute('aria-label') || e.labels?.length || '').toString().trim(); }).map((e) => `${e.tagName} "${(e.innerText || e.getAttribute('aria-label') || '').slice(0, 30)}" ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`));
		if (bad.length) out.push(`targets ${u}: ${bad.join('; ')}`);
		const imgs = await p.locator('main img:not([alt])').count(); if (imgs) out.push(`${u}: ${imgs} images without alt`);
	}
	await ctx.close();
	// 3. keyboard: skip link first, play with Enter, then the header's links in order
	ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); p = await ctx.newPage();
	await p.goto(base + '/recordings/rec_1maatf0x3k7rdy9s', { waitUntil: 'networkidle' });
	await p.keyboard.press('Tab'); const first = await p.evaluate(() => document.activeElement.className); if (!/skip/.test(first)) out.push(`keyboard: first stop is "${first}", not the skip link`);
	await p.locator('.deck button').first().focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(900);
	if (await p.evaluate(() => document.querySelector('audio').paused)) out.push('keyboard: Enter on the play key did not start playback');
	await p.keyboard.press('Enter'); await p.waitForTimeout(200); if (!(await p.evaluate(() => document.querySelector('audio').paused))) out.push('keyboard: Enter did not pause');
	const nav = await p.evaluate(() => [...document.querySelectorAll('header nav a')].map((a) => a.innerText.trim()));
	if (nav.length < 3 || nav.length > 7) out.push(`header: ${nav.length} links (${nav.join(', ')})`);
	await p.locator('header .brand').focus(); await p.keyboard.press('Tab');
	if ((await p.evaluate(() => document.activeElement.innerText.trim())) !== nav[0]) out.push('keyboard: Tab from the name does not reach the first header link');
	// a shared moment opens paused at that moment
	await p.goto(base + '/recordings/rec_1maatf0x3k7rdy9s#t=12', { waitUntil: 'networkidle' }); await p.waitForTimeout(400);
	const cue = await p.evaluate(() => ({ paused: document.querySelector('audio').paused, label: document.querySelector('.deck').innerText })); if (!cue.paused || !/0:12/.test(cue.label)) out.push(`cue link: paused=${cue.paused}`);
	await ctx.close();
	// 4. photos: a frame opens with Enter, the arrows turn it, Escape closes it and gives focus back to the frame
	ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); p = await ctx.newPage();
	await p.goto(base + '/photos', { waitUntil: 'networkidle' });
	if (await p.locator('.sheet-card').count()) {
		await p.locator('.sheet-card').first().click(); await p.waitForLoadState('networkidle');
		await p.locator('.frame').first().focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(600);
		if (!(await p.locator('.lightbox[role=dialog]').count())) out.push('photos: Enter on a frame did not open it');
		else {
			if (!(await p.locator('.lightbox img[alt]:not([alt=""])').count())) out.push('photos: the open frame has no description');
			await p.keyboard.press('ArrowRight'); await p.waitForTimeout(500); if (!/#2$/.test(p.url())) out.push(`photos: ArrowRight did not move to frame 2 (${p.url()})`);
			await p.keyboard.press('Escape'); await p.waitForTimeout(500);
			if (await p.locator('.lightbox').count()) out.push('photos: Escape did not close the viewer');
			if (!(await p.evaluate(() => document.activeElement?.classList.contains('frame')))) out.push('photos: focus did not return to the contact sheet');
		}
		const sub = new URL(p.url()).pathname; if (!PAGES.includes(sub)) PAGES.push(sub);
	}
	await ctx.close();
	// (no reduced-motion check: the owner chose one animated site for everyone, 21 December 2026)
	await b.close(); console.log(out.length ? out.join('\n') : `all checks passed on ${PAGES.length} pages`);
})();
