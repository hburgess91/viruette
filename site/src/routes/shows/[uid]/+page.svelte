<script lang="ts">
	import { vtName } from '#lib/vt.ts';
	import { page } from '$app/state';
	import { ldJson } from '#lib/format.ts';
	let { data } = $props();
	// the gig for search engines: an exact date and a venue are needed for a listing, so a show without either has none
	const ld = $derived(data.iso && /^\d{4}-\d{2}-\d{2}$/.test(data.iso) && data.venue ? ldJson({ '@context': 'https://schema.org', '@type': 'MusicEvent',
		name: `Viruette at ${data.venue.name}`, startDate: data.iso, url: data.origin + page.url.pathname,
		eventStatus: 'https://schema.org/EventScheduled', eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
		location: { '@type': 'Place', name: data.venue.name, address: data.venue.place || data.venue.name },
		performer: { '@type': 'MusicGroup', name: 'Viruette', url: data.origin + '/' },
		...(data.tickets ? { offers: { '@type': 'Offer', url: data.tickets } } : {}) }) : '');
</script>
<svelte:head><title>{data.title} / Viruette</title><meta name="description" content="Viruette, the Boston indie art rock band, at {data.title}." />{@html ld}</svelte:head>
<div class="page">
	<p class="crumb"><a href="/">Home</a> / <a href="/shows">Shows</a></p>
	<h1 class="title" style:view-transition-name={vtName('show', page.params.uid ?? '')}>{data.venue?.name ?? data.title}</h1>
	<p class="facts"><span>{#if data.iso}<time datetime={data.iso}>{data.date}</time>{:else}{data.date}{/if}</span>{#if data.venue?.room}<span>{data.venue.room}</span>{/if}{#if data.venue?.place}<span>{data.venue.place}</span>{/if}<span>{data.status}</span>{#if data.fixture}<span class="fx">Development fixture</span>{/if}</p>
	<div class="grid2">
		<div style="display:grid;gap:calc(8 * var(--t))">
			{#if data.facts.length}<p class="facts">{#each data.facts as f}<span>{f}</span>{/each}</p>{/if}
			{#if data.tickets}<div class="btns"><a class="btn lamp" href={data.tickets} rel="noopener">Tickets</a></div>{/if}
			{#if data.bill.length}
				<h2 class="label">Bill</h2>
				<ul class="ledger">{#each data.bill as b}<li><div class="line two"><span class="name">{b.act}</span><span class="aside">{b.note}</span></div></li>{/each}</ul>
			{/if}
			{#if data.notes}<div class="paper"><p>{data.notes}</p></div>{/if}
		</div>
		<div style="display:grid;gap:calc(8 * var(--t));align-content:start">
			{#if data.set.length}
				<h2 class="label">Set{#if data.setQuality}<small>{data.setQuality}</small>{/if}</h2>
				<ol class="ledger tight">
					{#each data.set as i}
						<li><div class="line"><span class="n">{i.n}</span>{#if i.href}<a class="name" href={i.href} style="color:inherit;text-decoration:none">{i.title}</a>{:else}<span class="name">{i.title}</span>{/if}<span class="aside">{i.aside}</span></div></li>
					{/each}
				</ol>
			{/if}
			{#each data.shots as sh}
				<section class="show-shots" aria-label="Photographs">
					<h2 class="label">Photographs{#if sh.by}<small>{sh.by}</small>{/if}</h2>
					<ul class="show-strip">{#each sh.frames as f}<li><a href="/photos/{sh.slug}#{f.n}"><img src={f.thumb} alt={f.alt} loading="lazy" /></a></li>{/each}</ul>
					<a class="link" href="/photos/{sh.slug}">All {sh.count} frames</a>
				</section>
			{/each}
			{#if data.poster}<figure class="picture"><img src={data.poster.url} width={data.poster.width} height={data.poster.height} alt={data.poster.alt} />{#if data.poster.credit}<figcaption><small>{data.poster.credit}</small></figcaption>{/if}</figure>{/if}
			{#each data.objects as o}
				<a class="card" href={o.href}>
					<span class="card-ref">Object / {o.type}</span>
					{#if o.pic}<img src={o.pic.url} width={o.pic.width} height={o.pic.height} alt={o.pic.alt} loading="lazy" style="width:100%;height:auto;display:block" />{/if}
					<strong>{o.title}</strong>
				</a>
			{/each}
		</div>
	</div>
</div>
