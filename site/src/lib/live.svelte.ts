// The daily news check: once a day the site's server reads the band's Songkick calendar and Apple Music catalogue
// and keeps what it finds at /live.json (tools/preview-worker/worker.js). The pages show from it only what the archive
// does not have yet: a date with no show filed on that day, a record newer than the newest filed one. Each links to where it was found.
import { titleKey } from '#lib/format.ts';
export type LiveShow = { date: string; time: string | null; venue: string; place: string; url: string };
export type LiveRelease = { title: string; kind: string; date: string | null; url: string; art: string | null };
type Known = { showDates: string[]; titles: string[]; newest: string };

class Live {
	shows: LiveShow[] = $state([]);
	releases: LiveRelease[] = $state([]);
	#asked = false;
	load(known: Known) {
		if (this.#asked || typeof fetch === 'undefined') return;
		this.#asked = true;
		const today = new Date().toISOString().slice(0, 10), have = new Set(known.showDates), titles = new Set(known.titles);
		fetch('/live.json').then((r) => (r.ok ? r.json() : null)).then((d) => {
			if (!d) return;
			this.shows = (d.shows ?? []).filter((s: LiveShow) => s.date >= today && !have.has(s.date));
			this.releases = (d.releases ?? []).filter((r: LiveRelease) => r.date && r.date > known.newest && !titles.has(titleKey(r.title)));
		}).catch(() => {});
	}
}
export const live = new Live();
