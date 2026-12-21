<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { onNavigate } from '$app/navigation';
	import { keyName } from '#lib/keys.ts';
	import Dock from '#lib/components/Dock.svelte';
	import Elsewhere from '#lib/components/Elsewhere.svelte';
	import { player } from '#lib/player.svelte.ts';
	import { ui } from '#lib/ui.svelte.ts';
	import { deck } from '#lib/deck.svelte.ts';
	import { afterNavigate } from '$app/navigation';
	let { data, children } = $props();
	let audio: HTMLAudioElement, sheet: HTMLDivElement, bar: HTMLElement | undefined = $state();
	const home = $derived(page.url.pathname === '/');
	const here = (href: string) => page.url.pathname === href || page.url.pathname.startsWith(href + '/');

	onMount(() => {
		player.attach(audio);
		const root = document.documentElement;
		// lettering and fittings sit on their own grid: a whole number of device pixels
		const grid = () => { const dpr = window.devicePixelRatio || 1, wide = window.matchMedia('(min-width: 760px)').matches;
			root.style.setProperty('--t', `${(wide ? Math.max(1, Math.round(2 * dpr)) : Math.max(Math.ceil(dpr), Math.floor((window.innerWidth * dpr) / 232))) / dpr}px`); };
		grid(); window.addEventListener('resize', grid);
		// the spread: wide enough and tall enough for columns, and not the home page (which is one screen already)
		const wide = window.matchMedia('(min-width: 1100px) and (min-height: 600px)');
		const fit = () => { deck.on = wide.matches && location.pathname !== '/'; root.classList.toggle('spread', deck.on); requestAnimationFrame(() => deck.measure()); };
		deck.sheet = sheet;
		fit(); wide.addEventListener('change', fit); window.addEventListener('resize', () => deck.measure());
		let frame = 0; const later = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => deck.measure()); };
		new MutationObserver(later).observe(sheet, { subtree: true, childList: true, attributes: true, characterData: true });
		sheet.addEventListener('load', later, true); document.fonts?.ready.then(later); document.fonts?.addEventListener?.('loadingdone', later);
		new ResizeObserver(() => root.style.setProperty('--bar-h', `${Math.ceil(bar?.getBoundingClientRect().bottom ?? 0)}px`)).observe(document.body);
		// wheel and trackpad turn pages; one turn per gesture
		let sum = 0, rest = 0;
		window.addEventListener('wheel', (e) => {
			if (!deck.on || (e.target as Element).closest?.('.dock, .picker')) return;
			e.preventDefault();
			const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY, now = performance.now();
			if (now < rest) return;
			sum += d; if (Math.abs(sum) > 50) { deck.turn(Math.sign(sum)); sum = 0; rest = now + 450; }
		}, { passive: false });
		window.addEventListener('keydown', (e) => {
			if (!deck.on || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || (e.target as Element).closest?.('input, textarea, select, [contenteditable]')) return;
			const by = ({ ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 } as Record<string, number>)[e.key];
			if (by) { e.preventDefault(); deck.turn(by); } else if (e.key === 'Home') deck.go(0); else if (e.key === 'End') deck.go(deck.pages - 1);
		});
		// keyboard focus moving onto another page turns to it
		sheet.addEventListener('focusin', (e) => { if (deck.on) deck.go(deck.pageOf(e.target as Element)); });
		afterNavigate(() => { fit(); deck.page = 0; for (const ms of [250, 800, 2000]) setTimeout(later, ms); requestAnimationFrame(() => { deck.measure(); if (location.hash) deck.reveal(document.getElementById(decodeURIComponent(location.hash.slice(1)))); }); });
		document.addEventListener('visibilitychange', () => root.classList.toggle('away', document.hidden));
		return () => window.removeEventListener('resize', grid);
	});
	$effect(() => { document.documentElement.classList.toggle('still', ui.still); });
	$effect(() => { document.documentElement.classList.toggle('on-home', home); });
	// between pages the keys slide and resize into their new places (the same key keeps the same name on every page);
	// skipped in browsers without view transitions
	onNavigate((nav) => {
		if (!document.startViewTransition || ui.still || nav.from?.url.pathname === nav.to?.url.pathname) return;
		return new Promise((resolve) => { document.startViewTransition(async () => { resolve(); await nav.complete; }); });
	});
</script>

<a class="skip" href="#main">Skip to the page</a>
{#if data.meta.fixtures}<p class="study-note fit fit-notice">Development fixture preview{data.meta.asIfApproved ? ' / as if approved' : ''}</p>{/if}

{#if !home}<header class="keys-bar" bind:this={bar}>
	<a class="brand" href="/" aria-label="Viruette, home"><img class="brand-logo" src="/art/logo/logo_small.png" alt="" width="76" height="44" style:view-transition-name="vt-logo" /></a>
	<nav class="keys" aria-label="Main">
		{#each data.nav as n}<a class="plate key-s" href={n.href} aria-current={here(n.href) ? 'page' : undefined} style:view-transition-name={keyName(n.href)}>{n.text}</a>{/each}
	</nav>
</header>{/if}

<main id="main" tabindex="-1"><div class="sheet" bind:this={sheet} style:--turn={deck.page}>
	{@render children()}
	{#if !home}<footer class="foot">
		<p class="foot-name">Viruette</p>
		<ul class="foot-links">{#each data.rooms as r}<li><a class="link" href={r.href}>{r.name}</a></li>{/each}</ul>
		<Elsewhere links={data.social} />
	</footer>{/if}
</div></main>

{#if deck.on && deck.pages > 1}<nav class="pager" aria-label="Pages">
	<button type="button" class="plate key-s pager-key" onclick={() => deck.turn(-1)} disabled={deck.page === 0} aria-label="Previous page">&#9664;</button>
	<span class="pager-count" aria-live="polite">{deck.page + 1} / {deck.pages}</span>
	<button type="button" class="plate key-s pager-key" onclick={() => deck.turn(1)} disabled={deck.page === deck.pages - 1} aria-label="Next page">&#9654;</button>
</nav>{/if}

<Dock />
<audio bind:this={audio} preload="none"></audio>

<style>
	main:focus { outline: none; }
	.foot .link { display: inline-flex; align-items: center; }
</style>
