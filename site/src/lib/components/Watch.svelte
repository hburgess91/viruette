<script lang="ts">
	// The song's picture, filling the screen. The engine is only fetched when someone asks to watch.
	import { onMount } from 'svelte';
	import { player } from '#lib/player.svelte.ts';
	import { watch } from '#lib/watch.svelte.ts';
	import Icon from './Icon.svelte';
	let canvas: HTMLCanvasElement | undefined = $state();
	let viz: import('#lib/viz/engine.ts').Viz | null = null;
	let shown = $state(true), idle = 0;
	const wake = () => { shown = true; clearTimeout(idle); idle = window.setTimeout(() => (shown = false), 2600); };
	onMount(() => {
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
			v = viz = new Viz(el, () => player.now());
			if (player.current) v.song(player.current.url, player.current.durationS);
			v.start();
		});
		const size = () => v?.resize();
		const key = (e: KeyboardEvent) => { if (e.key === 'Escape') watch.hide(); else if (e.key === ' ') { e.preventDefault(); player.toggle(); } else wake(); };
		addEventListener('resize', size); addEventListener('keydown', key);
		document.documentElement.classList.add('watching');
		wake();
		return () => { gone = true; v?.stop(); viz = null; removeEventListener('resize', size); removeEventListener('keydown', key); document.documentElement.classList.remove('watching'); clearTimeout(idle); };
	});
	// a new song brings its own picture
	$effect(() => { const cur = player.current; if (watch.open && cur) viz?.song(cur.url, cur.durationS); });
</script>
{#if watch.open}
	<div class={['watch', { calm: !shown }]} role="dialog" tabindex="-1" aria-modal="true" aria-label="Watching {player.current?.title ?? 'the song'}" onpointermove={wake} onpointerdown={wake}>
		<canvas bind:this={canvas} aria-hidden="true"></canvas>
		<button type="button" class="watch-close" onclick={() => watch.hide()}><span aria-hidden="true">×</span><span class="vh">Close the picture</span></button>
		{#if player.current}
			<div class="watch-bar">
				<button type="button" class="watch-key" aria-label={player.playing ? 'Pause' : 'Play'} onclick={() => player.toggle()}><Icon playing={player.playing} /></button>
				<p class="watch-title"><b>{player.current.title}</b>{#if player.current.sub}<span>{player.current.sub}</span>{/if}</p>
				{#if player.queue.length > 1}<button type="button" class="watch-key" aria-label="Next" disabled={player.index >= player.queue.length - 1} onclick={() => player.next()}>&gt;</button>{/if}
			</div>
		{/if}
	</div>
{/if}
