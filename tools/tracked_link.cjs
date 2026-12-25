#!/usr/bin/env node
// Makes correctly labelled links to viruette.com for adverts and posts, so every visit can be traced to where it came from.
// The naming is fixed here so that Google Analytics, Meta Ads and Metricool can be compared on the same names
// (docs/ANALYTICS.md explains the scheme).
//
//   node tools/tracked_link.cjs <song> <where> [creative]     one link
//   node tools/tracked_link.cjs <song> <where> [creative] --full   the full song page instead of the landing view
//   node tools/tracked_link.cjs --list                        a reference list for every song (Markdown)
//   node tools/tracked_link.cjs --songs                       the songs that have a landing view
//
// <song> is the song's address name (swaya, deadtooth, g-vid), or "home" for the front page.
// <where> is one of: paid-instagram, paid-facebook, instagram-bio, instagram-story, facebook-post,
//                    youtube-description, youtube-shorts, substack
// [creative] names the video or post, in lower-case words joined by underscores (swaya_chorus). Paid links need one.
const fs = require('fs'), path = require('path');
const SITE = 'https://viruette.com';
const WHERE = {
	'paid-instagram':      { source: 'instagram', medium: 'paid_social',    paid: true },
	'paid-facebook':       { source: 'facebook',  medium: 'paid_social',    paid: true },
	'instagram-bio':       { source: 'instagram', medium: 'organic_social', content: 'bio' },
	'instagram-story':     { source: 'instagram', medium: 'organic_social', content: 'story' },
	'facebook-post':       { source: 'facebook',  medium: 'organic_social', content: 'post' },
	'youtube-description': { source: 'youtube',   medium: 'organic_video',  content: 'description' },
	'youtube-shorts':      { source: 'youtube',   medium: 'organic_video',  content: 'shorts' },
	'substack':            { source: 'substack',  medium: 'email',          content: 'newsletter' }
};
const TOKEN = /^[a-z0-9]+(?:_[a-z0-9]+)*$/;
const songsDir = path.join(__dirname, '../site/build/songs');
/** Songs whose page has the landing view (a Spotify track link), read from the last local build. */
function songs() {
	if (!fs.existsSync(songsDir)) return null;
	return fs.readdirSync(songsDir).filter((f) => f.endsWith('.html') && fs.readFileSync(path.join(songsDir, f), 'utf8').includes('class="ad-hub"')).map((f) => f.slice(0, -5)).sort();
}
function link(song, where, creative, { full = false } = {}) {
	const w = WHERE[where];
	if (!w) throw new Error(`Unknown place "${where}". Use one of: ${Object.keys(WHERE).join(', ')}`);
	if (creative !== undefined && (!TOKEN.test(creative) || creative.length > 60)) throw new Error(`The creative name "${creative}" must be lower-case letters and digits joined by underscores, e.g. swaya_chorus`);
	if (w.paid && !creative) throw new Error('A paid link needs a creative name, e.g. swaya_chorus, so one advert can be told from another');
	if (song !== 'home' && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(song)) throw new Error(`"${song}" is not a song's address name (e.g. swaya, g-vid)`);
	const known = songs();
	if (song !== 'home' && known && !known.includes(song)) process.stderr.write(`Note: "${song}" has no landing view in the last local build (no Spotify track link), so the link opens its ordinary page.\n`);
	const content = w.paid ? creative : creative ? `${w.content}_${creative}` : w.content;
	const q = [];
	// an organic link asks for the landing view itself; a paid link gets it from utm_medium=paid_social
	if (song !== 'home' && !full && !w.paid) q.push('ref=landing');
	q.push(`utm_source=${w.source}`, `utm_medium=${w.medium}`, `utm_campaign=viruette_${song.replace(/-/g, '_')}`, `utm_content=${content}`);
	const base = song === 'home' ? `${SITE}/` : `${SITE}/songs/${song}`;
	return { base, params: q.join('&'), url: `${base}?${q.join('&')}`, paid: !!w.paid };
}
const args = process.argv.slice(2), flags = new Set(args.filter((a) => a.startsWith('--'))), rest = args.filter((a) => !a.startsWith('--'));
try {
	if (flags.has('--songs')) { const s = songs(); if (!s) throw new Error('Build the site first (cd site && npm run build).'); console.log(s.join('\n')); }
	else if (flags.has('--list')) {
		const s = songs(); if (!s) throw new Error('Build the site first (cd site && npm run build).');
		const out = ['# Tracked links', '', 'Made by `node tools/tracked_link.cjs --list`. Do not edit by hand: run it again after a new song goes on the site.', '',
			'Replace `CREATIVE` with the name of the video or post (lower-case words joined by underscores, e.g. `swaya_chorus`).',
			'For Meta adverts, put the address in **Website URL** and the labels in **URL parameters**; `{{placement}}` is filled in by Meta.', ''];
		for (const song of s) {
			out.push(`## ${song}`, '', '| Where | Link |', '|---|---|');
			for (const where of Object.keys(WHERE)) { const l = link(song, where, WHERE[where].paid ? 'CREATIVE'.toLowerCase() : undefined); out.push(`| ${where} | \`${(l.paid ? `${l.url}&utm_term={{placement}}` : l.url).replace('utm_content=creative', 'utm_content=CREATIVE')}\` |`); }
			out.push('');
		}
		console.log(out.join('\n'));
	} else {
		const [song, where, creative] = rest;
		if (!song || !where) { console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(1, 16).map((l) => l.replace(/^\/\/ ?/, '')).join('\n')); process.exit(1); }
		const l = link(song, where, creative, { full: flags.has('--full') });
		if (l.paid) console.log(`Website URL:     ${l.base}\nURL parameters:  ${l.params}&utm_term={{placement}}\n\nAs one link (for testing; the placement is left out):\n${l.url}`);
		else console.log(l.url);
	}
} catch (e) { console.error(String(e.message || e)); process.exit(1); }
