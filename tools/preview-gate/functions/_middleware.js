// Password gate for a private preview on Cloudflare Pages. Every request, pages and sound alike, passes through here.
// The password lives only in the project's settings as the secret PREVIEW_PASSWORD. Without it nothing is served.
// A correct password sets a signed cookie for 90 days; the cookie changes whenever the password does.
const COOKIE = 'viruette_preview';
const enc = new TextEncoder();
async function sign(secret, message) {
	const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
	return [...new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(message)))].map((b) => b.toString(16).padStart(2, '0')).join('');
}
const safeBack = (v) => { const s = String(v || '/'); return s.startsWith('/') && !s.startsWith('//') && !s.startsWith('/\\') ? s : '/'; };
const quiet = { 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'no-store' };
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
		{ status: 401, headers: { 'Content-Type': 'text/html; charset=utf-8', ...quiet } });
}

export async function onRequest({ request, env, next }) {
	const password = env.PREVIEW_PASSWORD;
	if (!password) return new Response('This preview is not configured.', { status: 503, headers: quiet });
	const url = new URL(request.url), token = await sign(password, 'viruette-preview-v1');
	if (url.pathname === '/__preview-login' && request.method === 'POST') {
		const form = await request.formData(), back = safeBack(form.get('back'));
		if ((await sign(password, String(form.get('password') || ''))) === (await sign(password, password)))
			return new Response(null, { status: 303, headers: { Location: back, 'Set-Cookie': `${COOKIE}=${token}; Path=/; Max-Age=7776000; HttpOnly; Secure; SameSite=Lax`, ...quiet } });
		return loginPage(back, true);
	}
	const given = (request.headers.get('Cookie') || '').split(/;\s*/).find((c) => c.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
	if (given !== token) return loginPage(url.pathname + url.search, false);
	const res = await next(), headers = new Headers(res.headers);
	headers.set('X-Robots-Tag', 'noindex, nofollow'); headers.set('Referrer-Policy', 'no-referrer');
	return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}
