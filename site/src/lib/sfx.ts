// A small chiptune pop under the keys. Each press lands a random number of quarter tones from the last, so a run of
// presses makes a little out-of-tune tune. Web Audio, started on the first press (browsers allow sound only after one).
let ctx: AudioContext | null = null;
let buf: AudioBuffer | null = null;
let loading: Promise<void> | null = null;
const bufs = new Map<string, Promise<AudioBuffer | null>>();
let last = 0;
const KEYS = '.plate, .btn, .tag-key, .year-tabs button, .elsewhere a, .elsewhere button';

const audio = () => (ctx ??= new AudioContext());
// iPhones stop a page's sound when anything interrupts it (music starting, the screen locking) and only let it start again
// inside a tap: so every press wakes it, whatever state it is in, before anything else happens
const wake = () => { const c = audio(); if (c.state !== 'running') c.resume().catch(() => {}); };
let unlocked = false;
function unlock() {
	if (unlocked) return; unlocked = true;
	const c = audio(), src = c.createBufferSource(); src.buffer = c.createBuffer(1, 1, 22050); src.connect(c.destination); src.start(0);
}
/** Any short sound, fetched once and kept. Starts only after a press, as browsers require. */
export function playFile(url: string, volume = 0.5) {
	const c = audio();
	wake();
	if (!bufs.has(url)) bufs.set(url, fetch(url).then((r) => r.arrayBuffer()).then((d) => c.decodeAudioData(d)).catch(() => null));
	bufs.get(url)!.then((b) => {
		if (!b) return;
		const src = c.createBufferSource(), gain = c.createGain();
		src.buffer = b; gain.gain.value = volume;
		src.connect(gain).connect(c.destination); src.start();
	});
}
/** Fetch sounds ahead of their first use. */
export const preload = (urls: string[]) => { if (!ctx) return; for (const u of urls) if (!bufs.has(u)) bufs.set(u, fetch(u).then((r) => r.arrayBuffer()).then((d) => ctx!.decodeAudioData(d)).catch(() => null)); };

async function load() {
	audio();
	const data = await (await fetch('/sfx/pop.mp3')).arrayBuffer();
	buf = await audio().decodeAudioData(data);
}

function pop() {
	if (!ctx || !buf) return;
	wake();
	let step = last;
	while (step === last) step = Math.floor(Math.random() * 9) - 4; // -4..+4 quarter tones, never the same twice running
	last = step;
	const src = ctx.createBufferSource(), gain = ctx.createGain();
	src.buffer = buf;
	src.playbackRate.value = 2 ** (step / 24);
	gain.gain.value = 0.35;
	src.connect(gain).connect(ctx.destination);
	src.start();
}

export function keySounds() {
	// any touch wakes the sound, so the first key pressed after an interruption is heard
	const any = () => { wake(); unlock(); if (!loading) loading = load().catch(() => {}); };
	document.addEventListener('touchend', any, { passive: true });
	document.addEventListener('click', any, { passive: true });
	const on = (e: PointerEvent) => {
		wake();
		const el = (e.target as Element | null)?.closest?.(KEYS);
		if (!el || el.closest('.dock, .trk') || (el as HTMLButtonElement).disabled) return;
		if (!loading) loading = load().catch(() => {});
		if (buf) pop(); else loading.then(pop);
	};
	document.addEventListener('pointerdown', on, { passive: true });
	return () => { document.removeEventListener('pointerdown', on); document.removeEventListener('touchend', any); document.removeEventListener('click', any); };
}
