<script lang="ts">
	// One central picture, drawn at a whole number of device pixels per art pixel.
	// Optional: weather on the glass (a canvas clipped to `rain`, a mask of the window) and, now and then, lightning:
	// the `flash` frame fades in and out twice, slowly, never faster than two pulses a second.
	// With `weather`, the picture is a button: each press changes the weather (rain, storm, snow, a clear night).
	// Nothing runs while the tab is hidden.
	import { onMount } from 'svelte';
	import { ui } from '#lib/ui.svelte.ts';
	import { playFile, preload } from '#lib/sfx.ts';
	let { src, alt, w, h, flash = null, rain = null, fill = 0.56, cell = false, weather = false, scenes = {}, stormFlash = null, heads = [] }: { src: string; alt: string; w: number; h: number; flash?: string | null; rain?: string | null; fill?: number; cell?: boolean; weather?: boolean; scenes?: Partial<Record<string, string>>; stormFlash?: string | null; heads?: string[] } = $props();
	const SKIES = ['rain', 'storm', 'snow', 'clear', 'dawn'] as const;
	const SAY: Record<(typeof SKIES)[number], string> = { rain: 'Rain', storm: 'A storm', snow: 'Snow', clear: 'A clear night', dawn: 'Dawn' };
	let sky: (typeof SKIES)[number] = $state('rain'), change = () => {};
	let box: HTMLElement | undefined = $state(), flashEl: HTMLImageElement | undefined = $state(), canvas: HTMLCanvasElement | undefined = $state(), swap: HTMLCanvasElement | undefined = $state();
	let wobble = $state(0);
	// each press also changes the face: a shuffled run through the heads and the bare cut bust, never the same twice running
	let face: string | null = $state(null), headEl: HTMLImageElement | undefined = $state(), bag: (string | null)[] = [];
	const nextFace = () => {
		if (!bag.length) { bag = [null, ...heads]; for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } if (bag[0] === face) bag.push(bag.shift()!); }
		return bag.shift()!;
	};
	const sceneOf = (k: string) => scenes[k] ?? src;
	const flashOf = (k: string) => (k === 'storm' && stormFlash ? stormFlash : flash);

	onMount(() => {
		const el = box!;
		function fit() {
			const dpr = window.devicePixelRatio || 1, across = el.parentElement!.clientWidth - 16;
			// in a cell: as large as the cell allows, both ways (the home screen never scrolls)
			// whole device pixels per art pixel where that leaves it large; below three, quarter steps, so a small screen is not left with a stamp
			if (cell) { const c = el.parentElement!, f = Math.min(c.clientWidth * dpr / w, c.clientHeight * dpr / h); el.style.setProperty('--k', `${Math.max(1, f >= 6 ? Math.floor(f) : Math.floor(f * 4) / 4) / dpr}px`); return; }
			// in a poster row the picture shares the width with a column either side, each at least 220 lettering pixels
			const wide = window.matchMedia('(min-width: 760px)').matches, t = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--t')) || 2;
			const room = wide && el.parentElement!.classList.contains('poster') ? across - 2 * 110 * t : across;
			const k = Math.max(1, Math.floor(Math.min(room * dpr / w, window.innerHeight * fill * dpr / h)));
			el.style.setProperty('--k', `${k / dpr}px`);
		}
		fit(); window.addEventListener('resize', fit);
		const seen = new ResizeObserver(fit); if (cell) seen.observe(el.parentElement!);
		let raf = 0, timer = 0, last = 0;
		type Bit = { x: number; y: number; v: number; l: number; p: number };
		let bits: Bit[] = [];
		const mask = new Image(), ctx = canvas?.getContext('2d') ?? null, r = Math.random;
		const seed = () => {
			const n = { rain: 70, storm: 170, snow: 90, clear: 18, dawn: 16 }[sky];
			bits = Array.from({ length: n }, () => sky === 'rain' ? { x: r() * w, y: r() * h, v: 2.2 + r() * 2.4, l: 3 + Math.floor(r() * 4), p: 0 }
				: sky === 'storm' ? { x: r() * w, y: r() * h, v: 5 + r() * 3, l: 5 + Math.floor(r() * 5), p: 0 }
				: sky === 'snow' ? { x: r() * w, y: r() * h, v: 0.35 + r() * 0.55, l: r() < 0.25 ? 2 : 1, p: r() * 6.3 }
				: sky === 'dawn' ? { x: r() * w, y: h * 0.3 + r() * h * 0.45, v: 0.12 + r() * 0.2, l: 3 + Math.floor(r() * 5), p: 0 }
				: { x: r() * w, y: r() * h * 0.45, v: 0, l: 1, p: r() * 6.3 });
		};
		const draw = (move: boolean) => {
			if (!ctx || !mask.complete) return;
			ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, w, h);
			// each weather tints the glass: the storm darker, snow paler, the clear night dim with a moon
			const tint = { rain: '', storm: 'rgba(14, 27, 29, 0.3)', snow: '', clear: '', dawn: '' }[sky];
			if (tint) { ctx.fillStyle = tint; ctx.fillRect(0, 0, w, h); }
			for (const d of bits) {
				if (sky === 'rain' || sky === 'storm') {
					if (move) { d.y += d.v; if (sky === 'storm') d.x -= d.v * 0.25; if (d.y > h) { d.y = -d.l; d.x = r() * (w + 20); } }
					ctx.fillStyle = sky === 'storm' ? 'rgba(221, 230, 210, 0.6)' : 'rgba(169, 191, 185, 0.55)';
					for (let i = 0; i < d.l; i++) ctx.fillRect(Math.round(d.x - (sky === 'storm' ? i * 0.25 : 0)), Math.round(d.y + i), 1, 1);
				} else if (sky === 'snow') {
					if (move) { d.y += d.v; d.p += 0.05; d.x += Math.sin(d.p) * 0.3; if (d.y > h) { d.y = -2; d.x = r() * w; } }
					ctx.fillStyle = 'rgba(251, 247, 236, 0.85)'; ctx.fillRect(Math.round(d.x), Math.round(d.y), d.l, d.l);
				} else if (sky === 'dawn') { // mist drifting between the roofs
					if (move) { d.x += d.v; if (d.x > w) { d.x = -d.l; d.y = h * 0.3 + r() * h * 0.45; } }
					ctx.fillStyle = 'rgba(251, 231, 214, 0.22)'; ctx.fillRect(Math.round(d.x), Math.round(d.y), d.l, 1);
				} else {
					if (move) d.p += 0.04 + r() * 0.02;
					ctx.fillStyle = `rgba(251, 231, 164, ${0.25 + 0.45 * (0.5 + 0.5 * Math.sin(d.p))})`; ctx.fillRect(Math.round(d.x), Math.round(d.y), 1, 1);
				}
			}
			ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(mask, 0, 0);
		};
		const strike = () => flashEl?.animate([{ opacity: 0 }, { opacity: 0.85, offset: 0.1 }, { opacity: 0.2, offset: 0.3 }, { opacity: 0.6, offset: 0.45 }, { opacity: 0 }], { duration: 1600, easing: 'ease-out' });
		const plan = () => {
			clearTimeout(timer);
			if (!flash || ui.still || (sky !== 'rain' && sky !== 'storm')) return;
			timer = window.setTimeout(() => { if (!document.hidden) strike(); plan(); }, sky === 'storm' ? 2500 + r() * 3500 : 9000 + r() * 9000);
		};
		if (rain && canvas) {
			try { const saved = localStorage.getItem('viruette-weather'); if (weather && SKIES.includes(saved as never)) sky = saved as typeof sky; } catch { /* private mode */ }
			mask.onload = () => draw(false);
			mask.src = rain; seed();
			const step = (t: number) => {
				raf = requestAnimationFrame(step);
				if (document.hidden || t - last < 40) return;
				if (ui.still) { if (!last) { last = t; draw(true); } return; }
				last = t; draw(true);
			};
			raf = requestAnimationFrame(step);
			plan();
		}
		// the old view breaks up into blocks over the new one: a retro dissolve
		const order = (() => { const B = 4, cells: number[] = []; for (let y = 0; y < Math.ceil(h / B); y++) for (let x = 0; x < Math.ceil(w / B); x++) cells.push(y * 1000 + x); for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; } return cells; })();
		let dissolving = 0;
		const dissolve = (from: HTMLImageElement, head: HTMLImageElement | null) => {
			const sc = swap?.getContext('2d'); if (!sc || !swap) return;
			cancelAnimationFrame(dissolving); sc.globalCompositeOperation = 'source-over'; sc.clearRect(0, 0, w, h); sc.drawImage(from, 0, 0); if (head?.complete) sc.drawImage(head, 0, 0);
			const t0 = performance.now(), D = ui.still ? 1 : 520, B = 4; let done = 0;
			const go = (t: number) => {
				const upto = Math.min(order.length, Math.floor(order.length * Math.min(1, (t - t0) / D)));
				for (; done < upto; done++) { const c = order[done]; sc.clearRect((c % 1000) * B, Math.floor(c / 1000) * B, B, B); }
				if (done < order.length) dissolving = requestAnimationFrame(go);
			};
			dissolving = requestAnimationFrame(go);
		};
		const base = el.querySelector<HTMLImageElement>('.hero-base');
		for (const f of heads) { const i = new Image(); i.src = f; }
		for (const k of SKIES) { const i = new Image(); i.src = sceneOf(k); const f = flashOf(k); if (f) { const j = new Image(); j.src = f; } }
		change = () => {
			if (base?.complete) { const old = new Image(); old.src = base.currentSrc || base.src; dissolve(old, face ? headEl ?? null : null); }
			if (heads.length) face = nextFace();
			sky = SKIES[(SKIES.indexOf(sky) + 1) % SKIES.length];
			try { localStorage.setItem('viruette-weather', sky); } catch { /* private mode */ }
			seed(); draw(false); if (ui.still) last = 0; plan();
			playFile(`/sfx/sky_${sky}.mp3`, 0.55);
			preload(SKIES.map((k) => `/sfx/sky_${k}.mp3`));
			wobble++;
			if (sky === 'storm') setTimeout(strike, 450);
		};
		return () => { cancelAnimationFrame(dissolving); seen.disconnect(); window.removeEventListener('resize', fit); cancelAnimationFrame(raf); clearTimeout(timer); };
	});
</script>

{#snippet layers()}
	<img class="hero-base" src={sceneOf(sky)} {alt} width={w} height={h} />
	{#if flashOf(sky)}<img class="hero-flash" src={flashOf(sky)} alt="" width={w} height={h} bind:this={flashEl} />{/if}
	{#if rain}<canvas class="hero-rain" width={w} height={h} bind:this={canvas} aria-hidden="true"></canvas>{/if}
	{#key face}{#if face}<img class="hero-head" src={face} alt="" width={w} height={h} bind:this={headEl} />{/if}{/key}
	{#if weather}<canvas class="hero-swap" width={w} height={h} bind:this={swap} aria-hidden="true"></canvas>{/if}
{/snippet}
{#if weather && rain}
	<button type="button" class={['hero-art hero-weather', { wob: wobble % 2 === 1, wob2: wobble > 0 && wobble % 2 === 0 }]} bind:this={box} style="--w:{w};--h:{h}" onclick={() => change()} aria-label="Change the weather (now: {SAY[sky].toLowerCase()})">{@render layers()}</button>
{:else}
	<div class="hero-art" bind:this={box} style="--w:{w};--h:{h}">{@render layers()}</div>
{/if}
