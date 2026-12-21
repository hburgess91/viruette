<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import Dock from '#lib/components/Dock.svelte';
	import { player } from '#lib/player.svelte.ts';
	import { ui } from '#lib/ui.svelte.ts';
	let { data, children } = $props();
	let audio: HTMLAudioElement, menu: HTMLDialogElement;

	onMount(() => {
		player.attach(audio);
		const root = document.documentElement, reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
		// lettering and fittings sit on their own grid: a whole number of device pixels
		const grid = () => { const dpr = window.devicePixelRatio || 1, wide = window.matchMedia('(min-width: 760px)').matches;
			root.style.setProperty('--t', `${(wide ? Math.max(1, Math.round(2 * dpr)) : Math.max(Math.ceil(dpr), Math.floor((window.innerWidth * dpr) / 232))) / dpr}px`); };
		grid(); window.addEventListener('resize', grid);
		ui.still = reduce.matches;
		reduce.addEventListener('change', (e) => (ui.still = e.matches));
		document.addEventListener('visibilitychange', () => root.classList.toggle('away', document.hidden));
		return () => window.removeEventListener('resize', grid);
	});
	$effect(() => { document.documentElement.classList.toggle('still', ui.still); });
</script>

<a class="skip" href="#main">Skip to the page</a>
{#if data.meta.fixtures}<p class="study-note fit fit-notice">Development fixture preview{data.meta.asIfApproved ? ' / as if approved' : ''}</p>{/if}

<header class="bar fit fit-sign">
	<a class="brand" href="/" aria-label="Viruette, Boston indie rock. Front desk."><span class="brand-name">Viruette</span><span class="brand-tag">Boston indie rock</span></a>
	<nav class="nav" aria-label="Main">
		<a class="nav-wide fit fit-plate" href="/music">Music</a>
		<a class="nav-shows fit fit-plate" href="/shows">Shows</a>
		<a class="nav-wide nav-floor fit fit-plate" href="/cutting-room">Cutting room</a>
		<a class="nav-wide fit fit-plate" href="/epk">Press / booking</a>
		<button type="button" class="fit fit-holder" aria-haspopup="dialog" onclick={() => menu.showModal()}>Menu</button>
	</nav>
</header>

<main id="main" tabindex="-1">{@render children()}</main>

<footer class="foot">
	<p class="foot-name">Viruette Municipal Archive</p>
	<p><a class="link" href="/directory">Directory</a></p>
	<button type="button" class="link" aria-pressed={ui.still} onclick={() => (ui.still = !ui.still)}>{ui.still ? 'Resume rain and clock' : 'Pause rain and clock'}</button>
</footer>

<Dock />
<dialog class="menu" bind:this={menu} aria-labelledby="menu-h" onclick={(e) => { if (e.target === menu || (e.target as HTMLElement).closest('a')) menu.close(); }}>
	<div class="menu-head"><h2 id="menu-h">Directory</h2><button type="button" class="fit fit-holder" onclick={() => menu.close()}>Close</button></div>
	<ul class="board">
		<li><a href="/"><b>Front desk</b><span>Reception</span></a></li>
		{#each data.rooms as r}<li><a href={r.href}><b>{r.name}</b><span>{r.room}</span></a></li>{/each}
	</ul>
</dialog>
<audio bind:this={audio} preload="none"></audio>

<style>
	main:focus { outline: none; }
	.foot .link { display: inline-flex; align-items: center; }
</style>
