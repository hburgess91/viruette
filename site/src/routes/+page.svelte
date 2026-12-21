<script lang="ts">
	import Hero from '#lib/components/Hero.svelte';
	import Elsewhere from '#lib/components/Elsewhere.svelte';
	import { keyName } from '#lib/keys.ts';
	let { data } = $props();
</script>
<svelte:head>
	<title>Viruette / Boston indie rock</title>
	<meta name="description" content="Viruette, Boston indie rock. Music, shows, demos, lyrics and press kit." />
</svelte:head>

<section class="home-screen" aria-labelledby="h-name">
	<div class="home-brand">
		<h1 id="h-name" class="home-name"><span class="vh">Viruette</span><span class="logo-wave" aria-hidden="true" style:view-transition-name="vt-logo"></span></h1>
		<Elsewhere links={data.social} />
		{#if data.contact}<p class="home-contact"><span>Press and booking</span><a href="mailto:{data.contact}">{data.contact}</a></p>{/if}
	</div>
	<div class="home-picture">
		<Hero cell weather src="/art/hero/bust.png" flash="/art/hero/bust_flash.png" rain="/art/hero/bust_rain.png" w={212} h={308}
			alt="A white jewellery display bust, cut off above the nose, with a spike earring and a skull pendant, on a wooden plinth before an arched window. Rain runs down the glass; the city is lit behind it." />
	</div>
	<div class="home-side">
		<nav class="plates home-plates" aria-label="Main">
			{#each data.nav as n}<a class="plate" href={n.href} style:view-transition-name={keyName(n.href)}>{n.text}</a>{/each}
		</nav>
	</div>
</section>
