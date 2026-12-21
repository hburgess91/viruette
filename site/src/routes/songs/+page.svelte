<script lang="ts">
	let { data } = $props();
	const shown = $derived(data.songs);
</script>
<svelte:head><title>Songs / Viruette</title><meta name="description" content="Every Viruette song in the archive, with lyrics where the band has approved them." /></svelte:head>
<div class="page">
	<p class="crumb"><a href="/">Front desk</a> / Card index</p>
	<h1 class="title">Songs</h1>
	<ul class="ledger">
		{#each shown as s}<li><a class="line two" href={s.href}><span class="name">{s.title}</span><span class="aside">{s.words ? 'Words' : ''}{s.words && s.takes ? ' / ' : ''}{s.takes ? `${s.takes} ${s.takes === 1 ? 'recording' : 'recordings'}` : ''}</span></a></li>{/each}
	</ul>
	{#if !shown.length}<p class="unavailable">No songs have been filed yet.</p>{/if}
</div>
