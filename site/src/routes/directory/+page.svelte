<script lang="ts">
	let { data } = $props();
</script>
<svelte:head><title>Directory / Viruette</title></svelte:head>
<div class="page">
	<p class="crumb"><a href="/">Front desk</a> / Directory</p>
	<h1 class="title">All departments</h1>
	<ul class="board">
		<li><a href="/"><b>Front desk</b><span>Reception</span></a></li>
		{#each data.rooms as r}<li><a href={r.href}><b>{r.name}</b><span>{r.room}</span></a></li>{/each}
	</ul>
</div>
