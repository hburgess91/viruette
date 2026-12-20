// Screenshots of the Reception study at the three review sizes, plus the states worth checking.
//   node tools/study_shots.cjs <out-dir> [scale]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', 'studies', 'reception');
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.statusCode = 404; return res.end(); }
  res.setHeader('Content-Type', TYPES[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(res);
});
(async () => {
  const out = process.argv[2] || 'shots', scale = +(process.argv[3] || 0);
  fs.mkdirSync(out, { recursive: true });
  await new Promise((r) => server.listen(0, r));
  const url = `http://127.0.0.1:${server.address().port}/`;
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const sizes = [['phone-390', 390, 664, 3, true], ['phone-320', 320, 568, 2, true], ['desktop-1440', 1440, 789, 1, false], ['desktop-1920', 1920, 950, 1, false]];
  for (const [name, w, h, dpr, touch] of sizes) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale || dpr, hasTouch: touch, isMobile: touch });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(url); await p.waitForTimeout(700);
    await p.screenshot({ path: `${out}/${name}.png` });
    if (name === 'phone-390' || name === 'desktop-1440') {
      await p.locator('.desk .key').click(); await p.waitForTimeout(1300);
      await p.locator('.scene:visible [data-act="bell"]').click(); await p.waitForTimeout(500);
      await p.screenshot({ path: `${out}/${name}-playing.png` });
      await p.locator('.dock-play').click(); await p.waitForTimeout(1800);
      await p.screenshot({ path: `${out}/${name}-full.png`, fullPage: true });
      await p.locator('#menu-open').click(); await p.waitForTimeout(300);
      await p.screenshot({ path: `${out}/${name}-menu.png` });
    }
    const m = await p.evaluate(() => ({ s: getComputedStyle([...document.querySelectorAll('.scene')].find((e) => getComputedStyle(e).display !== 'none')).getPropertyValue('--s'), key: document.querySelector('.desk .key').getBoundingClientRect().bottom, vh: innerHeight }));
    console.log(name, JSON.stringify(m), errs.length ? errs : 'no errors');
    await ctx.close();
  }
  // reduced motion, and no scripts at all
  let ctx = await b.newContext({ viewport: { width: 390, height: 664 }, deviceScaleFactor: scale || 3, reducedMotion: 'reduce' });
  let p = await ctx.newPage(); await p.goto(url); await p.waitForTimeout(500); await p.screenshot({ path: `${out}/phone-390-reduced-motion.png` }); await ctx.close();
  ctx = await b.newContext({ viewport: { width: 390, height: 664 }, deviceScaleFactor: scale || 3, javaScriptEnabled: false });
  p = await ctx.newPage(); await p.goto(url); await p.waitForTimeout(500); await p.screenshot({ path: `${out}/phone-390-no-script.png` }); await ctx.close();
  await b.close(); server.close();
})();
