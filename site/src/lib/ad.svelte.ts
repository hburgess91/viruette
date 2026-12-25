// The advert view of a song page. A visitor who arrives from an advert (the address carries ref=ad, or
// utm_medium=paid_social, or both), or from any link that asks for it with ref=landing (a bio link, a story), sees the song's six ways on gathered under its title. Everyone else sees the page as
// it always was. The decision is made in the browser from the address alone: the page file is the same for everybody,
// so nothing a cache holds can differ, and it has nothing to do with tracking or consent.
// The same test is repeated in app.html, where it runs before the first paint: keep the two in step.
export const SONG_PATH = /^\/songs\/([^/]+)\/?$/;
export const isAdSearch = (search: string) => { const q = new URLSearchParams(search), ref = q.get('ref'); return ref === 'ad' || ref === 'landing' || q.get('utm_medium') === 'paid_social'; };
class Ad { on = $state(false); }
export const ad = new Ad();
