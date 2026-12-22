<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import SongRow from '#lib/components/SongRow.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { vtName, within } from '#lib/vt.ts';
	import ShelfPicker, { type PickGroup } from '#lib/components/ShelfPicker.svelte';
	import { player } from '#lib/player.svelte.ts';
	let { data } = $props();
	let current: string | null = $state(null);
	let opened: string | null = $state(null); // one song open at a time
	let byDate = $state(false), chosen = $state(false);
	function back() { if (history.state?.shelf) history.back(); else { history.replaceState(history.state, '', location.pathname + location.search); within(() => (chosen = false)); scrollTo({ top: 0 }); } }
	const dated = $derived(data.byDate.flatMap((g) => g.songs));
	const dRun = $derived(dated.map((s) => s.lead.play));
	const shelves = $derived(data.groups.flatMap((g) => g.shelves));
	const groups: PickGroup[] = $derived(data.groups.map((g) => ({ label: g.label, picks: g.shelves.map((x) => ({ key: x.key, title: x.title, sub: x.sub, arts: x.arts, demo: x.kind === 'record' })) })));
	// one run through everything, in the order the shelves are shown
	const all = $derived(shelves.flatMap((x) => x.songs));
	const run = $derived(all.map((s) => s.lead.play));
	const at = (slug: string) => all.findIndex((s) => s.slug === slug);
	const shown = (key: string) => current === null || current === key;
	const resolve = (h: string) => { const slug = h.replace(/^song-/, ''); return shelves.find((x) => x.songs.some((s) => s.slug === slug))?.key ?? null; };
	function shuffle() { const r = [...run]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } player.playFrom(r, 0); }
	// when the run moves on to a song on another shelf, the page follows it
	$effect(() => {
		const uid = player.current?.uid;
		untrack(() => { if (uid && seenUid !== undefined && uid !== seenUid) follow(uid); seenUid = uid ?? null; });
	});
	let seenUid: string | null | undefined;
	function follow(uid: string) {
		if (byDate) return;
		const x = shelves.find((x) => x.songs.some((s) => s.takes.some((t) => t.play.uid === uid))); if (!x || x.key === current) return;
		within(() => (current = x.key)); history.replaceState(history.state, '', '#' + x.key);
		requestAnimationFrame(() => document.querySelector('.song.playing')?.scrollIntoView({ block: 'nearest' }));
	}
	onMount(() => {
		// arriving at a song's own fragment: open its shelf, then bring the song into view
		const h = decodeURIComponent(location.hash.slice(1));
		const slug = h.replace(/^song-/, ''), s = all.find((x) => x.slug === slug);
		if (s && s.takes.length > 1) opened = slug;
		if (h && !shelves.some((x) => x.key === h)) requestAnimationFrame(() => document.getElementById('song-' + slug)?.scrollIntoView({ block: 'center' }));
	});
</script>
<svelte:head><title>Demos / The Cutting Room Floor / Viruette</title><meta name="description" content="Demos, outtakes and early recordings by Viruette, record by record and era by era." /></svelte:head>
<div class={['page room-floor floor-index', { chosen, dated: byDate }]}>
	<header class="floor-head">
		<img class="floor-art" src="/art/hero/tape.png" alt="" width="240" height="284" />
		<div class="floor-title">
			<h1 class="title">The Cutting Room Floor</h1>
			{#if data.recordings}<p class="floor-count">{data.recordings} demo recordings of {data.songs} songs{#if data.fixture} / development fixtures{/if}</p>
			<div class="floor-actions"><button type="button" onclick={shuffle}><Icon /> Shuffle<span class="wide-only"> everything</span></button><button type="button" aria-pressed={byDate} onclick={() => within(() => (byDate = !byDate))}>{byDate ? 'By record' : 'By date'}</button></div>
			{/if}
		</div>
	</header>
	{#if !data.recordings}<p class="unavailable">Nothing has been brought up from the basement yet.</p>
	{:else}
	<aside class="floor-side" hidden={byDate}>
		<ShelfPicker {groups} label="Records and eras" bind:current bind:chosen {resolve} />
	</aside>
	{/if}
	{#if data.recordings}
		<div class={['floor-main', { wide: byDate }]}>
		{#if byDate}
			{#each data.byDate as g (g.year)}
				<section class="shelf records by-date" aria-labelledby="y-{g.year}">
					<header class="record-head"><div class="head-text"><h2 id="y-{g.year}">{g.year}</h2><p>{g.songs.length} {g.songs.length === 1 ? 'song' : 'songs'} first recorded</p></div></header>
					<ul class="songs">{#each g.songs as s (s.slug)}<SongRow song={s} run={dRun} at={dated.indexOf(s)} n={dated.indexOf(s) + 1} aside={s.lead.when} bind:open={() => opened === s.slug, (v) => (opened = v ? s.slug : opened === s.slug ? null : opened)} />{/each}</ul>
				</section>
			{/each}
		{:else}
		{#each shelves as x (x.key)}
			<section class={['shelf', x.kind === 'record' ? 'records' : x.kind === 'era' ? 'outtakes' : 'before']} aria-labelledby="h-{x.key}" id={x.key} hidden={!shown(x.key)}>
				<button type="button" class="shelf-back" onclick={back}><span aria-hidden="true">◀</span> All records</button>
				<header class="record-head">
					{#if x.arts.length === 1}{#if x.href}<a class="head-art" href={x.href} aria-label="{x.title}, the record as released"><img src={x.arts[0]} alt="" width="96" height="96" style:view-transition-name={vtName('cover', x.href.split('/').pop()!)} /></a>{:else}<img class="head-art" src={x.arts[0]} alt="" width="96" height="96" />{/if}{/if}
					<div class="head-text"><h2 id="h-{x.key}">{x.title}</h2><p>{x.sub}</p></div>
					{#if x.songs.length > 1}<button type="button" class="head-play" onclick={() => player.playFrom(run, at(x.songs[0].slug))}><Icon /> Play all</button>{/if}
				</header>
				<ul class="songs">{#each x.songs as s, i (s.slug)}<SongRow song={s} numbered={x.kind === 'record' && x.key !== 'singles'} n={i + 1} {run} at={at(s.slug)} aside={x.kind === 'before' ? null : s.aside} bind:open={() => opened === s.slug, (v) => (opened = v ? s.slug : opened === s.slug ? null : opened)} />{/each}</ul>
			</section>
		{/each}
		{/if}
		</div>
	{/if}
</div>
