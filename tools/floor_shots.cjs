// Walks the cutting room floor in a real browser, checks the listening promises, and takes pictures.
//   node tools/floor_shots.cjs <out dir> [base url]
// For a preview behind the password gate, put the password in PREVIEW_PASSWORD.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const out = path.resolve(process.argv[2] || 'floor-shots'), base = process.argv[3] || 'http://localhost:4173';
fs.mkdirSync(out, { recursive: true });
const problems = [], notes = [];
const check = (ok, what) => { (ok ? notes : problems).push(`${ok ? 'ok  ' : 'FAIL'} ${what}`); };
(async () => {
	const b = await chromium.launch();
	for (const [name, opts] of [['desktop', { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }], ['phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]]) {
		const ctx = await b.newContext(opts), p = await ctx.newPage();
		if (process.env.PREVIEW_PASSWORD) { await p.goto(base + '/'); await p.fill('#pw', process.env.PREVIEW_PASSWORD); await Promise.all([p.waitForNavigation(), p.click('button[type=submit]')]); }
		const audio = []; p.on('request', (r) => { if (/\/media\/(demos|audio)\//.test(r.url())) audio.push(r.url()); });
		p.on('console', (m) => { if (m.type() === 'error') problems.push(`FAIL ${name} console: ${m.text().slice(0, 140)}`); });
		p.on('requestfailed', (r) => { if (!/\/media\//.test(r.url())) problems.push(`FAIL ${name} request failed: ${r.url()}`); });
		const shot = (n, full = true) => p.screenshot({ path: path.join(out, `${n}-${name}.png`), fullPage: full });
		const overflow = async (where) => check(await p.evaluate((w) => document.documentElement.scrollWidth <= window.innerWidth + 1 && window.innerWidth === w, opts.viewport.width), `${name} ${where}: no sideways scrolling or zooming out`);
		const state = () => p.evaluate(() => { const a = document.querySelector('audio'); return { paused: a.paused, t: a.currentTime, src: a.currentSrc.split('/').pop() }; });

		await p.goto(base + '/cutting-room', { waitUntil: 'networkidle' }); await overflow('entrance'); await shot('01-entrance');
		check((await p.locator('.plates .plate').count()) === 3, `${name} entrance: three collections`);
		check(audio.length === 0, `${name} entrance: no audio fetched before a tap`);
		await p.fill('.find input', 'version 2'); await p.waitForTimeout(150);
		const n = await p.locator('.find .song').count(); check(n > 0 && n < 40, `${name} search: "version 2" finds ${n} songs`);
		check(/q=version(\+|%20)2/.test(p.url()), `${name} search: the address carries the search`);
		await shot('02-search');

		await p.goto(base + '/cutting-room/records', { waitUntil: 'networkidle' }); await overflow('records');
		check(audio.length === 0, `${name} records: no audio fetched before a tap`);
		const many = p.locator('.song:has(.song-more)').first();
		const title = (await many.locator('.song-name a').innerText()).trim();
		check((await p.locator('button button, a button, button a').count()) === 0, `${name} records: no control inside another`);
		await many.locator('.song-more').click();
		check((await many.locator('.song-more').getAttribute('aria-expanded')) === 'true', `${name} records: opener reports open`);
		const takes = await many.locator('.take').count(); check(takes > 1, `${name} records: "${title}" opens to ${takes} recordings`);
		await many.locator('.take-play').first().click();
		await p.waitForFunction(() => { const a = document.querySelector('audio'); return !a.paused && a.currentTime > 0.4; }, null, { timeout: 15000 }).catch(() => {});
		const s1 = await state(); check(!s1.paused && s1.t > 0, `${name} play: a version plays (${s1.t.toFixed(1)} s)`);
		check(audio.length === 1, `${name} play: one audio file fetched (${audio.length})`);
		const sub = (await p.locator('.dock-sub').innerText()).trim(); check(sub.length > 3 && / \/ /.test(sub), `${name} dock: shows version and date ("${sub}")`);
		check((await p.locator('.dock-title').innerText()).trim().toLowerCase() === title.toLowerCase(), `${name} dock: shows the song`);
		await shot('03-records-playing', false);
		// seek with the slider, as a keyboard or a finger would
		const to = await p.locator('.dock-seek input').evaluate((el) => { const to = Math.min(20, Math.floor(Number(el.max) / 2)); el.value = String(to); el.dispatchEvent(new Event('input', { bubbles: true })); return to; });
		await p.waitForTimeout(400); const s2 = await state(); check(s2.t >= to - 1, `${name} seek: jumps to ${to} s (${s2.t.toFixed(1)} s)`);
		// next stops this recording and starts another
		await p.locator('.dock-step[aria-label="Next"]').click();
		await p.waitForFunction((old) => { const a = document.querySelector('audio'); return a.currentSrc.split('/').pop() !== old && !a.paused && a.currentTime > 0.2; }, s2.src, { timeout: 15000 }).catch(() => {});
		const s3 = await state(); check(s3.src !== s2.src && !s3.paused, `${name} next: the next version plays and the first has stopped`);
		check((await p.evaluate(() => document.querySelectorAll('audio').length)) === 1, `${name} one sound source on the page`);
		await p.locator('.dock-step[aria-label="Previous"]').click(); await p.waitForTimeout(300);
		// browse elsewhere while it plays
		await p.locator('.crumb a').nth(1).click(); await p.waitForURL('**/cutting-room'); await p.waitForTimeout(700);
		const s4 = await state(); check(!s4.paused && s4.t > 0, `${name} browsing: sound carries on across pages`);
		await p.locator('.plates .plate').nth(1).click(); await p.waitForURL('**/outtakes'); await p.waitForTimeout(300); await overflow('outtakes');
		check(!(await state()).paused, `${name} browsing: still playing on the outtakes shelf`);
		await shot('04-outtakes');
		// a song with one recording plays at once, and a shelf carries on to the next song
		const single = p.locator('.song:not(:has(.song-more))').first();
		await single.locator('.btn.lamp').click();
		await p.waitForFunction((old) => { const a = document.querySelector('audio'); return a.currentSrc.split('/').pop() !== old && !a.paused; }, s4.src, { timeout: 15000 }).catch(() => {});
		const s5 = await state(); check(s5.src !== s4.src && !s5.paused, `${name} single recording: plays straight away`);
		const queued = await p.locator('.dock-step[aria-label="Next"]').isEnabled(); check(queued, `${name} shelf: more songs are lined up after it`);
		await p.waitForFunction(() => Number.isFinite(document.querySelector('audio').duration), null, { timeout: 15000 }).catch(() => {});
		await p.evaluate(() => { const a = document.querySelector('audio'); if (Number.isFinite(a.duration)) a.currentTime = Math.max(0, a.duration - 0.6); });
		await p.waitForFunction((old) => { const a = document.querySelector('audio'); return a.currentSrc.split('/').pop() !== old && !a.paused; }, s5.src, { timeout: 15000 }).catch(() => {});
		check((await state()).src !== s5.src, `${name} shelf: carries on to the next song by itself`);
		await p.locator('.dock-play').click(); await p.waitForTimeout(200); check((await state()).paused, `${name} pause works`);

		await p.goto(base + '/cutting-room/before-viruette', { waitUntil: 'networkidle' }); await overflow('before'); await shot('05-before');
		await p.goto(base + '/cutting-room/records', { waitUntil: 'networkidle' });
		const link = await p.locator('.song:has(.song-more) .song-name a').first().getAttribute('href');
		await p.goto(base + link, { waitUntil: 'networkidle' }); await overflow('song'); await shot('06-song');
		const takeLink = await p.locator('.take-no').nth(1).getAttribute('href');
		await p.goto(base + takeLink, { waitUntil: 'networkidle' });
		check((await p.locator('.take.marked').count()) === 1, `${name} take address: opens with that take marked (${takeLink.split('/').slice(-1)})`);
		await shot('07-take');
		const r = await p.request.get(base + '/demos'); check(r.ok() && /cutting-room/.test(await r.text()), `${name} old /demos address leads to the new room`);
		await ctx.close();
	}
	await b.close();
	console.log(notes.join('\n')); console.log(problems.length ? '\n' + problems.join('\n') : '\nall cutting-room checks passed');
	process.exit(problems.length ? 1 : 0);
})();
