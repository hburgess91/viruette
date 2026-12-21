<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import Dock from '#lib/components/Dock.svelte';
	import { player } from '#lib/player.svelte.ts';
	import { ui } from '#lib/ui.svelte.ts';
	let { data, children } = $props();
	let audio: HTMLAudioElement;
	const home = $derived(page.url.pathname === '/');
	const here = (href: string) => page.url.pathname === href || page.url.pathname.startsWith(href + '/');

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
	$effect(() => { document.documentElement.classList.toggle('on-home', home); });
</script>

<a class="skip" href="#main">Skip to the page</a>
{#if data.meta.fixtures}<p class="study-note fit fit-notice">Development fixture preview{data.meta.asIfApproved ? ' / as if approved' : ''}</p>{/if}

{#if !home}<header class="bar fit fit-sign">
	<a class="brand" href="/" aria-label="Viruette, home"><img class="brand-logo" src="/art/logo/logo_small.png" alt="" width="76" height="44" /><span class="brand-tag">Boston indie rock</span></a>
	<nav class="nav" aria-label="Main">
		{#each data.nav as n}<a href={n.href} aria-current={here(n.href) ? 'page' : undefined}>{n.text}</a>{/each}
	</nav>
</header>{/if}

<main id="main" tabindex="-1">{@render children()}</main>

{#if !home}<footer class="foot">
	<p class="foot-name">Viruette</p>
	<ul class="foot-links">{#each data.rooms as r}<li><a class="link" href={r.href}>{r.name}</a></li>{/each}</ul>
	<button type="button" class="link" aria-pressed={ui.still} onclick={() => (ui.still = !ui.still)}>{ui.still ? 'Resume rain and clock' : 'Pause rain and clock'}</button>
</footer>{/if}

<Dock />
<audio bind:this={audio} preload="none"></audio>

<style>
	main:focus { outline: none; }
	.foot .link { display: inline-flex; align-items: center; }
</style>
