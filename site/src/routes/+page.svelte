<script lang="ts">
	import Scene from '#lib/components/Scene.svelte';
	let { data } = $props();
	const l = $derived(data.latest);
</script>
<svelte:head>
	<title>Viruette / Boston indie rock</title>
	<meta name="description" content="Viruette, Boston indie rock. Music, shows, demos, lyrics and press kit." />
</svelte:head>

<h1 class="vh">Viruette, Boston indie rock</h1>
<Scene />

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

	{#if data.floor}
		<section class="home-block" aria-labelledby="h-demos">
			<h2 id="h-demos"><a href="/cutting-room">Demos: The Cutting Room Floor</a></h2>
			<p class="quiet-line">{data.floor.recordings} unreleased recordings.</p>
			<ul class="plain-list">
				<li><a href="/cutting-room/records"><span class="pl-when">The Records</span><span>Familiar songs in their earlier forms. {data.floor.records} songs</span></a></li>
				<li><a href="/cutting-room/outtakes"><span class="pl-when">The Outtakes</span><span>Songs that never found a home. {data.floor.outtakes} songs</span></a></li>
				<li><a href="/cutting-room/before-viruette"><span class="pl-when">Before Viruette</span><span>The recordings that preceded the band. {data.floor.before} songs</span></a></li>
			</ul>
		</section>
	{/if}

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
