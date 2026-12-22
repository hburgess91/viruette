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

		await p.goto(base + '/cutting-room', { waitUntil: 'networkidle' }); await overflow('demos'); await shot('01-demos');
		check((await p.locator('.pick-group').count()) === 2, `${name} demos: two groups of sleeves (records, never released)`);
		check((await p.locator('section.shelf:not([hidden])').count()) === 1, `${name} demos: one shelf shown at a time`);
		check(audio.length === 0, `${name} demos: no audio fetched before a tap`);
		check((await p.locator('input[type=search]').count()) === 0, `${name} demos: no search box`);
		// on a phone the sleeves come first; a sleeve brings its songs up in their place
		const pick = async (g = 0) => { if (await p.locator('.shelf-back:visible').count()) { await p.locator('.shelf-back:visible').click(); await p.waitForTimeout(400); } await p.locator('.pick-group').nth(g).locator('.sleeve-pick').first().click(); await p.waitForTimeout(400); };
		if (name === 'phone') {
			check(!(await p.locator('.floor-main').isVisible()) && (await p.locator('.floor-side').isVisible()), `${name} demos: sleeves first, songs out of the way`);
			await pick(0); check((await p.locator('.floor-main').isVisible()) && !(await p.locator('.floor-side').isVisible()) && (await p.locator('.shelf-back:visible').count()) === 1, `${name} demos: a sleeve brings its songs up, with a way back`);
			await p.goBack(); await p.waitForTimeout(400); check(await p.locator('.floor-side').isVisible(), `${name} demos: back returns to the sleeves`);
		}
		await pick(0);

		check(audio.length === 0, `${name} records: no audio fetched before a tap`);
		const many = p.locator('section.shelf:not([hidden]) .song:has(button.song-more)').first();
		const title = (await many.locator('.song-title').innerText()).trim();
		check((await p.locator('button button, a button, button a').count()) === 0, `${name} records: no control inside another`);
		await many.locator('button.song-more').click();
		// opening is animated: the row changes a frame after the click, once the page has been pictured
		await many.locator('button.song-more[aria-expanded="true"]').waitFor({ timeout: 2000 }).catch(() => {});
		check((await many.locator('button.song-more').getAttribute('aria-expanded')) === 'true', `${name} records: opener reports open`);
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
		const prev = p.locator('.dock-step[aria-label="Previous"]'); if (await prev.isVisible()) { await prev.click(); await p.waitForTimeout(300); } // hidden on phones
		// browse elsewhere while it plays
		await p.locator('.keys a[href="/lyrics"]').click(); await p.waitForURL('**/lyrics'); await p.waitForTimeout(700);
		const s4 = await state(); check(!s4.paused && s4.t > 0, `${name} browsing: sound carries on across pages`);
		await p.locator('.keys a[href="/cutting-room"]').click(); await p.waitForURL('**/cutting-room**'); await p.waitForTimeout(500);
		await pick(1); await overflow('outtakes');
		check((await p.locator('section.shelf.outtakes:not([hidden])').count()) === 1 && /#unreleased-/.test(p.url()), `${name} picker: an era opens on its own, and the address follows`);
		check(!(await state()).paused, `${name} browsing: still playing on the outtakes shelf`);
		await shot('04-outtakes');
		// a song with one recording plays at once, and a shelf carries on to the next song
		const single = p.locator('section.shelf:not([hidden]) .song:not(:has(button.song-more))').first();
		await single.locator('.song-play').click();
		await p.waitForFunction((old) => { const a = document.querySelector('audio'); return a.currentSrc.split('/').pop() !== old && !a.paused; }, s4.src, { timeout: 15000 }).catch(() => {});
		const s5 = await state(); check(s5.src !== s4.src && !s5.paused, `${name} single recording: plays straight away`);
		const queued = await p.locator('.dock-step[aria-label="Next"]').isEnabled(); check(queued, `${name} shelf: more songs are lined up after it`);
		await p.waitForFunction(() => Number.isFinite(document.querySelector('audio').duration), null, { timeout: 15000 }).catch(() => {});
		await p.evaluate(() => { const a = document.querySelector('audio'); if (Number.isFinite(a.duration)) a.currentTime = Math.max(0, a.duration - 0.6); });
		await p.waitForFunction((old) => { const a = document.querySelector('audio'); return a.currentSrc.split('/').pop() !== old && !a.paused; }, s5.src, { timeout: 15000 }).catch(() => {});
		check((await state()).src !== s5.src, `${name} shelf: carries on to the next song by itself`);
		await p.locator('.dock-play').click(); await p.waitForTimeout(200); check((await state()).paused, `${name} pause works`);

		await p.goto(base + '/cutting-room#before-the-band', { waitUntil: 'networkidle' }); await p.waitForTimeout(300); await overflow('before'); await shot('05-before');
		check((await p.locator('section#before-the-band:not([hidden])').count()) === 1, `${name} address: #before-the-band opens that shelf`);
		await p.goto(base + '/cutting-room/records', { waitUntil: 'networkidle' }); await p.waitForURL('**/cutting-room'); check(true, `${name} old shelf address leads to the one page`);
		await p.waitForTimeout(300); await pick(0);
		const link = '/cutting-room/' + (await p.locator('section.shelf:not([hidden]) .song:has(button.song-more)').first().getAttribute('id')).replace(/^song-/, '');
		// a song's title plays it
		await p.locator('section.shelf:not([hidden]) .song-title').nth(2).click(); await p.waitForTimeout(400);
		check(await p.locator('section.shelf:not([hidden]) .song.playing').count() === 1, `${name} records: clicking a title plays that song`);
		// old song addresses lead to the song in the list, its versions open
		await p.goto(base + link); await p.waitForURL('**/cutting-room#song-*'); await p.waitForTimeout(500);
		const slug = link.split('/').pop();
		check(await p.locator(`#song-${slug}:visible`).count() === 1 && await p.locator(`#takes-${slug}`).count() === 1, `${name} old song address: shows the song in the list, versions open (${slug})`);
		await overflow('song'); await shot('06-song');
		const r = await p.request.get(base + '/demos'); check(r.ok() && /cutting-room/.test(await r.text()), `${name} old /demos address leads to the new room`);
		await ctx.close();
	}
	await b.close();
	console.log(notes.join('\n')); console.log(problems.length ? '\n' + problems.join('\n') : '\nall cutting-room checks passed');
	process.exit(problems.length ? 1 : 0);
})();
