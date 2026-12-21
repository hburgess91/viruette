<script lang="ts">
	import { vtName, within } from '#lib/vt.ts';
	import { onMount, tick } from 'svelte';
	let { data } = $props();
	let open = $state<number | null>(null), last = $state<number | null>(null), stage: HTMLElement | undefined = $state(), back: HTMLElement | null = null;
	const n = $derived(data.frames.length), f = $derived(open == null ? null : data.frames[open]);
	const at = (i: number) => ((i % n) + n) % n;
	async function show(i: number | null, from?: HTMLElement) {
		if (i != null && open == null) { back = from ?? (document.activeElement as HTMLElement); last = at(i); await tick(); }
		within(() => { if (i == null) last = open; open = i == null ? null : at(i); });
		history.replaceState(history.state, '', i == null ? location.pathname : `#${at(i) + 1}`);
		await tick();
		if (i == null) back?.focus(); else stage?.focus();
	}
	function key(e: KeyboardEvent) {
		if (open == null) return;
		if (e.key === 'ArrowRight') { e.preventDefault(); show(open + 1); }
		else if (e.key === 'ArrowLeft') { e.preventDefault(); show(open - 1); }
		else if (e.key === 'Escape') { e.preventDefault(); show(null); }
	}
	// a swipe across the photo turns the frame
	let x0: number | null = null;
	const down = (e: PointerEvent) => { x0 = e.clientX; };
	const up = (e: PointerEvent) => { if (x0 == null || open == null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 40) show(open + (dx < 0 ? 1 : -1)); };
	onMount(() => { const m = /^#(\d+)$/.exec(location.hash); if (m && +m[1] >= 1 && +m[1] <= n) open = +m[1] - 1; });
	// the next and previous frames load while this one is looked at
	const ahead = $derived(open == null ? [] : [data.frames[at(open + 1)], data.frames[at(open - 1)]]);
</script>
<svelte:head>
	<title>{data.title} / Photos / Viruette</title><meta name="description" content="{data.title}: {n} photographs of Viruette{data.by ? ` by ${data.by}` : ''}." />
	{#each ahead as a}<link rel="preload" as="image" href={a.url} />{/each}
</svelte:head>
<svelte:window onkeydown={key} />

<div class="page shoot-page">
	<nav class="crumb" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/photos">Photos</a> / {data.title}</nav>
	<header class="shoot-head">
		<h1 class="title" style:view-transition-name={vtName('shoottitle', data.slug)}>{data.title}</h1>
		<p class="shoot-meta">{data.when}{#if data.by}{' / '}Photographs by {data.by}{/if}{' / '}{n} frames{#if data.show}{' / '}<a class="link" href={data.show.href}>{data.show.text}</a>{/if}</p>
	</header>
	<ol class="contact" aria-label="Contact sheet">
		{#each data.frames as p, i (p.uid)}
			<li>
				<button type="button" class="frame" onclick={(e) => show(i, e.currentTarget)} aria-label="Frame {i + 1}: {p.alt}">
					<img src={p.thumb} alt="" loading="lazy" width={p.width} height={p.height} style:view-transition-name={open == null && last === i ? 'vt-photo' : undefined} />
					<span class="frame-n" aria-hidden="true">{i + 1}</span>
				</button>
			</li>
		{/each}
	</ol>
	<nav class="shoot-near" aria-label="Other shoots">
		{#if data.newer}<a class="link" href="/photos/{data.newer.slug}">&larr; {data.newer.title}</a>{:else}<span></span>{/if}
		{#if data.older}<a class="link" href="/photos/{data.older.slug}">{data.older.title} &rarr;</a>{/if}
	</nav>
</div>

{#if f && open != null}
	<div class="lightbox" role="dialog" aria-modal="true" aria-label="{data.title}, frame {open + 1} of {n}">
		<button type="button" class="lb-shade" tabindex="-1" aria-hidden="true" onclick={() => show(null)}></button>
		<figure class="lb-stage" tabindex="-1" bind:this={stage} onpointerdown={down} onpointerup={up}>
			<img src={f.url} alt={f.alt} width={f.width} height={f.height} style:view-transition-name="vt-photo" draggable="false" />
			<figcaption><span><b>{open + 1}</b> / {n}</span><span>{f.alt}</span>{#if f.credit}<small>{f.credit}</small>{/if}</figcaption>
		</figure>
		<button type="button" class="lb-btn lb-prev fit fit-key" onclick={() => show(open! - 1)} aria-label="Previous frame">&larr;</button>
		<button type="button" class="lb-btn lb-next fit fit-key" onclick={() => show(open! + 1)} aria-label="Next frame">&rarr;</button>
		<button type="button" class="lb-btn lb-close fit fit-key" onclick={() => show(null)} aria-label="Close">&times;</button>
	</div>
{/if}
