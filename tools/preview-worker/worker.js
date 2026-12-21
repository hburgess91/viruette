// A private preview of the built site, served by a Cloudflare Worker from Workers KV, behind a password.
// Every request, pages and sound alike, passes the gate. The password is the Worker secret PREVIEW_PASSWORD;
// without it nothing is served. A correct password sets a signed cookie for 90 days, which changes with the password.
// Pages, scripts, styles and art come inside the Worker (site.bin, indexed by site.txt); media/ is stored under its
// path in the KV namespace bound as FILES (see deploy.py beside this file).
import SITE from './site.bin';
import INDEX_TEXT from './site.txt';
const INDEX = JSON.parse(INDEX_TEXT);
const COOKIE = 'viruette_preview';
const enc = new TextEncoder();
const TYPES = { html: 'text/html; charset=utf-8', json: 'application/json', js: 'text/javascript', css: 'text/css', png: 'image/png', jpg: 'image/jpeg',
	webp: 'image/webp', svg: 'image/svg+xml', woff2: 'font/woff2', mp3: 'audio/mpeg', m4a: 'audio/mp4', txt: 'text/plain; charset=utf-8', xml: 'application/xml', ico: 'image/x-icon' };
const quiet = { 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff' };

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

// The static build writes /x as x.html and /x/ as x/index.html or x.html.
function candidates(pathname) {
	let p = decodeURIComponent(pathname).replace(/^\/+/, '');
	if (p === '' ) return ['index.html'];
	if (p.endsWith('/')) { p = p.slice(0, -1); return [`${p}/index.html`, `${p}.html`]; }
	return /\.[a-z0-9]+$/i.test(p.split('/').pop()) ? [p] : [`${p}.html`, `${p}/index.html`, p];
}

async function serve(request, env) {
	const url = new URL(request.url);
	if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: quiet });
	for (const key of candidates(url.pathname)) {
		const ext = key.split('.').pop().toLowerCase(), type = TYPES[ext] || 'application/octet-stream';
		const hashed = /^(_app\/immutable|media)\//.test(key);
		const base = { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Cache-Control': hashed ? 'private, max-age=31536000, immutable' : 'private, no-cache', ...quiet };
		const range = request.headers.get('Range'), inner = INDEX[key];
		if (inner && !range) return new Response(request.method === 'HEAD' ? null : SITE.slice(inner[0], inner[0] + inner[1]), { status: 200, headers: base });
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

// The mailing list: an address is kept in its own namespace (LIST), keyed by itself, so signing up twice changes nothing.
// Read it with subscribers.py beside this file. A filled-in hidden field marks a robot, which is thanked and ignored.
const EMAIL = /^[^\s@<>()",;:]{1,64}@[A-Za-z0-9.-]{1,190}\.[A-Za-z]{2,24}$/;
async function subscribe(request, env) {
	const form = await request.formData().catch(() => null), json = (request.headers.get('Accept') || '').includes('application/json');
	const email = String(form?.get('email') || '').trim().toLowerCase(), back = safeBack(form?.get('back'));
	const answer = (ok, status) => json
		? new Response(JSON.stringify({ ok }), { status, headers: { 'Content-Type': TYPES.json, 'Cache-Control': 'no-store', ...quiet } })
		: new Response(null, { status: 303, headers: { Location: `${back}${back.includes('?') ? '&' : '?'}list=${ok ? 'thanks' : 'check'}`, 'Cache-Control': 'no-store', ...quiet } });
	if (!form || !env.LIST) return answer(false, 503);
	if (form.get('website')) return answer(true, 200);
	if (!EMAIL.test(email)) return answer(false, 400);
	const key = `sub:${email}`;
	if (!(await env.LIST.get(key))) await env.LIST.put(key, JSON.stringify({ email, at: new Date().toISOString(), page: back }));
	return answer(true, 200);
}

export default {
	async fetch(request, env) {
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
		if (url.pathname === '/__subscribe' && request.method === 'POST') return subscribe(request, env);
		return serve(request, env);
	}
};
