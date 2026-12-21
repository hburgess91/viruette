<script lang="ts">
	import YearTabs from '#lib/components/YearTabs.svelte';
	let { data } = $props();
	let year: string | null = $state(null);
	const shown = (y: string) => year === null || year === 'all' || year === y;
</script>
<svelte:head><title>Press / Viruette</title><meta name="description" content="Writing about Viruette: reviews, interviews and features, newest first." /></svelte:head>
<div class="page">
	<p class="crumb"><a href="/">Home</a> / Cuttings</p>
	<h1 class="title">Press</h1>
	{#if data.awards.length}<section class="awards" aria-labelledby="h-awards">
		<h2 id="h-awards" class="label">Nominations</h2>
		<ul class="ledger tight">{#each data.awards as a}<li><div class="line two"><span class="name">{a.title}</span><span class="aside">{a.outlet}{a.year ? `, ${a.year}` : ''}</span></div></li>{/each}</ul>
	</section>{/if}
	{#if data.coverage.length}<section class="coverage">
						<YearTabs years={data.coverage.map((g) => g.year)} label="Coverage by year" bind:current={year} />
			<div class="year-list">{#each data.coverage as g (g.year)}<div class="year-group" hidden={!shown(g.year)}>
			{#if year === null || year === 'all'}<h3 class="label sub">{g.year}</h3>{/if}
			<ul class="ledger tight split" style="--rows:{Math.ceil(g.items.length / 2)}">{#each g.items as c, i}<li class={{ left: i < Math.ceil(g.items.length / 2) }}>{#if c.url}<a class="line two stack" href={c.url} target="_blank" rel="noopener"><span class="name">{c.title}</span><span class="aside">{c.outlet} / {c.date}</span></a>{:else}<div class="line two stack"><span class="name">{c.title}</span><span class="aside">{c.outlet} / {c.date}</span></div>{/if}</li>{/each}</ul></div>{/each}</div>
	</section>{/if}
	{#if !data.coverage.length}<p class="unavailable">Nothing filed yet.</p>{/if}
</div>
