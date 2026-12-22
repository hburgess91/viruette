<script lang="ts">let { data } = $props();</script>
<svelte:head><title>Objects / Viruette</title>{#if !data.objects.length}<meta name="robots" content="noindex" />{/if}<meta name="description" content="Setlists, posters, sleeves and other objects kept by Viruette." /></svelte:head>
<div class="page">
	<h1 class="title">Objects</h1>
	<div class="thumbs">
		{#each data.objects as o}
			<a class="card" href={o.href}>
				<span class="card-ref">{o.type} / {o.dated}{#if o.fixture} <i class="stamp">Fixture</i>{/if}</span>
				{#if o.pic}<img src={o.pic.url} width={o.pic.width} height={o.pic.height} alt={o.pic.alt} loading="lazy" style="width:100%;height:auto;display:block" />{/if}
				<strong>{o.title}</strong>
			</a>
		{/each}
	</div>
</div>
