// Screenshots of the public journey at phone and desktop sizes.  node tools/journey_shots.cjs <out dir> [base url]
const { chromium } = require('playwright');
const out = process.argv[2], base = process.argv[3] || 'http://localhost:4173';
const PAGES = [
	['1-front-desk', '/'], ['2-music', '/music'], ['3-release', '/releases/fixture-release'],
	['4-recording', '/recordings/rec_1maatf0x3k7rdy9s'], ['4c-recording-notes', '/recordings/rec_1maatf0wk1e13tx8'], ['5-object', '/objects/fixture-setlist-sheet'], ['6-press-kit', '/epk'],
	['7-song', '/songs/fixture-song-one'], ['7b-lyrics', '/lyrics'], ['8-shows', '/shows'], ['9-show', '/shows/shw_1maatf1g0g6r40r5'], ['10-cutting-room', '/cutting-room'], ['10b-records', '/cutting-room/records'], ['10c-outtakes', '/cutting-room/outtakes'], ['10d-before', '/cutting-room/before-viruette'], ['10e-song', '/cutting-room/fixture-song-one'], ['11-directory', '/directory']
];
const SIZES = [['phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }], ['desktop', { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }]];
(async () => {
	const b = await chromium.launch(); const problems = [];
	for (const [size, opts] of SIZES) {
		const ctx = await b.newContext(opts), p = await ctx.newPage();
		p.on('console', (m) => m.type() === 'error' && problems.push(`${size} ${p.url()} ${m.text()}`));
		p.on('pageerror', (e) => problems.push(`${size} ${p.url()} ${e.message}`));
		p.on('response', (r) => r.status() >= 400 && problems.push(`${size} ${r.status()} ${r.url()}`));
		for (const [name, url] of PAGES) {
			await p.goto(base + url, { waitUntil: 'networkidle' });
			const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
			if (over > 0) problems.push(`${size} ${url} overflows by ${over}px`);
			await p.screenshot({ path: `${out}/${size}-${name}.png`, fullPage: true });
		}
		// the journey with sound: play on the recording page, then walk on and check it keeps going
		await p.goto(base + PAGES[3][1], { waitUntil: 'networkidle' });
		await p.locator('.deck .play, .deck button').first().click(); await p.waitForTimeout(1500);
		await p.screenshot({ path: `${out}/${size}-4b-recording-playing.png`, fullPage: false });
		const before = await p.evaluate(() => { const a = document.querySelector('audio'); return { paused: a.paused, t: a.currentTime, src: a.currentSrc.split('/').pop() }; });
		await p.locator('a[href^="/objects/"]').first().click(); await p.waitForURL('**/objects/**'); await p.waitForTimeout(800);
		const after = await p.evaluate(() => { const a = document.querySelector('audio'); return { paused: a.paused, t: a.currentTime }; });
		await p.screenshot({ path: `${out}/${size}-5b-object-while-playing.png`, fullPage: false });
		console.log(size, 'sound', JSON.stringify(before), '-> next page', JSON.stringify(after));
		await ctx.close();
	}
	await b.close();
	console.log(problems.length ? problems.join('\n') : 'no console errors, failed requests or sideways overflow');
})();
