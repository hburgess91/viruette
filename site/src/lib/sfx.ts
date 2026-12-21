// A small chiptune pop under the keys. Each press lands a random number of quarter tones from the last, so a run of
// presses makes a little out-of-tune tune. Web Audio, started on the first press (browsers allow sound only after one).
let ctx: AudioContext | null = null;
let buf: AudioBuffer | null = null;
let loading: Promise<void> | null = null;
let last = 0;
const KEYS = '.plate, .btn, .tag-key, .year-tabs button, .elsewhere a, .elsewhere button';

async function load() {
	ctx = new AudioContext();
	const data = await (await fetch('/sfx/pop.mp3')).arrayBuffer();
	buf = await ctx.decodeAudioData(data);
}

function pop() {
	if (!ctx || !buf) return;
	if (ctx.state === 'suspended') ctx.resume();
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
	const on = (e: PointerEvent) => {
		const el = (e.target as Element | null)?.closest?.(KEYS);
		if (!el || el.closest('.dock, .trk') || (el as HTMLButtonElement).disabled) return;
		if (!loading) loading = load().catch(() => {});
		if (buf) pop(); else loading.then(pop);
	};
	document.addEventListener('pointerdown', on, { passive: true });
	return () => document.removeEventListener('pointerdown', on);
}
