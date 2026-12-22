<script lang="ts">
	import MailingList from '#lib/components/MailingList.svelte';
	import YearTabs from '#lib/components/YearTabs.svelte';
	import { vtName } from '#lib/vt.ts';
	import { live } from '#lib/live.svelte.ts';
	import { when } from '#lib/format.ts';
	let { data } = $props();
	const years = $derived([...new Set(data.past.map((s) => s.year))]);
	const groups = $derived(years.map((y) => ({ year: y, rows: data.past.filter((s) => s.year === y) })));
	let year: string | null = $state(null);
	const shown = (y: string) => year === null || year === 'all' || year === y;
</script>
<svelte:head><title>Shows / Viruette</title><meta name="description" content="Live dates for Viruette, an indie art rock band from Boston, MA: announced shows and every past gig." /></svelte:head>
<div class="page">
	<h1 class="title">Shows</h1>
	<h2 class="label">Announced</h2>
	{#if data.coming.length || live.shows.length}
		<ul class="ledger">
			{#each data.coming as s}
				<li><div class="line">
					<a class="name" href={s.href} style="color:inherit;text-decoration:none">{s.when}<br /><small>{s.venue}{s.place ? `, ${s.place}` : ''}</small></a>
					<span class="aside">{s.status}</span>
					{#if s.tickets}<a class="btn lamp" href={s.tickets} rel="noopener">Tickets</a>{/if}
				</div></li>
			{/each}
			{#each live.shows as s (s.date + s.venue)}
				<li><div class="line">
					<a class="name" href={s.url} target="_blank" rel="noopener" style="color:inherit;text-decoration:none">{when({ value: s.date, precision: 'exact' })}<br /><small>{s.venue}{s.place ? `, ${s.place}` : ''}</small></a>
					<span class="aside">Listed on Songkick</span>
					<a class="btn lamp" href={s.url} target="_blank" rel="noopener">Details</a>
				</div></li>
			{/each}
		</ul>
	{:else}<div class="none-yet"><p class="unavailable">None announced.</p><MailingList compact /></div>{/if}
	{#if data.past.length}
		<h2 class="label">Past <a class="btn" href="/shows/played" style="margin-left:1em;font-size:.8em">Most played</a></h2>
		<YearTabs {years} label="Past shows by year" bind:current={year} />
		<div class="year-list">
		{#each groups as { year: y, rows } (y)}
			<section class="year-group" hidden={!shown(y)} aria-label={y}>
				{#if year === null || year === 'all'}<h3 class="label sub">{y}</h3>{/if}
				<ul class="ledger tight split" style="--rows:{Math.ceil(rows.length / 2)}">
					{#each rows as s, i}<li class={{ left: i < Math.ceil(rows.length / 2) }}><a class="line show" href={s.href}><span class="when">{s.when}</span><span class="name" style:view-transition-name={vtName('show', s.href.split('/').pop()!)}>{s.venue}{s.place ? `, ${s.place}` : ''}</span>{#if s.status}<span class="aside">{s.status}</span>{/if}</a></li>{/each}
				</ul>
			</section>
		{/each}
		</div>
	{/if}
</div>
