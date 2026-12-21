<script lang="ts">
	import SongRow from '#lib/components/SongRow.svelte';
	let { data } = $props();
	// one run through the whole shelf: each record in running order, then the next record
	const run = $derived(data.shelves.flatMap((x) => x.songs.map((s) => s.lead.play)));
	const at = (slug: string) => data.shelves.flatMap((x) => x.songs).findIndex((s) => s.slug === slug);
	const albums = $derived(data.shelves.filter((x) => !x.release.single)), singles = $derived(data.shelves.filter((x) => x.release.single));
</script>
<svelte:head><title>The Records / The Cutting Room Floor / Viruette</title><meta name="description" content="Demos of songs from Viruette's records, in each record's running order." /></svelte:head>
<div class="page room-floor">
	<p class="crumb"><a href="/">Front desk</a> / <a href="/cutting-room">Cutting room floor</a> / The Records</p>
	<h1 class="title">The Records</h1>
	<p class="floor-count">Familiar songs in their earlier forms.</p>
	{#each albums as x (x.release.key)}
		<section class="shelf records" aria-labelledby="h-{x.release.key}">
			<header class="record-head">
				{#if x.release.art}<img src={'/' + x.release.art.url} alt="" width={x.release.art.width} height={x.release.art.height} loading="lazy" />{/if}
				<h2 id="h-{x.release.key}">{x.release.title}</h2>
				<p>{x.release.year ?? ''}{' / '}{x.songs.length} song{x.songs.length === 1 ? '' : 's'}, {x.recordings} recording{x.recordings === 1 ? '' : 's'}{#if x.release.href}{' / '}<a href={x.release.href}>the record as released</a>{/if}</p>
			</header>
			<ul class="songs">{#each x.songs as s (s.slug)}<SongRow song={s} numbered {run} at={at(s.slug)} aside={s.takes.every((t) => t.before) ? 'before Viruette' : null} />{/each}</ul>
		</section>
	{/each}
	{#if singles.length}
		<section class="shelf records" aria-labelledby="h-singles">
			<header class="record-head plain"><h2 id="h-singles">Standalone singles</h2></header>
			<ul class="songs">{#each singles as x (x.release.key)}{#each x.songs as s (s.slug)}<SongRow song={s} {run} at={at(s.slug)} aside={[x.release.year ? `single, ${x.release.year}` : 'single', s.takes.every((t) => t.before) ? 'before Viruette' : null].filter(Boolean).join(' / ')} />{/each}{/each}</ul>
		</section>
	{/if}
	{#if !data.shelves.length}<p class="unavailable">Nothing on this shelf yet.</p>{/if}
</div>
