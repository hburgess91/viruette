<script lang="ts">
	import SongRow from '#lib/components/SongRow.svelte';
	let { data } = $props();
	const all = $derived(data.shelves.flatMap((x) => x.songs));
	const run = $derived(all.map((s) => s.lead.play));
</script>
<svelte:head><title>Before Viruette / The Cutting Room Floor / Viruette</title><meta name="description" content="Recordings made before Viruette, by year." /></svelte:head>
<div class="page room-floor">
	<p class="crumb"><a href="/">Front desk</a> / <a href="/cutting-room">Cutting room floor</a> / Before Viruette</p>
	<h1 class="title">Before Viruette</h1>
	<p class="floor-count">The recordings that preceded the band.</p>
	{#each data.shelves as x (x.year)}
		<section class="shelf before" aria-labelledby="h-{x.year}">
			<h2 class="year-tab" id="h-{x.year}">{x.year}</h2>
			<ul class="songs">{#each x.songs as s (s.slug)}<SongRow song={s} {run} at={all.findIndex((a) => a.slug === s.slug)} aside={s.release ? (s.single ? 'later a single' : `later on ${s.release.title}`) : null} />{/each}</ul>
		</section>
	{/each}
	{#if !data.shelves.length}<p class="unavailable">Nothing on this shelf yet.</p>{/if}
</div>
