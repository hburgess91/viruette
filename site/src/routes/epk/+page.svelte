<script lang="ts">
	import YearTabs from '#lib/components/YearTabs.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { player } from '#lib/player.svelte.ts';
	let { data } = $props();
	let year: string | null = $state(null);
	const outlets = $derived([...new Set(data.awards.map((a) => a.outlet))]);
	const shown = (y: string) => year === null || year === 'all' || year === y;
	// the kit's songs play as one short run, from the one pressed
	function play(i: number) { const items = data.kit.tracks.map((t) => t.item); for (const q of items) player.add(q); player.playNow(items[i]); }
</script>
<svelte:head><title>Press / Viruette</title><meta name="description" content="Writing about Viruette: reviews, interviews and features, newest first." /></svelte:head>
<div class="page">
	<h1 class="title">Press</h1>
	<section class="kit" aria-labelledby="h-kit">
		<h2 id="h-kit" class="label">Press kit</h2>
		<div class="kit-grid">
			<div class="kit-col">
				{#if data.contact}<p class="kit-contact"><span>Booking and press</span><a href="mailto:{data.contact}">{data.contact}</a></p>{/if}
				{#if data.kit.tracks.length}<ul class="kit-tracks" aria-label="Listen">{#each data.kit.tracks as t, i}<li><button type="button" class={['kit-play', { on: player.is(t.item.uid) }]} onclick={() => play(i)}><Icon /><span class="kit-name">{t.item.title}</span><small>{t.record}</small></button></li>{/each}</ul>{/if}
			</div>
			{#if data.kit.film}<a class="kit-film" href={data.kit.film.url} target="_blank" rel="noopener">
				{#if data.kit.film.poster}<img src={data.kit.film.poster.src} srcset={data.kit.film.poster.srcset} sizes="(max-width: 759px) 92vw, 360px" alt="" width="480" height="270" loading="lazy" />{/if}
				<span class="kit-film-cap"><span aria-hidden="true">▶</span> {data.kit.film.title}<small>Live video</small></span></a>{/if}
			<div class="kit-col kit-files">
				<p class="kit-file-row"><a class="btn" href={data.kit.logo} download="viruette-logo.png">Logo</a>{#each data.kit.covers as c}<a class="kit-cover" href={c.url} download title="{c.title} cover"><img src={c.thumb} alt="{c.title} cover" width="56" height="56" loading="lazy" /></a>{/each}</p>
				{#if data.kit.photos.length}<p class="kit-file-row">{#each data.kit.photos as ph}<a class="kit-cover" href={ph.url} download={ph.file} title={ph.credit ? `Photo: ${ph.credit}` : 'Photo'}><img src={ph.thumb} alt={ph.alt} width="56" height="56" loading="lazy" /></a>{/each}</p>
				{:else if data.contact}<p class="kit-note">High-resolution photos: <a href="mailto:{data.contact}?subject=Press%20photos">ask</a>, or see <a href="/photos">Photos</a>.</p>{/if}
				<p class="kit-note"><a href="/shows">Shows</a> / <a href="/shows/played">Most played</a> / <a href="/videos">Videos</a></p>
			</div>
		</div>
	</section>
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
