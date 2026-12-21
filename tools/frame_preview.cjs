// Packs the built site for a private viewer that serves it from an unknown folder inside a sandboxed frame.
// The real site is served from the root of its own domain and needs none of this.
//
//   SITE_APP_DIR=kit npm run build      (in site/)
//   node tools/frame_preview.cjs <out dir> [build dir]
//
// What it does: keeps the entry page only (every other page is reached in place, its data read from one
// pages.json), renames files the viewer
// reserves, re-wraps .m4a sound as .mp4 without re-encoding (the viewer does not serve .m4a), and adds a small script so that addresses written from the site root are read from the folder
// the entry page was served from.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const out = path.resolve(process.argv[2] || ''), build = path.resolve(process.argv[3] || path.join(__dirname, '../site/build'));
if (!process.argv[2]) { console.error('usage: node tools/frame_preview.cjs <out dir> [build dir]'); process.exit(1); }
if (fs.existsSync(path.join(build, '_app'))) { console.error('build the site with SITE_APP_DIR=kit first: the viewer reserves names that start with an underscore'); process.exit(1); }

const shim = `<script>(function () {
	var root = new URL('.', location.href); root.search = ''; root.hash = '';
	document.write('<base href="' + root.href + '">');
	var rel = function (v) { return typeof v === 'string' && v[0] === '/' && v[1] !== '/' ? '.' + v : v; };
	var named = { href: 1, src: 1, poster: 1 };
	var set = Element.prototype.setAttribute;
	Element.prototype.setAttribute = function (n, v) { return set.call(this, n, named[n] ? rel(v) : v); };
	[[HTMLMediaElement, 'src'], [HTMLImageElement, 'src'], [HTMLSourceElement, 'src'], [HTMLAnchorElement, 'href']].forEach(function (p) {
		var d = Object.getOwnPropertyDescriptor(p[0].prototype, p[1]);
		Object.defineProperty(p[0].prototype, p[1], { get: d.get, set: function (v) { d.set.call(this, rel(v)); }, configurable: true, enumerable: true });
	});
	var get = window.fetch, pages = null;
	window.fetch = function (input, init) {
		var u = typeof input === 'string' || input instanceof URL ? String(rel(String(input))) : null;
		if (u && u.indexOf('__data.json') > -1) {
			var key = new URL(u, root.href).pathname.slice(root.pathname.length);
			pages = pages || get.call(window, root.href + 'pages.json').then(function (r) { return r.json(); });
			return pages.then(function (all) { return key in all ? new Response(all[key], { status: 200, headers: { 'content-type': 'application/json' } }) : new Response('', { status: 404 }); });
		}
		return get.call(this, u === null ? input : u, init);
	};
	['pushState', 'replaceState'].forEach(function (k) {
		var was = history[k];
		history[k] = function (state, title, url) { try { return was.call(this, state, title, url); } catch (e) { try { return was.call(this, state, title); } catch (e2) {} } };
	});
	addEventListener('error', function (e) {
		if (!e.target || e.target.tagName !== 'AUDIO') return;
		var n = document.getElementById('preview-note') || document.body.appendChild(document.createElement('p'));
		n.id = 'preview-note'; n.setAttribute('role', 'status'); n.textContent = 'Sound for this recording is not included in this preview copy.';
		n.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:99;margin:0;padding:10px 14px;background:#e3b04b;color:#1b1410;font:16px/1.3 sans-serif;text-align:center';
		clearTimeout(n.timer); n.timer = setTimeout(function () { n.remove(); }, 6000);
	}, true);
	if (window.MediaMetadata) { var MM = window.MediaMetadata; window.MediaMetadata = function (o) { if (o && o.artwork) o.artwork = o.artwork.map(function (a) { return Object.assign({}, a, { src: new URL(rel(a.src), document.baseURI).href }); }); return new MM(o); }; }
})();</script>`;

const about = 'Working preview of the Viruette band website: an illustrated municipal archive in pixel art with rooms for music, shows, lyrics and a cutting room floor of demo recordings. Browse the rooms and play recordings in the player along the bottom.';
const text = (s) => s.replace(/\b(href|src|poster)=(\\?["'])\/(?!\/)/g, '$1=$2./');
const sound = (s) => s.replace(/(media\/[\w/-]+)\.m4a\b/g, '$1.mp4');
let files = 0, bytes = 0;
const pages = {};
(function walk(dir) {
	for (const e of fs.readdirSync(path.join(build, dir), { withFileTypes: true })) {
		const from = path.join(dir, e.name);
		if (e.isDirectory()) { walk(from); continue; }
		if (e.name.endsWith('.html') && from !== 'index.html') continue;
		if (e.name === 'version.json' && dir === 'kit') continue;
		if (e.name === '__data.json') { pages[from.split(path.sep).join('/')] = sound(fs.readFileSync(path.join(build, from), 'utf8')); continue; }
		const to = path.join(out, dir, e.name.replace(/\.m4a$/, '.mp4'));
		fs.mkdirSync(path.dirname(to), { recursive: true });
		if (/\.(html|js|json)$/.test(e.name)) {
			let s = sound(fs.readFileSync(path.join(build, from), 'utf8'));
			if (!e.name.endsWith('.json')) s = text(s);
			if (from === 'index.html') s = s.replace(/<head>/, '<head>\n' + shim).replace(/<\/title>/, '</title>\n<meta name="claude:search" content="' + about + '">');
			fs.writeFileSync(to, s);
		} else if (e.name.endsWith('.m4a')) {
			execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(build, from), '-vn', '-c:a', 'copy', '-map_metadata', '-1', '-movflags', '+faststart', '-f', 'mp4', to]);
		} else fs.copyFileSync(path.join(build, from), to);
		files++; bytes += fs.statSync(to).size;
	}
})('');
fs.writeFileSync(path.join(out, 'pages.json'), JSON.stringify(pages)); files++; bytes += fs.statSync(path.join(out, 'pages.json')).size;
const bad = [];
(function check(dir) { for (const e of fs.readdirSync(path.join(out, dir), { withFileTypes: true })) { if (e.name.startsWith('_') || e.name.startsWith('.')) bad.push(path.join(dir, e.name)); if (e.isDirectory()) check(path.join(dir, e.name)); } })('');
console.log(`${files} files, ${(bytes / 1048576).toFixed(1)} MB in ${out}` + (bad.length ? `\nreserved names left: ${bad.join(', ')}` : ''));
