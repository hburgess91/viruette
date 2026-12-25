// One sound source for the whole site. It lives in the root layout, so moving between pages never interrupts it.
import { analytics } from './analytics.ts';
export interface Item { uid: string; title: string; url: string; durationS: number; href: string; fixture?: boolean; art?: string | null; /** second line: which version, and when */ sub?: string; /** outline of the sound, 0 to 100 */ peaks?: number[]; /** the same song's other side: the released recording for a demo, a demo for a released track */ alt?: Item }

class Player {
	current = $state<Item | null>(null);
	queue = $state<Item[]>([]);
	index = $state(-1);
	playing = $state(false);
	time = $state(0);
	duration = $state(0);
	notice = $state('');
	#el: HTMLAudioElement | null = null;
	#token = 0;

	attach(el: HTMLAudioElement) {
		this.#el = el;
		const on = (name: string, fn: () => void) => el.addEventListener(name, fn);
		on('playing', () => { this.playing = true; this.notice = ''; });
		on('pause', () => { this.playing = false; });
		on('ended', () => { this.playing = false; if (this.index < this.queue.length - 1) this.next(); });
		on('timeupdate', () => { this.time = el.currentTime; });
		on('durationchange', () => { if (Number.isFinite(el.duration)) this.duration = el.duration; });
		on('error', () => { if (this.current) this.notice = 'Could not play. Try again.'; this.playing = false; });
		if ('mediaSession' in navigator) {
			const set = (action: MediaSessionAction, fn: MediaSessionActionHandler) => { try { navigator.mediaSession.setActionHandler(action, fn); } catch { /* not supported here */ } };
			set('play', () => this.toggle()); set('pause', () => this.toggle());
			set('nexttrack', () => this.next()); set('previoustrack', () => this.previous());
			set('seekto', (d) => { if (d.seekTime != null) this.seek(d.seekTime); });
		}
	}
	/** Must be called from inside the visitor's own tap. */
	#start(item: Item, at = 0) {
		const el = this.#el; if (!el) return;
		const token = ++this.#token;
		if (this.current?.uid !== item.uid) { el.src = item.url; this.time = 0; this.duration = item.durationS;
			analytics.event(item.url.includes('media/demos/') ? 'demo_play' : 'song_play', { item_title: item.title.slice(0, 100), item_id: item.uid }); }
		this.current = item;
		if (at > 0 && at < (item.durationS || Infinity)) { try { el.currentTime = at; } catch { el.addEventListener('loadedmetadata', () => { if (token === this.#token) el.currentTime = at; }, { once: true }); } }
		const p = el.play();
		p?.catch(() => { if (token === this.#token) { this.playing = false; this.notice = 'Press play again.'; } }); // a newer request simply wins
		if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: item.title, artist: 'Viruette', album: item.sub ?? '' });
	}
	playNow(item: Item, at = 0) {
		const i = this.queue.findIndex((q) => q.uid === item.uid);
		if (i >= 0) this.index = i; else { this.queue.splice(this.index + 1, 0, item); this.index += 1; }
		this.#start(item, at);
	}
	/** Play one of a run of recordings and line the rest up, so a shelf or a song carries on by itself. */
	playFrom(list: Item[], i: number) { if (!list[i]) return; this.queue = [...list]; this.index = i; this.#start(list[i]); }
	playNext(item: Item) { if (!this.queue.some((q) => q.uid === item.uid)) this.queue.splice(this.index + 1, 0, item); }
	add(item: Item) { if (!this.queue.some((q) => q.uid === item.uid)) this.queue.push(item); }
	toggle() { const el = this.#el; if (!el || !this.current) return; if (el.paused) this.#start(this.current, el.ended ? 0 : el.currentTime); else el.pause(); }
	seek(t: number) { const el = this.#el; if (el && this.current) { el.currentTime = Math.max(0, Math.min(t, this.duration || t)); this.time = el.currentTime; } }
	next() { if (this.index < this.queue.length - 1) { this.index += 1; this.#start(this.queue[this.index]); } }
	previous() { if (this.time > 3) this.seek(0); else if (this.index > 0) { this.index -= 1; this.#start(this.queue[this.index]); } }
	/** Swap a demo for the released recording (or back) at the same moment in the song, playing or not. */
	flip() {
		const el = this.#el, cur = this.current, alt = cur?.alt; if (!el || !cur || !alt) return;
		const at = Math.min(el.currentTime, Math.max(0, (alt.durationS || Infinity) - 1)), was = !el.paused;
		const next: Item = { ...alt, alt: { ...cur, alt: undefined } };
		if (this.index >= 0 && this.queue[this.index]?.uid === cur.uid) this.queue[this.index] = next;
		if (was) return this.#start(next, at);
		++this.#token; el.src = next.url; this.current = next; this.duration = next.durationS; this.time = at;
		el.addEventListener('loadedmetadata', () => { el.currentTime = at; }, { once: true });
	}
	pauseForVideo() { this.#el?.pause(); }
	is(uid: string) { return this.current?.uid === uid; }
	/** The exact moment in the recording, for pictures that move with it. */
	now() { const el = this.#el; return { t: el && this.current ? el.currentTime : 0, playing: !!el && !el.paused }; }
}
export const player = new Player();
