// The built site, served by a Cloudflare Worker from Workers KV. It began as a password-gated preview.
// With the plain variable PUBLIC_HOST set (the public domain), any other host redirects there, and only that host may be indexed.
// Every request, pages and sound alike, passes the gate. The password is the Worker secret PREVIEW_PASSWORD.
// With the plain variable OPEN set to "1" (the owner's choice) there is no gate; with neither, nothing is served. A correct password sets a signed cookie for 90 days, which changes with the password.
// Pages, scripts, styles and art come inside the Worker (site.bin, indexed by site.txt); media/ is stored under its
// path in the KV namespace bound as FILES (see deploy.py beside this file).
import SITE from './site.bin';
import INDEX_TEXT from './site.txt';
const INDEX = JSON.parse(INDEX_TEXT);
const COOKIE = 'viruette_preview';
const enc = new TextEncoder();
const TYPES = { html: 'text/html; charset=utf-8', json: 'application/json', js: 'text/javascript', css: 'text/css', png: 'image/png', jpg: 'image/jpeg',
	webp: 'image/webp', svg: 'image/svg+xml', woff2: 'font/woff2', mp3: 'audio/mpeg', m4a: 'audio/mp4', txt: 'text/plain; charset=utf-8', xml: 'application/xml', ico: 'image/x-icon' };
const open = { 'Strict-Transport-Security': 'max-age=31536000', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Content-Type-Options': 'nosniff' };
const hidden = { 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff' };
const quiet = hidden;

async function sign(secret, message) {
	const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
	return [...new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(message)))].map((b) => b.toString(16).padStart(2, '0')).join('');
}
const safeBack = (v) => { const s = String(v || '/'); return s.startsWith('/') && !s.startsWith('//') && !s.startsWith('/\\') ? s : '/'; };
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function loginPage(back, wrong) {
	return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>Viruette Municipal Archive</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#2e1a14;color:#f2e6c8;font:18px/1.4 Georgia,serif}
form{background:#f2e6c8;color:#2e1a14;padding:28px 26px;border:6px double #2e1a14;max-width:320px;width:calc(100% - 64px);box-shadow:0 0 0 4px #e3b04b}
h1{font:bold 15px/1.3 "Courier New",monospace;letter-spacing:.14em;text-transform:uppercase;margin:0 0 14px}
label{display:block;font:14px "Courier New",monospace;margin-bottom:6px}input{box-sizing:border-box;width:100%;font:18px Georgia,serif;padding:8px;border:2px solid #2e1a14;background:#fffaf0}
button{margin-top:14px;font:bold 15px "Courier New",monospace;letter-spacing:.1em;text-transform:uppercase;padding:9px 16px;background:#2e1a14;color:#f2e6c8;border:0;cursor:pointer}
p{color:#a8322d;font:14px "Courier New",monospace;margin:10px 0 0}</style>
<form method="post" action="/__preview-login"><h1>Viruette Municipal Archive<br>Private preview</h1>
<label for="pw">Password</label><input id="pw" name="password" type="password" autocomplete="current-password" required autofocus>
<input type="hidden" name="back" value="${esc(back)}"><button type="submit">Enter</button>${wrong ? '<p role="alert">That password is not right.</p>' : ''}</form></html>`,
		{ status: 401, headers: { 'Content-Type': TYPES.html, 'Cache-Control': 'no-store', ...quiet } });
}

// ---- who must be asked before marketing tracking ----
// The owner's rule: visitors in the UK and the EU are asked before the site's Meta pixel does anything; nobody else is asked.
// Cloudflare tells the Worker which country a request comes from. When that country is known and is not one of those below,
// the page's <html> gets data-consent="free", which lib/consent.ts reads. With no such mark the page asks first, so an unknown
// country, a hidden one, or any fault here ends in asking. The country is used for this and kept nowhere.
// >>> ask-first rule (tools/ad_view_test.cjs runs the lines between these two marks)
// The EU's 27, the rest of the EEA (IS LI NO), the UK with its Crown Dependencies and Gibraltar, Switzerland, and the EU's
// outlying territories that have codes of their own.
const ASK_FIRST = new Set('AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB GG JE IM GI CH AX GF GP MQ RE YT MF BL PM'.split(' '));
const freeToCount = (cf) => !!cf && typeof cf.country === 'string' && /^[A-Z]{2}$/.test(cf.country) && cf.country !== 'XX' && cf.isEUCountry !== '1' && !ASK_FIRST.has(cf.country);
function marked(bytes, cf) {
	try {
		if (!freeToCount(cf)) return bytes;
		const html = new TextDecoder().decode(bytes), i = html.indexOf('<html ');
		return i < 0 || i > 200 ? bytes : new TextEncoder().encode(html.slice(0, i + 6) + 'data-consent="free" ' + html.slice(i + 6));
	} catch { return bytes; }
}
// <<< ask-first rule

// The static build writes /x as x.html and /x/ as x/index.html or x.html.
function candidates(pathname) {
	let p = decodeURIComponent(pathname).replace(/^\/+/, '');
	if (p === '' ) return ['index.html'];
	if (p.endsWith('/')) { p = p.slice(0, -1); return [`${p}/index.html`, `${p}.html`]; }
	return /\.[a-z0-9]+$/i.test(p.split('/').pop()) ? [p] : [`${p}.html`, `${p}/index.html`, p];
}

async function serve(request, env) {
	const url = new URL(request.url);
	const pub = env.PUBLIC_HOST;
	if (pub && (url.hostname !== pub || url.protocol !== 'https:')) { url.hostname = pub; url.protocol = 'https:'; url.port = ''; return Response.redirect(url.toString(), 301); }
	const quiet = pub ? open : hidden;
	if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: quiet });
	for (const key of candidates(url.pathname)) {
		const ext = key.split('.').pop().toLowerCase(), type = TYPES[ext] || 'application/octet-stream';
		const hashed = /^(_app\/immutable|media)\//.test(key);
		const base = { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Cache-Control': hashed ? 'public, max-age=31536000, immutable' : 'public, no-cache', ...quiet };
		const range = request.headers.get('Range'), inner = INDEX[key];
		if (inner && !range) { const body = SITE.slice(inner[0], inner[0] + inner[1]); return new Response(request.method === 'HEAD' ? null : ext === 'html' ? marked(body, request.cf) : body, { status: 200, headers: base }); }
		if (range) {
			const body = inner ? SITE.slice(inner[0], inner[0] + inner[1]) : await env.FILES.get(key, { type: 'arrayBuffer' });
			if (body === null) continue;
			const size = body.byteLength, m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
			let start = m && m[1] !== '' ? Number(m[1]) : null, end = m && m[2] !== '' ? Number(m[2]) : null;
			if (start === null && end !== null) { start = Math.max(0, size - end); end = size - 1; }
			if (start === null) start = 0;
			if (end === null || end >= size) end = size - 1;
			if (!m || start > end || start >= size) return new Response(null, { status: 416, headers: { ...base, 'Content-Range': `bytes */${size}` } });
			return new Response(request.method === 'HEAD' ? null : body.slice(start, end + 1), { status: 206, headers: { ...base, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1) } });
		}
		const body = await env.FILES.get(key, { type: 'stream' });
		if (body === null) continue;
		return new Response(request.method === 'HEAD' ? null : body, { status: 200, headers: base });
	}
	const nf = INDEX['404.html'];
	return new Response(nf ? SITE.slice(nf[0], nf[0] + nf[1]) : 'Not found', { status: 404, headers: { 'Content-Type': TYPES.html, 'Cache-Control': 'no-store', ...quiet } });
}

// ---- the daily look-out for news ----
// Once a day (the Worker's cron) the band's public listings are read: upcoming dates from their Songkick calendar, and
// their releases from Apple Music's catalogue. What is found is kept in FILES as live/feed.json and served at /live.json;
// the pages read it and show any date or record the archive does not have yet, linked to where it was found, until the
// archive catches up. Nothing is invented here: every entry is one a public listing gives.
const SONGKICK = 'https://www.songkick.com/artists/10250496-viruette/calendar';
const APPLE = 'https://itunes.apple.com/lookup?id=1637923755&entity=album&limit=200&country=us';
const UA = { 'User-Agent': 'viruette.com news check (once a day)', Accept: 'text/html,application/json' };
const day = (s) => (/^\d{4}-\d{2}-\d{2}/.test(s || '') ? s.slice(0, 10) : null);

async function upcomingShows(today) {
	const r = await fetch(SONGKICK, { headers: UA, cf: { cacheTtl: 0 } });
	if (!r.ok) throw new Error(`Songkick answered ${r.status}`);
	const html = await r.text(), out = [];
	for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
		let d; try { d = JSON.parse(m[1]); } catch { continue; }
		for (const e of [].concat(d)) {
			if (!e || e['@type'] !== 'MusicEvent' || !day(e.startDate) || day(e.startDate) < today) continue;
			if (/cancel|postpon/i.test(String(e.eventStatus || ''))) continue;
			const loc = e.location || {}, addr = loc.address || {};
			out.push({ date: day(e.startDate), time: /T(\d\d:\d\d)/.exec(e.startDate)?.[1] ?? null, venue: String(loc.name || '').slice(0, 120),
				place: [addr.addressLocality, addr.addressRegion && addr.addressCountry === 'US' ? addr.addressRegion : addr.addressCountry].filter(Boolean).join(', ').slice(0, 80),
				url: String(e.url || SONGKICK).split('?')[0] });
		}
	}
	const seen = new Set();
	return out.filter((x) => !seen.has(x.date + x.venue) && seen.add(x.date + x.venue)).sort((a, b) => a.date.localeCompare(b.date));
}
async function releases() {
	const r = await fetch(APPLE, { headers: UA, cf: { cacheTtl: 0 } });
	if (!r.ok) throw new Error(`Apple Music answered ${r.status}`);
	return (await r.json()).results.filter((x) => x.wrapperType === 'collection' && x.artistId === 1637923755).map((x) => ({
		title: String(x.collectionName).replace(/ - (Single|EP)$/, ''), kind: / - Single$/.test(x.collectionName) ? 'single' : / - EP$/.test(x.collectionName) ? 'ep' : 'album',
		date: day(x.releaseDate), url: String(x.collectionViewUrl).split('?')[0], art: String(x.artworkUrl100 || '').replace(/100x100bb/, '600x600bb') || null }))
		.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}
async function lookOut(env) {
	const today = new Date().toISOString().slice(0, 10);
	const old = (await env.FILES.get('live/feed.json', { type: 'json' })) || {};
	// a listing that cannot be read keeps what it gave last time
	const shows = await upcomingShows(today).catch((e) => (console.log(String(e)), (old.shows || []).filter((x) => x.date >= today)));
	const recs = await releases().catch((e) => (console.log(String(e)), old.releases || []));
	const next = { shows, releases: recs };
	if (JSON.stringify(next) !== JSON.stringify({ shows: old.shows, releases: old.releases })) await env.FILES.put('live/feed.json', JSON.stringify({ ...next, checked: today }));
	return next;
}

export default {
	async scheduled(event, env, ctx) { ctx.waitUntil(lookOut(env)); },
	async fetch(request, env) {
		if (new URL(request.url).pathname === '/live.json' && (env.OPEN === '1')) {
			const body = await env.FILES.get('live/feed.json');
			return new Response(body || '{"shows":[],"releases":[]}', { headers: { 'Content-Type': TYPES.json, 'Cache-Control': 'public, max-age=900', ...(env.PUBLIC_HOST ? open : hidden) } });
		}
		if (env.OPEN === '1') return serve(request, env);
		const password = env.PREVIEW_PASSWORD;
		if (!password) return new Response('This preview is not configured.', { status: 503, headers: quiet });
		const url = new URL(request.url), token = await sign(password, 'viruette-preview-v1');
		if (url.pathname === '/__preview-login' && request.method === 'POST') {
			const form = await request.formData(), back = safeBack(form.get('back'));
			if ((await sign(password, String(form.get('password') || ''))) === (await sign(password, password)))
				return new Response(null, { status: 303, headers: { Location: back, 'Set-Cookie': `${COOKIE}=${token}; Path=/; Max-Age=7776000; HttpOnly; Secure; SameSite=Lax`, 'Cache-Control': 'no-store', ...quiet } });
			return loginPage(back, true);
		}
		const given = (request.headers.get('Cookie') || '').split(/;\s*/).find((c) => c.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
		if (given !== token) return loginPage(url.pathname + url.search, false);
		return serve(request, env);
	}
};
