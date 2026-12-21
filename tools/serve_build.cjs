// Serves the built site exactly as a static host would.  node tools/serve_build.cjs [dir] [port]
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(process.argv[2] || 'site/build'), port = +(process.argv[3] || 4173);
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', woff2: 'font/woff2', mp3: 'audio/mpeg', m4a: 'audio/mp4', ico: 'image/x-icon', txt: 'text/plain', xml: 'application/xml' };
http.createServer((req, res) => {
	const url = decodeURIComponent(req.url.split('?')[0]), base = path.join(root, path.normalize(url).replace(/^(\.\.[/\\])+/, ''));
	const file = [base, base + '.html', path.join(base, 'index.html')].find((f) => f.startsWith(root) && fs.existsSync(f) && fs.statSync(f).isFile());
	if (!file) { const nf = path.join(root, '404.html'); res.writeHead(404, { 'content-type': TYPES.html }); return res.end(fs.existsSync(nf) ? fs.readFileSync(nf) : 'Not found'); }
	const size = fs.statSync(file).size, type = TYPES[file.split('.').pop()] || 'application/octet-stream', range = /bytes=(\d+)-(\d*)/.exec(req.headers.range || '');
	if (range) { const a = +range[1], b = range[2] ? +range[2] : size - 1; res.writeHead(206, { 'content-type': type, 'content-range': `bytes ${a}-${b}/${size}`, 'accept-ranges': 'bytes', 'content-length': b - a + 1 }); return fs.createReadStream(file, { start: a, end: b }).pipe(res); }
	res.writeHead(200, { 'content-type': type, 'content-length': size, 'accept-ranges': 'bytes' }); fs.createReadStream(file).pipe(res);
}).listen(port, () => console.log(`${root} on http://localhost:${port}`));
