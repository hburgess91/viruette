<script lang="ts">
	import SongRow from '#lib/components/SongRow.svelte';
	import { player } from '#lib/player.svelte.ts';
	import ShelfPicker, { type Pick } from '#lib/components/ShelfPicker.svelte';
	let { data } = $props();
	let current: string | null = $state(null);
	const all = $derived(data.shelves.flatMap((x) => x.songs));
	const years = (e: { from: string | null; to: string | null }) => (e.from === e.to ? (e.from ?? "") : [e.from, e.to].filter(Boolean).join("–"));
	const picks: Pick[] = $derived([{ key: 'all', title: 'All eras', sub: `${all.length} songs`, arts: [] }, ...data.shelves.map((x) => ({ key: x.era.key, title: x.era.label, sub: `${years(x.era)} / ${x.songs.length} song${x.songs.length === 1 ? '' : 's'}`, arts: [] }))]);
	const shown = (key: string) => current === null || current === 'all' || current === key;
	const run = $derived(all.map((s) => s.lead.play));
	function shuffle() { const r = [...run]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } player.playFrom(r, 0); }
</script>
<svelte:head><title>The Outtakes / The Cutting Room Floor / Viruette</title><meta name="description" content="Unreleased Viruette songs and session outtakes, by the period they were written." /></svelte:head>
<div class="page room-floor">
	<p class="crumb"><a href="/">Front desk</a> / <a href="/cutting-room">Cutting room floor</a> / The Outtakes</p>
	<h1 class="title">The Outtakes</h1>
	<p class="floor-count">Songs that never found a home.</p>
	{#if run.length}<div class="floor-actions"><button type="button" onclick={() => player.playFrom(run, 0)}>Play all {run.length}</button><button type="button" onclick={shuffle}>Shuffle</button></div>{/if}
	{#if picks.length > 1}<ShelfPicker {picks} label="Eras" bind:current />{/if}
	{#each data.shelves as x (x.era.key)}
		<section class="shelf outtakes" aria-labelledby="h-{x.era.key}" id={x.era.key} hidden={!shown(x.era.key)}>
			<h2 class="tape-label" id="h-{x.era.key}"><span>{x.era.label}</span><small>{x.era.from === x.era.to ? x.era.from : `${x.era.from}–${x.era.to}`} / {x.songs.length} song{x.songs.length === 1 ? '' : 's'}{#if x.era.provisional}{' / '}filed provisionally{/if}</small></h2>
			<ul class="songs">{#each x.songs as s (s.slug)}<SongRow song={s} {run} at={all.findIndex((a) => a.slug === s.slug)} aside={s.takes.find((t) => t.tag)?.tag ?? null} />{/each}</ul>
		</section>
	{/each}
	{#if !data.shelves.length}<p class="unavailable">Nothing on this shelf yet.</p>{/if}
</div>
