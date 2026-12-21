<script lang="ts">
	import { onMount } from 'svelte';
	import SongRow from '#lib/components/SongRow.svelte';
	let { data } = $props();
	let q = $state(''), era = $state(''), rel = $state('');
	const active = $derived(q.trim().length > 0 || era !== '' || rel !== '');
	const found = $derived(!active ? [] : data.index.filter((s) => (!q.trim() || q.trim().toLowerCase().split(/\s+/).every((w) => s.search.includes(w))) && (!era || (era === 'before' ? s.early : s.era === era)) && (!rel || s.rel === rel)));
	onMount(() => { const p = new URLSearchParams(location.search); q = p.get('q') ?? ''; era = p.get('era') ?? ''; rel = p.get('release') ?? ''; });
	$effect(() => { // keep the address in step, so a search can be sent to someone
		const p = new URLSearchParams(); if (q.trim()) p.set('q', q.trim()); if (era) p.set('era', era); if (rel) p.set('release', rel);
		const next = `${location.pathname}${p.size ? '?' + p : ''}`; if (next !== location.pathname + location.search) history.replaceState(history.state, '', next);
	});
	const c = $derived(data.counts);
</script>
<svelte:head><title>The Cutting Room Floor / Viruette</title><meta name="description" content="Demos, outtakes and early recordings by Viruette." /></svelte:head>
<div class="page room-floor">
	<p class="crumb"><a href="/">Front desk</a> / Basement</p>
	<h1 class="title">The Cutting Room Floor</h1>
	<img class="floor-plate" src="/art/floor.png" alt="A basement cutting room: a tape machine and a splicing block on a bench under a lamp, a bin hung with strips of tape, offcuts on the floor." width="480" height="160" />
	{#if c.recordings}
		<p class="floor-count">{c.recordings} recordings of {c.songs} songs{#if data.fixture} / development fixtures{/if}</p>
		<nav class="doors" aria-label="Collections">
			<a class="door fit fit-drawer" href="/cutting-room/records"><span class="row-label fit fit-holder">The Records</span><span class="door-line">Familiar songs in their earlier forms.</span><span class="door-n">{c.records} songs</span></a>
			<a class="door fit fit-drawer" href="/cutting-room/outtakes"><span class="row-label fit fit-holder">The Outtakes</span><span class="door-line">Songs that never found a home.</span><span class="door-n">{c.outtakes} songs</span></a>
			<a class="door fit fit-drawer" href="/cutting-room/before-viruette"><span class="row-label fit fit-holder">Before Viruette</span><span class="door-line">The recordings that preceded the band.</span><span class="door-n">{c.before} songs</span></a>
		</nav>
		<section class="find" aria-labelledby="h-find">
			<h2 class="label" id="h-find">Find a recording</h2>
			<div class="find-row">
				<label class="find-q"><span class="vh">Song, version or take number</span><input type="search" bind:value={q} placeholder="Song, version or take number" autocomplete="off" spellcheck="false" /></label>
				<label><span class="vh">Era</span><select bind:value={era}><option value="">Any era</option>{#each data.eras as e}<option value={e.key}>{e.label}</option>{/each}</select></label>
				<label><span class="vh">Release</span><select bind:value={rel}><option value="">Any release</option>{#each data.releases as r}<option value={r.key}>{r.label}</option>{/each}</select></label>
			</div>
			<p class="find-n" role="status" aria-live="polite">{active ? `${found.length} song${found.length === 1 ? '' : 's'}` : ''}</p>
			{#if active && found.length}
				<div class="shelf outtakes"><ul class="songs">{#each found as s (s.slug)}<SongRow song={s} aside={s.release?.title ?? null} />{/each}</ul></div>
			{:else if active}<p class="unavailable">Nothing by that name down here.</p>{/if}
		</section>
	{:else}<p class="unavailable">Nothing has been brought up from the basement yet.</p>{/if}
</div>
