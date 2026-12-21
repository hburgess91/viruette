<script lang="ts">
	let { data } = $props();
</script>
<svelte:head><title>Music / Viruette</title><meta name="description" content="Releases by Viruette." /></svelte:head>
<div class="page">
	<p class="crumb"><a href="/">Front desk</a> / Records</p>
	<h1 class="title">Music</h1>
	<div class="racks music-racks">
		{#each data.releases as r}
			<a class="card sleeve-card" href={r.href}>
				{#if r.art}<img class="cover" src={r.art.thumb} alt={r.art.alt} width="480" height="480" loading="lazy" />{/if}
				<span class="card-ref"><span>{r.kind}{#if r.fixture} <i class="stamp">Fixture</i>{/if}</span><span>{r.issued}</span></span>
				<strong>{r.title}</strong>
				<span class="card-out">{r.tracks} {r.tracks === 1 ? 'track' : 'tracks'}</span>
			</a>
		{/each}
	</div>
</div>
