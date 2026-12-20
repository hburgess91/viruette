<script lang="ts">
	let { data } = $props();
</script>
<svelte:head><title>Music / Viruette</title><meta name="description" content="Releases by Viruette." /></svelte:head>
<div class="page">
	<p class="crumb"><a href="/">Front desk</a> / Records</p>
	<h1 class="title">Music</h1>
	<div class="cards">
		{#each data.releases as r}
			<a class="card" href={r.href}>
				<span class="card-ref">{r.kind} / {r.issued}{#if r.fixture} <i class="stamp">Fixture</i>{/if}</span>
				<strong class="big">{r.title}</strong>
				<span class="card-out">{r.tracks} {r.tracks === 1 ? 'track' : 'tracks'}</span>
			</a>
		{/each}
	</div>
</div>
