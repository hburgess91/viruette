<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import '../app.css';
	import { onMount, untrack } from 'svelte';
	import { page } from '$app/state';
	import { onNavigate, afterNavigate } from '$app/navigation';
	import { keyName } from '#lib/keys.ts';
	import Dock from '#lib/components/Dock.svelte';
	import Watch from '#lib/components/Watch.svelte';
	import Elsewhere from '#lib/components/Elsewhere.svelte';
	import MailingList from '#lib/components/MailingList.svelte';
	import Consent from '#lib/components/Consent.svelte';
	import { player } from '#lib/player.svelte.ts';
	import { ui } from '#lib/ui.svelte.ts';
	import { live } from '#lib/live.svelte.ts';
	import { keySounds } from '#lib/sfx.ts';
	import { ad } from '#lib/ad.svelte.ts';
	import { pixel } from '#lib/pixel.ts';
	import { analytics } from '#lib/analytics.ts';
	import { metricool } from '#lib/metricool.ts';
	let { data, children } = $props();
	let audio: HTMLAudioElement;
	const home = $derived(page.url.pathname === '/');
	const here = (href: string) => page.url.pathname === href || page.url.pathname.startsWith(href + '/');

	onMount(keySounds);
	onMount(() => pixel.boot(data.tracking));
	// set up before any page below mounts, so a page's own events are not lost (the measurement id is fixed at build time)
	const gaId = untrack(() => data.ga), mcOn = untrack(() => data.metricool);
	if (typeof window !== 'undefined') { analytics.boot(gaId); metricool.boot(mcOn); }
	afterNavigate(() => { analytics.page(); metricool.page(); });
	onMount(() => {
		player.attach(audio);
		const root = document.documentElement;
		// lettering and fittings sit on their own grid: a whole number of device pixels
		const grid = () => { const dpr = window.devicePixelRatio || 1, wide = window.matchMedia('(min-width: 760px)').matches;
			root.style.setProperty('--t', `${(wide ? Math.max(1, Math.round(2 * dpr)) : Math.max(Math.ceil(dpr), Math.floor((window.innerWidth * dpr) / 232))) / dpr}px`); };
		grid(); window.addEventListener('resize', grid);
		document.addEventListener('visibilitychange', () => root.classList.toggle('away', document.hidden));
		return () => window.removeEventListener('resize', grid);
	});
	// a visitor whose device asks for less motion gets a still site: no page transitions, no falling rain or lightning
	$effect(() => { live.load(data.known); });
	$effect(() => { const mq = window.matchMedia('(prefers-reduced-motion: reduce)'); const set = () => (ui.still = mq.matches); set(); mq.addEventListener('change', set); return () => mq.removeEventListener('change', set); });
	$effect(() => { document.documentElement.classList.toggle('still', ui.still); });
	$effect(() => { document.documentElement.classList.toggle('on-home', home); });
	// between pages the keys slide and resize into their new places (the same key keeps the same name on every page);
	// skipped in browsers without view transitions
	onNavigate((nav) => {
		if (!document.startViewTransition || ui.still || nav.from?.url.pathname === nav.to?.url.pathname) return;
		return new Promise((resolve) => { document.startViewTransition(async () => { resolve(); await nav.complete; }); });
	});
	// what a shared link shows: a page may give its own title, words and card in data.og
	const og = $derived((page.data.og ?? {}) as { title?: string; description?: string; image?: string });
</script>
<svelte:head>
	<meta property="og:site_name" content="Viruette" />
	<meta property="og:type" content="website" />
	<meta property="og:url" content="{data.origin}{page.url.pathname}" />
	<meta property="og:title" content={og.title ?? 'Viruette'} />
	<meta property="og:description" content={og.description ?? 'Viruette, Boston indie rock. Music, shows, demos, lyrics and videos.'} />
	<meta property="og:image" content="{data.origin}{og.image ?? '/media/og/default.png'}" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>

<a class="skip" href="#main">Skip to the page</a>
{#if data.meta.fixtures}<p class="study-note fit fit-notice">Development fixture preview{data.meta.asIfApproved ? ' / as if approved' : ''}</p>{/if}

{#if !home}<header class="keys-bar">
	<a class="brand" href="/" aria-label="Viruette, home"><img class="brand-logo" src="/art/logo/logo_small.png" alt="" width="76" height="44" style:view-transition-name="vt-logo" /><span class="brand-go"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M5 0h2v1H5zM4 1h4v1H4zM3 2h6v1H3zM2 3h8v1H2zM1 4h10v1H1zM0 5h12v1H0zM2 6h8v2H2zM2 8h3v4H2zM7 8h3v4H7z" /></svg>Full site</span></a>
	<nav class="keys" aria-label="Main">
		{#each data.nav as n}<a class={['plate key-s', n.lead && 'plate-lead']} href={n.href} aria-current={here(n.href) ? 'page' : undefined} style:view-transition-name={keyName(n.href)}>{#if n.lead}<Icon />{/if}{n.text}</a>{/each}
	</nav>
</header>{/if}

<main id="main" tabindex="-1" class={{ 'has-consent': data.consentWords }}>{@render children()}</main>
{#if data.consentWords}<Consent words={data.consentWords} marketing={data.tracking} analytics={!!data.ga || data.metricool} />{/if}

{#if !home}<footer class="foot">
	<Elsewhere links={data.social} />
	{#if !ad.on}<MailingList compact />{/if}
</footer>{/if}

<Dock />
<Watch />
<audio bind:this={audio} preload="none"></audio>

<style>
	main:focus { outline: none; }
</style>
