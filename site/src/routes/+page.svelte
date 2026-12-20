<script lang="ts">
	import PlayKey from '#lib/components/PlayKey.svelte';
	import Scene from '#lib/components/Scene.svelte';
	let { data } = $props();
</script>
<svelte:head>
	<title>Viruette / Boston indie rock</title>
	<meta name="description" content="Viruette, Boston indie rock. Music, shows, demos and press kit at the Viruette Municipal Archive." />
</svelte:head>

<section class="room" aria-label="Front desk">
	<Scene featured={data.featured} />
	<div class="desk" id="desk">
		<h1 class="vh">Viruette, Boston indie rock</h1>
		{#if data.featured}<PlayKey item={data.featured} />{/if}
		<a class="row" href={data.nextShow?.href ?? '/shows'}><span class="row-label">Shows</span><span class="row-value">{data.nextShow ? `${data.nextShow.when} / ${data.nextShow.where}` : 'None announced'}</span></a>
		<div class="pair">
			<a class="row" href="/directory"><span class="row-label">Directory</span></a>
			<a class="row" href="/epk"><span class="row-label">Press / booking</span></a>
		</div>
	</div>
</section>

{#if data.releases.length}
	<section class="below" aria-labelledby="h-rec">
		<h2 id="h-rec"><span class="h-ref">Records</span> Recently accessioned</h2>
		<div class="cards">
			{#each data.releases as r}
				<a class="card" href={r.href}>
					<span class="card-ref">{r.kind} / {r.issued}{#if r.fixture} <i class="stamp">Fixture</i>{/if}</span>
					<strong class="big">{r.title}</strong>
				</a>
			{/each}
		</div>
	</section>
{/if}
