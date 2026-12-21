<script lang="ts">
	import YearTabs from '#lib/components/YearTabs.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { player } from '#lib/player.svelte.ts';
	let { data } = $props();
	let year: string | null = $state(null);
	const shown = (y: string) => year === null || year === 'all' || year === y;
	const KIND = { demo: 'Demo', record: 'Record', show: 'Show', press: 'Press', video: 'Video', photos: 'Photos' } as const;
	// a demo line plays that demo and lines up the rest of the year's demos after it
	function play(lines: typeof data.years[number]['lines'], key: string) {
		const run = lines.filter((l) => l.play).map((l) => l.play!), i = run.findIndex((p) => p.uid === lines.find((l) => l.key === key)!.play!.uid);
		if (player.is(run[i].uid)) player.toggle(); else player.playFrom(run, i);
	}
	const month = (d: string) => d.slice(0, 7);
</script>
<svelte:head><title>Timeline / Viruette</title><meta name="description" content="Viruette by date: demos, records, shows, press and videos." /></svelte:head>
<div class="page timeline">
	<p class="crumb"><a href="/">Home</a> / Timeline</p>
	<h1 class="title">Timeline</h1>
	<YearTabs years={data.years.map((y) => y.year)} label="Years" bind:current={year} />
	<div class="year-list">
		{#each data.years as { year: y, lines } (y)}
			<section class="year-group" hidden={!shown(y)} aria-label={y}>
				{#if year === null || year === 'all'}<h2 class="label sub">{y}</h2>{/if}
				<ol class="tl">
					{#each lines as l, i (l.key)}
						<li class={['tl-row', `k-${l.kind}`, { first: i === 0 || month(lines[i - 1].date) !== month(l.date), playing: l.play && player.is(l.play.uid) }]}>
							<span class="tl-when">{l.when}</span>
							<span class="tl-kind">{KIND[l.kind]}</span>
							{#if l.play}
								<button type="button" class="tl-title tl-play" aria-label="{player.is(l.play.uid) && player.playing ? 'Pause' : 'Play'} {l.title}, {l.sub}" onclick={() => play(lines, l.key)}><Icon playing={player.is(l.play.uid) && player.playing} /><b>{l.title}</b></button>
							{:else if l.href}
								<a class="tl-title" href={l.href} {...l.out ? { target: '_blank', rel: 'noopener' } : {}}><b>{l.title}</b></a>
							{:else}<span class="tl-title"><b>{l.title}</b></span>{/if}
							{#if l.sub}<span class="tl-sub">{l.sub}</span>{/if}
						</li>
					{/each}
				</ol>
			</section>
		{/each}
	</div>
</div>
