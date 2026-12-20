<script lang="ts">
	let { data } = $props();
	let q = $state('');
	const shown = $derived(data.songs.filter((s) => s.title.toLowerCase().includes(q.trim().toLowerCase())));
</script>
<svelte:head><title>Songs / Viruette</title><meta name="description" content="Every Viruette song in the archive, with lyrics where the band has approved them." /></svelte:head>
<div class="page">
	<p class="crumb"><a href="/">Front desk</a> / Card index</p>
	<h1 class="title">Songs</h1>
	<label class="find"><span>Find a song</span><input type="search" bind:value={q} autocomplete="off" /></label>
	<ul class="ledger">
		{#each shown as s}<li><a class="line two" href={s.href}><span class="name">{s.title}</span><span class="aside">{s.words ? 'Words' : ''}{s.words && s.takes ? ' / ' : ''}{s.takes ? `${s.takes} ${s.takes === 1 ? 'recording' : 'recordings'}` : ''}</span></a></li>{/each}
	</ul>
	{#if !shown.length}<p class="unavailable" role="status">No song by that name.</p>{/if}
</div>
<style>
	.find { display: grid; gap: calc(3 * var(--t)); font-family: var(--typed); text-transform: uppercase; color: var(--lamp); }
	.find input { min-height: 44px; padding: 0 calc(6 * var(--t)); background: var(--page); color: var(--ink); border: var(--t) solid var(--night); font: 1.0625rem var(--read); border-radius: 0; }
</style>
