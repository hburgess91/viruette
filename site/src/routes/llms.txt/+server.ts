// /llms.txt: a plain summary of the band for AI tools (the llms.txt convention), written from the archive at build time.
// Only what the site itself shows: the band's own bio and facts, the records, the awards, the next shows and where to look.
import { all, bandLinks, desk, listenLinks, releases, upcomingShows, get } from '#lib/server/archive.ts';
import { when } from '#lib/format.ts';
import { BAND } from '#lib/band.ts';

export const prerender = true;
const KIND: Record<string, string> = { album: 'Album', ep: 'EP', single: 'Single' };

export const GET = () => {
	const origin = (process.env.SITE_ORIGIN ?? 'https://viruette.com').replace(/\/$/, '');
	const lines: string[] = ['# Viruette', '', `> ${BAND.tagline}.`, ''];
	if (desk?.bioShort) lines.push(desk.bioShort as string, '');
	lines.push('## Band', '', `- Based in: ${BAND.city.name}, ${BAND.city.region}, USA`, `- Formed: December 2021`, `- Genre: ${BAND.genres.join(', ')}`,
		...BAND.members.map((m) => `- ${m.name}: ${m.role}`), '');
	if (desk?.bookingContact) lines.push(`- Booking and press: ${desk.bookingContact}`, '');
	lines.push('## Records', '');
	for (const r of releases()) {
		const links = listenLinks(r).map((l) => `[${l.text}](${l.url})`).join(', ');
		lines.push(`- [${r.title}](${origin}/releases/${r.slug}): ${KIND[r.releaseType as string] ?? 'Record'}, ${when(r.issued)}${links ? `. ${links}` : ''}`);
	}
	const awards = all('press').filter((p) => p.type === 'award').sort((a, b) => (b.published?.value ?? '').localeCompare(a.published?.value ?? ''));
	if (awards.length) {
		lines.push('', '## Awards and nominations', '');
		for (const a of awards) lines.push(`- ${a.title}, ${a.outlet ?? ''} ${String(a.published?.value ?? '').slice(0, 4)}`.trim());
	}
	const next = upcomingShows();
	lines.push('', '## Shows', '');
	if (next.length) for (const s of next) lines.push(`- ${when(s.localDate)}: ${get(s.venue?.uid)?.name ?? s.title} ([details](${origin}/shows/${s.uid}))`);
	else lines.push('- No shows announced right now. Every past gig is listed on the Shows page.');
	lines.push('', '## Pages', '',
		`- [Listen](${origin}/music): every record, playable`, `- [Shows](${origin}/shows): announced and past gigs; [Most played](${origin}/shows/played)`,
		`- [Demos](${origin}/cutting-room): demo recordings by record and era`, `- [Lyrics](${origin}/lyrics)`, `- [Videos](${origin}/videos)`,
		`- [Photos](${origin}/photos)`, `- [Press](${origin}/epk): bio, nominations and coverage`, '',
		'## Elsewhere', '', ...bandLinks().map((l) => `- [${l.text}](${l.url})`), ...BAND.databases.map((d) => `- [${d.name}](${d.url})`), '');
	return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
