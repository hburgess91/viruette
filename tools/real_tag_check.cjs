// The local build, run against the REAL Google and Meta scripts, without anything reaching either account.
// node tools/real_tag_check.cjs http://localhost:4182        (a build made with tools/live_env.sh)
// node tools/real_tag_check.cjs https://viruette.com         (the published site itself, after a publish)
// Why this exists: the other checks use stand-ins for gtag and fbq, and a stand-in does what it is told. Google's real tag
// does not: on 25 December 2026 it was found to send a page view of its own, ignoring the site's instruction not to. This
// check serves the local build under the public address (so the site's trackers switch on), lets the real scripts load,
// and answers every event request itself (Google's /g/collect with an empty 204, Meta's /tr and Metricool's count are
// stopped), reading what each one would have carried.
const { chromium, devices } = require('playwright'); const crypto = require('crypto');
const LOCAL = process.argv[2] || 'http://localhost:4182', LIVE = 'https://viruette.com';
let pass = 0, fail = 0; const ok = (c, name, detail) => { if (c) pass++; else { fail++; console.log('  FAIL', name, detail === undefined ? '' : String(detail).slice(0, 900)); } };
(async () => { const b = await chromium.launch();
  const visitor = async ({ free = true } = {}) => { // as an iPhone: Meta's script sends nothing at all to a browser that calls itself headless
    const c = await b.newContext({ ...devices['iPhone 14'] }); const p = await c.newPage();
    const ga = [], raw = [], fb = [], mc = [], warn = []; let gtagLoads = 0;
    // the local build, under the public address
    await c.route(LIVE + '/**', async (r) => { const u = new URL(r.request().url()); try { const res = await r.fetch({ url: LOCAL + u.pathname + u.search });
      // the mark the Worker gives a visitor who is not asked is set here by hand, either way
      if (r.request().resourceType() === 'document') { const t = (await res.text()).replace('data-consent="free" ', ''); return r.fulfill({ response: res, body: free ? t.replace('<html ', '<html data-consent="free" ') : t }); } r.fulfill({ response: res }); } catch { r.abort(); } });
    await c.route((u) => /google-analytics\.com$|doubleclick\.net$|(^|\.)google\.com$/.test(u.hostname), (r) => { const q = r.request(), u = new URL(q.url()), base = Object.fromEntries(u.searchParams); raw.push(q.url() + '\n' + (q.postData() || ''));
      const lines = (q.postData() || '').split(/\r?\n/).filter(Boolean); for (const l of lines.length ? lines : ['']) ga.push({ _host: u.hostname, ...base, ...Object.fromEntries(new URLSearchParams(l)) }); r.fulfill({ status: 204, body: '' }); });
    await c.route((u) => /(^|\.)facebook\.com$/.test(u.hostname), (r) => { fb.push(r.request().url() + '\n' + (r.request().postData() || '')); r.abort(); });
    await c.route('https://tracker.metricool.com/c3po.jpg*', (r) => { mc.push(new URL(r.request().url()).searchParams.get('u')); r.abort(); });
    await c.route((u) => /spotify\.com$|instagram\.com$|substack\.com$|youtube\.com$|apple\.com$|bandcamp\.com$|cloudflareinsights\.com$/.test(u.hostname), (r) => r.abort());
    c.on('request', (r) => { if (r.url().includes('googletagmanager.com/gtag/js')) gtagLoads++; });
    p.on('console', (m) => { if (m.type() === 'warning' && /pixel|analytics|google/i.test(m.text())) warn.push(m.text().slice(0, 200)); });
    const settle = (ms = 6500) => p.waitForTimeout(ms); // Google's tag holds events for up to five seconds before sending
    const ev = (name) => ga.filter((e) => e.en === name);
    const tapOut = async (sel) => { const [n] = await Promise.all([c.waitForEvent('page', { timeout: 5000 }).catch(() => null), p.locator(sel).first().tap()]); if (n) await n.close().catch(() => {}); };
    return { c, p, ga, raw, fb, mc, warn, ev, settle, tapOut, loads: () => gtagLoads, close: () => c.close() }; };
  const AD = '/songs/swaya?utm_source=instagram&utm_medium=paid_social&utm_campaign=viruette_swaya&utm_content=swaya_chorus&utm_term=Instagram_Reels&fbclid=AbCdEf123';
  const clean = LIVE + '/songs/swaya?utm_source=instagram&utm_medium=paid_social&utm_campaign=viruette_swaya&utm_content=swaya_chorus&utm_term=Instagram_Reels';

  console.log('1. Landing page, a visitor who is not asked');
  { const v = await visitor(); await v.p.goto(LIVE + AD, { waitUntil: 'networkidle' }); await v.settle();
    ok(v.loads() === 1, 'Google\'s tag is loaded once', v.loads());
    let pv = v.ev('page_view'); ok(pv.length === 1, 'ONE page view on arrival: the tag sends none of its own', JSON.stringify(pv.map((e) => ({ dl: e.dl, kind: e['ep.page_kind'], gcs: e.gcs }))));
    ok(pv[0] && pv[0].tid === 'G-PTZZ8PFWSG' && pv[0].dl === clean && pv[0]['ep.page_kind'] === 'landing' && pv[0]['ep.song_slug'] === 'swaya' && pv[0]['ep.creative_id'] === 'swaya_chorus' && pv[0]['ep.ad_campaign'] === 'viruette_swaya' && !pv[0].ci && pv[0]['ep.traffic_source'] === 'instagram' && pv[0]['ep.traffic_medium'] === 'paid_social' && pv[0]['ep.placement'] === 'instagram_reels', 'that page view has the cleaned address and every label', JSON.stringify(pv[0] && Object.fromEntries(Object.entries(pv[0]).filter(([k]) => k === 'dl' || k === 'tid' || k.startsWith('ep.')))));
    ok(v.ga.every((e) => e.gcs === 'G101' && e.npa === '1'), 'every hit: analytics storage granted, advertising storage denied, no ad personalisation', JSON.stringify(v.ga.map((e) => [e.en, e.gcs, e.npa])));
    ok(!v.raw.join('\n').includes('fbclid') && !v.raw.join('\n').includes('AbCdEf123'), 'fbclid reaches Google in no request');
    ok(v.ga.every((e) => e._host === 'www.google-analytics.com'), 'hits go to Google Analytics only (no advertising or signals host)', [...new Set(v.ga.map((e) => e._host))].join(','));
    await v.tapOut('.ad-hub a[data-spotify-track]'); await v.settle();
    const sc = v.ev('spotify_click'); ok(sc.length === 1 && sc[0]['ep.song_slug'] === 'swaya' && sc[0]['ep.creative_id'] === 'swaya_chorus' && sc[0]['ep.link_destination'] === 'track' && sc[0].dl === clean, 'a Spotify tap: one spotify_click, labelled', JSON.stringify(sc));
    await v.tapOut('.ad-hub a[data-ga="instagram_click"]'); await v.settle();
    ok(v.ev('instagram_click').length === 1 && v.ev('spotify_click').length === 1 && v.ev('page_view').length === 1, 'an Instagram tap: one instagram_click, nothing repeated');
    // the mailing list: the address typed must reach Google in no form, plain or hashed
    const mail = 'tester.person@example.org', hash = crypto.createHash('sha256').update(mail).digest('hex');
    await v.p.locator('.ad-hub input[type="email"]').fill(mail); await v.tapOut('.ad-hub form button'); await v.settle();
    const all = v.raw.join('\n') + v.fb.join('\n') + v.mc.join('\n');
    ok(v.ev('mailing_list_submit').length === 1 && v.ev('mailing_list_submit')[0]['ep.form_location'] === 'landing', 'the sign-up form: one mailing_list_submit', JSON.stringify(v.ga.map((e) => e.en)));
    ok(!all.includes('tester') && !all.includes('example.org') && !all.includes(hash) && !/[?&\n](em|ep\.user_data|_user_data|ecid)=/.test(all) && !v.ev('form_submit').length && !v.ev('form_start').length, 'the address typed reaches nobody: not plain, not hashed, and Google\'s own form events are off', JSON.stringify(v.ga.map((e) => e.en)));
    await v.p.locator('a.brand').first().tap(); await v.settle();
    pv = v.ev('page_view'); ok(pv.length === 2 && pv[1].dl === LIVE + '/' && pv[1]['ep.page_kind'] === 'site' && pv[1].dr === clean, 'on to the full site: one more page view, for the home page', JSON.stringify(pv.map((e) => ({ dl: e.dl, dr: e.dr, kind: e['ep.page_kind'] }))));
    ok(v.mc.length === 2 && v.mc[0] === clean && v.mc[1] === LIVE + '/', 'Metricool: one count per page, cleaned address', JSON.stringify(v.mc));
    const fbEv = v.fb.map((x) => Object.fromEntries(new URL(x.split('\n')[0]).searchParams)).filter((e) => e.ev);
    if (v.warn.some((w) => /unavailable on this website/.test(w))) ok(false, 'Meta accepts the pixel on this website', v.warn[0]);
    else { const pvs = fbEv.filter((e) => e.ev === 'PageView'), scs = fbEv.filter((e) => e.ev === 'SpotifyClick');
      ok(pvs.length === 1 && pvs[0].id === '1901643983573691', 'Meta: one PageView for the song page, none for the home page', JSON.stringify(fbEv.map((e) => e.ev)));
      ok(scs.length === 1 && scs[0]['cd[song_slug]'] === 'swaya' && /^[A-Za-z0-9]{22}$/.test(scs[0]['cd[spotify_track_id]'] || '') && scs[0]['cd[utm_campaign]'] === 'viruette_swaya' && scs[0]['cd[utm_content]'] === 'swaya_chorus' && scs[0]['cd[utm_source]'] === 'instagram', 'Meta: one SpotifyClick, with the song, track and advert labels', JSON.stringify(scs));
      ok(fbEv.every((e) => !Object.keys(e).some((k) => /^ud\[|^udff\[/.test(k))) && fbEv.length === 2, 'Meta: only those two events, and no visitor details with either', JSON.stringify(fbEv.map((e) => [e.ev, Object.keys(e).filter((k) => /^ud/.test(k))]))); }
    ok(!v.fb.join('\n').includes('tester') && !v.fb.join('\n').includes(hash), 'nothing typed reaches Meta');
    await v.close(); }

  console.log('2. Ordinary pages, a visitor who is not asked');
  { const v = await visitor(); await v.p.goto(LIVE + '/?fbclid=ZzZz999', { waitUntil: 'networkidle' }); await v.settle();
    await v.p.evaluate(() => document.querySelector('a[href="/music"]').click()); await v.settle();
    await v.p.evaluate(() => document.querySelector('a[href="/"]').click()); await v.settle();
    const pv = v.ev('page_view'); ok(pv.length === 3 && pv[0].dl === LIVE + '/' && pv[1].dl === LIVE + '/music' && pv[2].dl === LIVE + '/' && pv.every((e) => e['ep.page_kind'] === 'site'), 'home, Listen, home: three page views, one each', JSON.stringify(pv.map((e) => e.dl)));
    ok(v.loads() === 1 && !v.raw.join('\n').includes('ZzZz999'), 'one tag for the whole visit; fbclid kept from Google');
    ok(!v.fb.length, 'no Meta request away from song pages', v.fb.length);
    // every other event's details must survive Google's real tag under the names the reports use
    await v.p.goto(LIVE + '/songs/swaya', { waitUntil: 'networkidle' }); await v.settle();
    ok(v.ev('lyrics_view').length === 1 && v.ev('lyrics_view')[0]['ep.song_slug'] === 'swaya', 'a full song page: lyrics_view, with the song', JSON.stringify(v.ga.map((e) => e.en)));
    await v.p.locator('button[aria-label^="Play "]').first().tap(); await v.settle();
    const sp = v.ev('song_play'); ok(sp.length === 1 && sp[0]['ep.item_title'] && sp[0]['ep.item_id'] && sp[0]['ep.song_slug'] === 'swaya', 'a play: song_play with its title and id', JSON.stringify(sp.map((e) => Object.fromEntries(Object.entries(e).filter(([k]) => k.startsWith('ep.'))))));
    await v.p.goto(LIVE + '/videos', { waitUntil: 'networkidle' }); const reel = v.p.locator('button.reel-item').first();
    if (await reel.count()) { await reel.tap(); await v.settle(); const vp = v.ev('video_play'); ok(vp.length === 1 && vp[0]['ep.video_title'] && vp[0]['ep.video_id'], 'a video: video_play with its title and id', JSON.stringify(vp.map((e) => Object.fromEntries(Object.entries(e).filter(([k]) => k.startsWith('ep.')))))); }
    const names = [...new Set(v.ga.map((e) => e.en))]; console.log('   event names seen in this visit:', names.join(', '));
    await v.close(); }

  console.log('3. A visitor in the UK or EU');
  { let v = await visitor({ free: false }); await v.p.goto(LIVE + AD, { waitUntil: 'networkidle' }); await v.settle(3000);
    await v.tapOut('.ad-hub a[data-spotify-track]'); await v.settle(3000);
    ok(v.loads() === 0 && !v.ga.length && !v.fb.length && !v.mc.length && (await v.p.locator('.consent').count()) === 1 && !(await v.p.evaluate(() => document.cookie)), 'not answered: the strip shows; no script, request or cookie, even after a Spotify tap', JSON.stringify([v.loads(), v.ga.length, v.fb.length, v.mc.length]));
    await v.p.locator('.consent button', { hasText: /^\s*Yes\s*$/ }).tap(); await v.settle();
    const pv = v.ev('page_view'); ok(v.loads() === 1 && pv.length === 1 && pv[0].dl === clean && pv[0]['ep.page_kind'] === 'landing' && !v.ev('spotify_click').length, 'Yes: one page view for the page being looked at; the earlier tap is not sent', JSON.stringify(v.ga.map((e) => e.en)));
    await v.close();
    v = await visitor({ free: false }); await v.p.goto(LIVE + AD, { waitUntil: 'networkidle' }); await v.p.locator('.consent button', { hasText: /^\s*No\s*$/ }).tap(); await v.tapOut('.ad-hub a[data-spotify-track]'); await v.settle(3000);
    ok(v.loads() === 0 && !v.ga.length && !v.fb.length && !v.mc.length, 'No: nothing loads and nothing is sent'); await v.close(); }

  console.log(`\n${pass} passed, ${fail} failed`); await b.close(); process.exit(fail ? 1 : 0); })();
