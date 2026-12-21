<script lang="ts">
	import Hero from '#lib/components/Hero.svelte';
	let { data } = $props();
	const l = $derived(data.latest);
</script>
<svelte:head>
	<title>Viruette / Boston indie rock</title>
	<meta name="description" content="Viruette, Boston indie rock. Music, shows, demos, lyrics and press kit." />
</svelte:head>

<section class="splash home-splash poster" aria-labelledby="h-name">
	<h1 id="h-name" class="splash-logo poster-name"><span class="vh">Viruette</span><span class="logo-wave" aria-hidden="true"></span></h1>
	<Hero src="/art/hero/bust.png" flash="/art/hero/bust_flash.png" rain="/art/hero/bust_rain.png" w={212} h={308} fill={0.72}
		alt="A white jewellery display bust, cut off above the nose, with a spike earring and a skull pendant, on a wooden plinth before an arched window. Rain runs down the glass; the city is lit behind it." />
	<nav class="plates" aria-label="Start here">
		{#if l}<a class="plate red" href={l.links[0]?.url ?? l.href} rel={l.links[0] ? 'noopener' : undefined}>Listen to {l.title}</a>{/if}
		{#if data.floor}<a class="plate" href="/cutting-room">Demos</a>{/if}
		<a class="plate" href="/shows">Shows</a>
		<a class="plate" href="/lyrics">Lyrics</a>
	</nav>
</section>

<div class="home">
	{#if l}
		<section class="latest" aria-labelledby="h-latest">
			{#if l.art}<div class="latest-art"><img src={l.art.thumb} alt={l.art.alt} width="480" height="480" /></div>{/if}
			<div class="latest-text">
				<p class="eyebrow">Latest {l.kind.toLowerCase()} / {l.issued}{#if l.fixture} / Development fixture{/if}</p>
				<h2 id="h-latest"><a href={l.href}>{l.title}</a></h2>
				<ul class="listen">
					{#each l.links as k}<li><a class="go" href={k.url} rel="noopener">Listen on {k.text}</a></li>{/each}
					<li><a class="go quiet" href={l.href}>Tracks, lyrics and credits</a></li>
				</ul>
			</div>
		</section>
	{/if}

	<section class="home-block" aria-labelledby="h-shows">
		<h2 id="h-shows"><a href="/shows">Shows</a></h2>
		{#if data.shows.length}
			<ul class="plain-list">{#each data.shows as s}<li><a href={s.href}><span class="pl-when">{s.when}</span><span>{s.where}</span></a></li>{/each}</ul>
		{:else}
			<p class="quiet-line">No shows announced.</p>
		{/if}
	</section>


	{#if data.more.length}
		<section class="home-block" aria-labelledby="h-more">
			<h2 id="h-more"><a href="/music">More music</a></h2>
			<div class="racks six">
				{#each data.more as r}
					<a class="sleeve" href={r.href}>
						{#if r.art}<img src={r.art.thumb} alt="" width="480" height="480" loading="lazy" />{/if}
						<strong>{r.title}</strong>
						<span>{r.kind} / {r.year}{#if r.fixture} / Fixture{/if}</span>
					</a>
				{/each}
			</div>
		</section>
	{/if}
</div>
