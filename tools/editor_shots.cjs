// Screenshots of the private editor running on this machine.  EDITOR_EMAIL=... EDITOR_PASSWORD=... node tools/editor_shots.cjs <out dir> [base url]
const { chromium } = require('playwright');
const out = process.argv[2], base = process.argv[3] || 'http://localhost:3210';
(async () => {
	const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage();
	p.setDefaultTimeout(120000);
	await p.goto(base + '/admin/login', { waitUntil: 'networkidle' });
	await p.fill('input[name="email"]', process.env.EDITOR_EMAIL); await p.fill('input[name="password"]', process.env.EDITOR_PASSWORD);
	await p.click('button[type="submit"]'); await p.waitForURL((u) => !u.pathname.endsWith('/login')); await p.waitForLoadState('networkidle');
	const shot = async (name, url, full = false) => { await p.goto(base + url, { waitUntil: 'networkidle' }); await p.waitForTimeout(1500); await p.screenshot({ path: `${out}/${name}.png`, fullPage: full }); console.log(name, await p.title()); };
	await shot('editor-1-dashboard', '/admin', true);
	await shot('editor-2-recordings', '/admin/collections/recordings?limit=10&where[fixture][equals]=true');
	// open the first fixture recording from the list
	await p.goto(base + '/admin/collections/recordings?limit=10&where[fixture][equals]=true', { waitUntil: 'networkidle' });
	const first = await p.locator('table tbody tr a').first().getAttribute('href');
	await shot('editor-3-recording', first, true);
	await shot('editor-4-grants', '/admin/collections/grants?limit=10&where[fixture][equals]=true');
	await shot('editor-5-front-desk', '/admin/globals/front-desk', true);
	await shot('editor-6-import-batches', '/admin/collections/import-batches');
	await b.close();
})();
