// The band's own facts, as the owner gave them in the build conversation on 22 December 2026 (also in the bio on Press).
// Used for the tagline on the home page and for the information search engines and AI tools read.
export const BAND = {
	tagline: 'Indie art rock from Boston, MA',
	genres: ['Indie rock', 'Art rock'],
	founded: '2021-12',
	city: { name: 'Boston', region: 'MA', country: 'US' },
	members: [
		{ name: 'Harry Burgess', role: 'Vocals, guitar' },
		{ name: 'George Heffernan', role: 'Bass, vocals' },
		{ name: 'Andrew Ring', role: 'Drums' },
		{ name: 'Dan Wrona', role: 'Guitar' }
	]
};
/** The band, for schema.org data on any page. */
export const bandLd = (origin: string, extra: object = {}) => ({
	'@type': 'MusicGroup', name: 'Viruette', url: origin + '/', genre: BAND.genres, foundingDate: BAND.founded,
	foundingLocation: { '@type': 'Place', name: `${BAND.city.name}, ${BAND.city.region}`, address: { '@type': 'PostalAddress', addressLocality: BAND.city.name, addressRegion: BAND.city.region, addressCountry: BAND.city.country } },
	member: BAND.members.map((m) => ({ '@type': 'OrganizationRole', roleName: m.role, member: { '@type': 'Person', name: m.name } })),
	...extra
});
