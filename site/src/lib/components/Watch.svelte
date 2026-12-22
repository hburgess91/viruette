<script lang="ts">
	// The song's picture, filling the screen. The engine is only fetched when someone asks to watch.
	import { onMount } from 'svelte';
	import { player } from '#lib/player.svelte.ts';
	import { watch } from '#lib/watch.svelte.ts';
	import Icon from './Icon.svelte';
	let canvas: HTMLCanvasElement | undefined = $state();
	let viz: import('#lib/viz/engine.ts').Viz | null = null;
	let shown = $state(true), idle = 0, chName = $state(''), chNum = $state(1), chHint = $state(false);
	// turn the dial: the key, the keyboard, or a swipe up or down on the picture
	const turn = () => { viz?.turn(); chHint = false; try { localStorage.setItem('turned', '1'); } catch {} wake(); };
	let swipeY = 0, swipeX = 0;
	const down = (e: PointerEvent) => { swipeY = e.clientY; swipeX = e.clientX; };
	const up = (e: PointerEvent) => { const dy = e.clientY - swipeY, dx = e.clientX - swipeX; if (Math.abs(dy) > 50 && Math.abs(dy) > Math.abs(dx) * 1.5) turn(); };
	// for looking at a world without playing anything: ?viz=<recording key>&t=<seconds>[&ch=<n>]
	let test: { key: string; t0: number; at: number; ch: number; world?: string; v?: number } | null = null;
	const wake = () => { shown = true; clearTimeout(idle); idle = window.setTimeout(() => (shown = false), 2600); };
	onMount(() => {
		const q = new URLSearchParams(location.search), key = q.get('viz');
		if (key) { test = { key, t0: +(q.get('t') || 0), at: performance.now(), ch: +(q.get('ch') || 0), world: q.get('world') || undefined, v: q.has('v') ? +q.get('v')! : undefined }; watch.show(); }
		const pop = () => { if (watch.open && !history.state?.watch) watch.open = false; };
		addEventListener('popstate', pop);
		return () => removeEventListener('popstate', pop);
	});
	$effect(() => {
		if (!watch.open || !canvas) return;
		let gone = false, v: typeof viz = null;
		const el = canvas;
		import('#lib/viz/engine.ts').then(({ Viz }) => {
			if (gone) return;
			const tt = test;
			v = viz = new Viz(el, tt ? () => ({ t: tt.t0 + (performance.now() - tt.at) / 1000, playing: true }) : () => player.now());
			v.onChannel((n) => { chName = n; chNum = (v?.channel ?? 0) + 1; });
			// point at the dial the first few times, until someone has turned it
			if (!tt) { let n = 0; try { if (!localStorage.getItem('turned')) { n = +(localStorage.getItem('ch-hints') || 0); localStorage.setItem('ch-hints', String(n + 1)); } else n = 9; } catch {} if (n < 4) { chHint = true; setTimeout(() => (chHint = false), 6500); } }
			if (tt) v.song(`/x/${tt.key}.m4a`, 0, { world: tt.world, v: tt.v }).then(() => { if (tt.ch) v?.turn(tt.ch); document.documentElement.dataset.vizReady = '1'; });
			else if (player.current) v.song(player.current.url, player.current.durationS);
			v.start();
		});
		const size = () => v?.resize();
		const key = (e: KeyboardEvent) => { if (e.key === 'Escape') watch.hide(); else if (e.key === ' ') { e.preventDefault(); player.toggle(); } else if (e.key === 'c' || e.key === 'ArrowUp' || e.key === 'ArrowDown') turn(); else wake(); };
		addEventListener('resize', size); addEventListener('keydown', key);
		document.documentElement.classList.add('watching');
		wake();
		return () => { gone = true; v?.stop(); viz = null; removeEventListener('resize', size); removeEventListener('keydown', key); document.documentElement.classList.remove('watching'); clearTimeout(idle); };
	});
	// a new song brings its own picture
	$effect(() => { const cur = player.current; if (watch.open && cur && !test) viz?.song(cur.url, cur.durationS); });
</script>
{#if watch.open}
	<div class={['watch', { calm: !shown }]} role="dialog" tabindex="-1" aria-modal="true" aria-label="Watching {player.current?.title ?? 'the song'}" onpointermove={wake} onpointerdown={wake}>
		<canvas bind:this={canvas} aria-hidden="true" onpointerdown={down} onpointerup={up}></canvas>
		<button type="button" class="watch-close" onclick={() => watch.hide()}><span aria-hidden="true">×</span><span class="vh">Close the picture</span></button>
		{#if player.current}
			<div class="watch-bar">
				<button type="button" class="watch-key" aria-label={player.playing ? 'Pause' : 'Play'} onclick={() => player.toggle()}><Icon playing={player.playing} /></button>
				<p class="watch-title"><b>{player.current.title}</b>{#if player.current.sub}<span>{player.current.sub}</span>{/if}</p>
				{#if player.queue.length > 1}<button type="button" class="watch-key" aria-label="Next" disabled={player.index >= player.queue.length - 1} onclick={() => player.next()}>&gt;</button>{/if}
				<div class="ch-slot">
					{#if chHint}<span class="ch-hint" aria-hidden="true">Change the channel</span>{/if}
					<button type="button" class="watch-ch" aria-label="Change channel{chName ? ` (now ${chName})` : ''}" onclick={turn}><small>Channel</small><span class="ch-num">{String(chNum).padStart(2, '0')}</span><b aria-hidden="true">▲</b></button>
				</div>
			</div>
		{/if}
	</div>
{/if}
