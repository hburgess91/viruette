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
		<a class="ticket fit fit-tag" href={data.nextShow?.href ?? '/shows'}><span class="row-label">Shows</span><span class="row-value">{data.nextShow ? `${data.nextShow.when} / ${data.nextShow.where}` : 'None announced'}</span></a>
		<div class="pair">
			<a class="drawer fit fit-drawer" href="/directory"><span class="row-label fit fit-holder">Directory</span></a>
			<a class="drawer fit fit-drawer" href="/epk"><span class="row-label fit fit-holder">Press / booking</span></a>
		</div>
	</div>
</section>

{#if data.releases.length}
	<section class="below" aria-labelledby="h-rec">
		<h2 id="h-rec"><span class="h-ref">Records</span> Recently accessioned</h2>
		<div class="racks four">
			{#each data.releases as r}
				<a class="card sleeve-card" href={r.href}>
					{#if r.art}<img class="cover" src={r.art.thumb} alt={r.art.alt} width="480" height="480" loading="lazy" />{/if}
					<span class="card-ref"><span>{r.kind}{#if r.fixture} <i class="stamp">Fixture</i>{/if}</span><span>{r.issued}</span></span>
					<strong>{r.title}</strong>
				</a>
			{/each}
		</div>
	</section>
{/if}
