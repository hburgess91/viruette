<script lang="ts">
	import PlayKey from '#lib/components/PlayKey.svelte';
	let { data } = $props();
	import YearTabs from '#lib/components/YearTabs.svelte';
	let year: string | null = $state(null);
	const shown = (y: string) => year === null || year === 'all' || year === y;
	let copied = $state('');
	async function copy(text: string, what: string) { try { await navigator.clipboard.writeText(text); copied = `${what} copied.`; } catch { copied = ''; } }
</script>
<svelte:head><title>Press kit and booking / Viruette</title><meta name="description" content="Viruette press kit: biography, photographs, music and booking contact." /></svelte:head>
<div class="page">
	<p class="crumb"><a href="/">Front desk</a> / Enquiries</p>
	<h1 class="title">Press kit / booking</h1>
	<p class="facts"><span>{data.name}</span>{#if data.fixture}<span class="fx">Development fixture</span>{/if}</p>
	<div class="grid2">
		<div style="display:grid;gap:calc(8 * var(--t))">
			{#if data.booking || data.press}
				<div class="paper">
					<span class="ref">Contact</span>
					{#if data.booking}<p>Booking: <a href="mailto:{data.booking}">{data.booking}</a></p>{/if}
					{#if data.press}<p>Press: <a href="mailto:{data.press}">{data.press}</a></p>{/if}
				</div>
			{/if}
			{#if data.elsewhere.length}
				<div class="paper urls"><span class="ref">Elsewhere</span>{#each data.elsewhere as l}<p>{l.text}: <a href={l.url} target="_blank" rel="noopener">{l.url.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '')}</a></p>{/each}</div>
			{/if}
			{#if data.short}
				<div class="paper"><span class="ref">Short biography</span><p>{data.short}</p>
					<div class="btns"><button type="button" class="btn" onclick={() => copy(data.short!, 'Short biography')}>Copy</button></div></div>
			{/if}
			{#if data.long}
				<div class="paper"><span class="ref">Biography</span>{#each data.long.split(/\n\s*\n/) as para}<p>{para}</p>{/each}
					<div class="btns"><button type="button" class="btn" onclick={() => copy(data.long!, 'Biography')}>Copy</button></div></div>
			{/if}
			{#if copied}<p class="unavailable" role="status">{copied}</p>{/if}
			{#each data.quotes as q}<div class="paper"><span class="ref">{q.outlet} / {q.date}</span><p>{q.text}</p>{#if q.url}<p><a href={q.url} rel="noopener">Read it</a></p>{/if}</div>{/each}
		</div>
		<div style="display:grid;gap:calc(8 * var(--t))">
			{#if data.featured}<PlayKey item={data.featured} label={data.featured.title} />{/if}
			{#if data.latest}<ul class="ledger"><li><a class="line two" href={data.latest.href}><span class="name">{data.latest.title}</span><span class="aside">{data.latest.issued}</span></a></li></ul>{/if}
			{#if data.photos.length}
				<h2 class="label">Photographs<small>Cleared for press use with the credit shown</small></h2>
				<div class="thumbs">
					{#each data.photos as p}
						<figure class="picture"><img src={p.url} width={p.width} height={p.height} alt={p.alt} loading="lazy" />
							<figcaption>{p.caption}{#if p.credit} <small>Credit: {p.credit}</small>{/if}<br /><a href={p.url} download={p.file}>Download</a></figcaption></figure>
					{/each}
				</div>
			{/if}
			{#if data.shows.length}
				<h2 class="label">Announced shows</h2>
				<ul class="ledger">{#each data.shows as s}<li><a class="line two" href={s.href}><span class="name">{s.when}</span><span class="aside">{s.where}</span></a></li>{/each}</ul>
			{/if}
			{#if data.links.length}<div class="btns">{#each data.links as l}<a class="btn" href={l.url} rel="noopener">{l.label}</a>{/each}</div>{/if}
		</div>
	</div>
	{#if data.coverage.length}<section class="coverage">
			<h2 class="label">Coverage</h2>
			<YearTabs years={data.coverage.map((g) => g.year)} label="Coverage by year" bind:current={year} />
			{#each data.coverage as g (g.year)}<div class="year-group" hidden={!shown(g.year)}>
			{#if year === null || year === 'all'}<h3 class="label sub">{g.year}</h3>{/if}
			<ul class="ledger tight split" style="--rows:{Math.ceil(g.items.length / 2)}">{#each g.items as c, i}<li class={{ left: i < Math.ceil(g.items.length / 2) }}>{#if c.url}<a class="line two stack" href={c.url} target="_blank" rel="noopener"><span class="name">{c.title}</span><span class="aside">{c.outlet} / {c.date}</span></a>{:else}<div class="line two stack"><span class="name">{c.title}</span><span class="aside">{c.outlet} / {c.date}</span></div>{/if}</li>{/each}</ul></div>{/each}
	</section>{/if}
</div>
