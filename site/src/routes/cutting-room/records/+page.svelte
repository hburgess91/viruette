<script lang="ts">
	import SongRow from '#lib/components/SongRow.svelte';
	import ShelfPicker, { type Pick } from '#lib/components/ShelfPicker.svelte';
	import { player } from '#lib/player.svelte.ts';
	let { data } = $props();
	let current: string | null = $state(null);
	// one run through the whole shelf: each record in running order, then the next record
	const run = $derived(data.shelves.flatMap((x) => x.songs.map((s) => s.lead.play)));
	const at = (slug: string) => data.shelves.flatMap((x) => x.songs).findIndex((s) => s.slug === slug);
	const albums = $derived(data.shelves.filter((x) => !x.release.single)), singles = $derived(data.shelves.filter((x) => x.release.single));
	const n = (k: number, w: string) => `${k} ${w}${k === 1 ? '' : 's'}`;
	const picks: Pick[] = $derived([
		...albums.map((x) => ({ key: x.release.key, title: x.release.title, sub: [x.release.year, n(x.songs.length, 'song')].filter(Boolean).join(' / '), arts: x.release.art ? ['/' + x.release.art.url] : [] })),
		...(singles.length ? [{ key: 'singles', title: 'Singles', sub: n(singles.reduce((k, x) => k + x.songs.length, 0), 'song'), arts: singles.flatMap((x) => (x.release.art ? ['/' + x.release.art.url] : [])) }] : [])
	]);
	const shown = (key: string) => current === null || current === key;
	// play one record from its first song, carrying on through the rest of the shelf
	const playRecord = (slug: string) => player.playFrom(run, at(slug));
</script>
<svelte:head><title>The Records / The Cutting Room Floor / Viruette</title><meta name="description" content="Demos of songs from Viruette's records, in each record's running order." /></svelte:head>
<div class="page room-floor">
	<p class="crumb"><a href="/">Front desk</a> / <a href="/cutting-room">Cutting room floor</a> / The Records</p>
	<h1 class="title">The Records</h1>
	<p class="floor-count">Familiar songs in their earlier forms.</p>
	{#if picks.length > 1}<ShelfPicker {picks} label="Records" bind:current />{/if}
	{#each albums as x (x.release.key)}
		<section class="shelf records" aria-labelledby="h-{x.release.key}" id={x.release.key} hidden={!shown(x.release.key)}>
			<header class="record-head plain">
				<h2 id="h-{x.release.key}">{x.release.title}</h2>
				<p>{x.release.year ?? ''}{' / '}{x.songs.length} song{x.songs.length === 1 ? '' : 's'}, {x.recordings} recording{x.recordings === 1 ? '' : 's'}{#if x.release.href}{' / '}<a href={x.release.href}>the record as released</a>{/if}</p>
				{#if current !== null}<p><button type="button" class="link-btn" onclick={() => playRecord(x.songs[0].slug)}>Play the demos in order</button></p>{/if}
			</header>
			<ul class="songs">{#each x.songs as s (s.slug)}<SongRow song={s} numbered {run} at={at(s.slug)} aside={s.takes.every((t) => t.before) ? 'before Viruette' : null} />{/each}</ul>
		</section>
	{/each}
	{#if singles.length}
		<section class="shelf records" aria-labelledby="h-singles" id="singles" hidden={!shown('singles')}>
			<header class="record-head plain"><h2 id="h-singles">Standalone singles</h2>{#if current !== null}<p><button type="button" class="link-btn" onclick={() => playRecord(singles[0].songs[0].slug)}>Play all {singles.reduce((k, x) => k + x.songs.length, 0)}</button></p>{/if}</header>
			<ul class="songs">{#each singles as x (x.release.key)}{#each x.songs as s (s.slug)}<SongRow song={s} {run} at={at(s.slug)} aside={[x.release.year ? `single, ${x.release.year}` : 'single', s.takes.every((t) => t.before) ? 'before Viruette' : null].filter(Boolean).join(' / ')} />{/each}{/each}</ul>
		</section>
	{/if}
	{#if !data.shelves.length}<p class="unavailable">Nothing on this shelf yet.</p>{/if}
</div>
