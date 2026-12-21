<script lang="ts">
	import Hero from '#lib/components/Hero.svelte';
	import Elsewhere from '#lib/components/Elsewhere.svelte';
	import MailingList from '#lib/components/MailingList.svelte';
	import { keyName } from '#lib/keys.ts';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	let { data } = $props();
	// built pages are static: a show whose day has gone stops showing without waiting for the next build
	let today = $state('');
	onMount(() => { const d = new Date(); today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
	const next = $derived(data.next && (!today || data.next.date >= today) ? data.next : null);
	const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
	const nextShort = $derived(next && /^\d{4}-\d{2}-\d{2}$/.test(next.date) ? `${+next.date.slice(8)} ${MON[+next.date.slice(5, 7) - 1]}` : '');
	let card: HTMLElement | undefined = $state();
	// without a script the form posts and comes back with ?list=…: open the card again so its answer shows
	onMount(() => { if (page.url.searchParams.has('list')) card?.showPopover?.(); });
</script>
<svelte:head>
	<title>Viruette / Boston indie rock</title>
	<meta name="description" content="Viruette, Boston indie rock. Music, shows, demos, lyrics and press kit." />
</svelte:head>

<section class="home-screen" aria-labelledby="h-name">
	<div class="home-brand">
		<h1 id="h-name" class="home-name"><span class="vh">Viruette</span><span class="logo-wave" aria-hidden="true" style:view-transition-name="vt-logo"></span></h1>
		<Elsewhere links={data.social} list="list-card" />
		{#if data.contact}<p class="home-contact"><span>Press and booking</span><a href="mailto:{data.contact}">{data.contact}</a></p>{/if}
	</div>
	<div class="home-picture">
		<Hero cell weather src="/art/hero/bust.png" flash="/art/hero/bust_flash.png" rain="/art/hero/bust_rain.png" w={212} h={308}
			alt="A white jewellery display bust, cut off above the nose, with a spike earring and a skull pendant, on a wooden plinth before an arched window. Rain runs down the glass; the city is lit behind it." />
	</div>
	<div class="home-side">
		<nav class="plates home-plates" aria-label="Main">
			{#each data.nav as n}<a class="plate" href={n.href} style:view-transition-name={keyName(n.href)}>{n.text}{#if n.href === '/shows' && nextShort}<span class="plate-tag"><span class="vh">, next show </span>{nextShort}</span>{/if}</a>{/each}
		</nav>
	</div>
</section>
<div id="list-card" class="list-card card" popover bind:this={card}>
	<MailingList />
	<button type="button" class="list-close" popovertarget="list-card" popovertargetaction="hide"><span class="vh">Close</span><span aria-hidden="true">×</span></button>
</div>
