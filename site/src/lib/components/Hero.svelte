<script lang="ts">
	// One central picture, drawn at a whole number of device pixels per art pixel.
	// Optional: rain running down the glass (a canvas clipped to `rain`, a mask of the window) and, now and then,
	// lightning: the `flash` frame fades in and out twice, slowly, never faster than two pulses a second.
	// Both stop for anyone who asked for less movement, and while the tab is hidden.
	import { onMount } from 'svelte';
	import { ui } from '#lib/ui.svelte.ts';
	let { src, alt, w, h, flash = null, rain = null, fill = 0.56, cell = false }: { src: string; alt: string; w: number; h: number; flash?: string | null; rain?: string | null; fill?: number; cell?: boolean } = $props();
	let box: HTMLDivElement, flashEl: HTMLImageElement | undefined = $state(), canvas: HTMLCanvasElement | undefined = $state();

	onMount(() => {
		function fit() {
			const dpr = window.devicePixelRatio || 1, across = box.parentElement!.clientWidth - 16;
			// in a cell: as large as the cell allows, both ways (the home screen never scrolls)
			// whole device pixels per art pixel where that leaves it large; below three, quarter steps, so a small screen is not left with a stamp
			if (cell) { const c = box.parentElement!, f = Math.min(c.clientWidth * dpr / w, c.clientHeight * dpr / h); box.style.setProperty('--k', `${Math.max(1, f >= 3 ? Math.floor(f) : Math.floor(f * 4) / 4) / dpr}px`); return; }
			// in a poster row the picture shares the width with a column either side, each at least 220 lettering pixels
			const wide = window.matchMedia('(min-width: 760px)').matches, t = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--t')) || 2;
			const room = wide && box.parentElement!.classList.contains('poster') ? across - 2 * 110 * t : across;
			const k = Math.max(1, Math.floor(Math.min(room * dpr / w, window.innerHeight * fill * dpr / h)));
			box.style.setProperty('--k', `${k / dpr}px`);
		}
		fit(); window.addEventListener('resize', fit);
		const seen = new ResizeObserver(fit); if (cell) seen.observe(box.parentElement!);
		let raf = 0, timer = 0, last = 0;
		const drops: { x: number; y: number; v: number; l: number }[] = [];
		const mask = new Image();
		if (rain && canvas) {
			mask.src = rain;
			for (let i = 0; i < 70; i++) drops.push({ x: Math.random() * w, y: Math.random() * h, v: 2.2 + Math.random() * 2.4, l: 3 + Math.floor(Math.random() * 4) });
			const ctx = canvas.getContext('2d')!;
			const step = (t: number) => {
				raf = requestAnimationFrame(step);
				if (ui.still || document.hidden || t - last < 40 || !mask.complete) return;
				last = t; ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, w, h);
				ctx.fillStyle = 'rgba(169, 191, 185, 0.55)';
				for (const d of drops) { d.y += d.v; if (d.y > h) { d.y = -d.l; d.x = Math.random() * w; } ctx.fillRect(Math.round(d.x), Math.round(d.y), 1, d.l); }
				ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(mask, 0, 0);
			};
			raf = requestAnimationFrame(step);
		}
		if (flash && flashEl) {
			const strike = () => {
				timer = window.setTimeout(strike, 9000 + Math.random() * 9000);
				if (ui.still || document.hidden) return;
				flashEl!.animate([{ opacity: 0 }, { opacity: 0.85, offset: 0.1 }, { opacity: 0.2, offset: 0.3 }, { opacity: 0.6, offset: 0.45 }, { opacity: 0 }], { duration: 1600, easing: 'ease-out' });
			};
			timer = window.setTimeout(strike, 2500);
		}
		return () => { seen.disconnect(); window.removeEventListener('resize', fit); cancelAnimationFrame(raf); clearTimeout(timer); };
	});
</script>

<div class="hero-art" bind:this={box} style="--w:{w};--h:{h}">
	<img class="hero-base" {src} {alt} width={w} height={h} />
	{#if flash}<img class="hero-flash" src={flash} alt="" width={w} height={h} bind:this={flashEl} />{/if}
	{#if rain}<canvas class="hero-rain" width={w} height={h} bind:this={canvas} aria-hidden="true"></canvas>{/if}
</div>
