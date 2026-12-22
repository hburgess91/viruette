<script lang="ts">
	import YearTabs from '#lib/components/YearTabs.svelte';
	let { data } = $props();
	let year: string | null = $state(null);
	const outlets = $derived([...new Set(data.awards.map((a) => a.outlet))]);
	const shown = (y: string) => year === null || year === 'all' || year === y;
</script>
<svelte:head><title>Press / Viruette</title><meta name="description" content="Writing about Viruette: reviews, interviews and features, newest first." /></svelte:head>
<div class="page">
	<h1 class="title">Press</h1>
	{#if data.bio}<p class="press-bio">{data.bio}</p>{/if}
	{#if data.contact}<p class="press-contact"><span>Booking and press</span><a href="mailto:{data.contact}">{data.contact}</a></p>{/if}
	{#if data.awards.length}<section class="awards" aria-labelledby="h-awards">
		<h2 id="h-awards" class="label">{data.awards.some((a) => a.honour) ? 'Nominations and honours' : outlets.length === 1 ? `${outlets[0]} nominations` : 'Nominations'}</h2>
		<ul class="rosettes">{#each data.awards as a}<li class="rosette">
			<span class="ros-badge" aria-hidden="true">’{a.year.slice(2)}</span>
			<span class="ros-text"><b>{a.title.split(/, for /)[0]}</b>{#if a.title.includes(', for ')}<small>{a.title.split(/, for /)[1]}</small>{/if}{#if outlets.length > 1}<small>{a.outlet}</small>{/if}<span class="vh">, {a.outlet} {a.year}</span></span>
		</li>{/each}</ul>
	</section>{/if}
	{#if data.coverage.length}<section class="coverage">
						<YearTabs years={data.coverage.map((g) => g.year)} label="Coverage by year" bind:current={year} />
			<div class="year-list">{#each data.coverage as g (g.year)}<div class="year-group" hidden={!shown(g.year)}>
			{#if year === null || year === 'all'}<h3 class="label sub">{g.year}</h3>{/if}
			<ul class="ledger tight split" style="--rows:{Math.ceil(g.items.length / 2)}">{#each g.items as c, i}<li class={{ left: i < Math.ceil(g.items.length / 2) }}>{#if c.url}<a class="line two stack" href={c.url} target="_blank" rel="noopener"><span class="name">{c.title}</span><span class="aside">{c.outlet} / {c.date}</span></a>{:else}<div class="line two stack"><span class="name">{c.title}</span><span class="aside">{c.outlet} / {c.date}</span></div>{/if}</li>{/each}</ul></div>{/each}</div>
	</section>{/if}
	{#if !data.coverage.length}<p class="unavailable">Nothing filed yet.</p>{/if}
</div>
