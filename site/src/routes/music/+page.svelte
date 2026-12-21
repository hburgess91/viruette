<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { player } from '#lib/player.svelte.ts';
	import { vtName } from '#lib/vt.ts';
	import { clock } from '#lib/format.ts';
	const sl = (h: string) => h.split('/').pop()!;
	let { data } = $props();
	const lead = $derived(data.lead);
	const isOn = (t: { uid: string; alt?: { uid: string } | null }) => player.is(t.uid) || (!!t.alt && player.is(t.alt.uid));
</script>
<svelte:head><title>Music / Viruette</title><meta name="description" content="Releases by Viruette." /></svelte:head>
<div class="page music-page">
	<p class="crumb"><a href="/">Home</a> / Records</p>
	<h1 class="vh">Music</h1>
	{#if lead}
		<section class="spotlight" aria-labelledby="lead-title">
			<a class="record" href={lead.href} aria-label="{lead.title}, tracklist">
				<span class="disc"></span>
				{#if lead.art}<img src={lead.art.url} alt="" width="480" height="480" style:view-transition-name={vtName('cover', sl(lead.href))} />{/if}
			</a>
			<div class="spot-text">
				<p class="spot-kind">Latest {lead.kind}{#if lead.fixture} <i class="stamp">Fixture</i>{/if}</p>
				<h2 id="lead-title"><a href={lead.href} style:view-transition-name={vtName('rtitle', sl(lead.href))}>{lead.title}</a></h2>
				<p class="spot-meta">{lead.issued} / {lead.tracks} {lead.tracks === 1 ? 'track' : 'tracks'}</p>
				<div class="spot-keys">
					<p>{#if lead.run.length}<button type="button" class="btn lamp" onclick={() => player.playFrom(lead.run, 0)}><Icon /> Play</button>{/if}
					{#if lead.demos}<button type="button" class="btn" onclick={() => player.playFrom(lead.demos!.run, 0)}><Icon /> Demos</button>{/if}</p>
				</div>
			</div>
			{#if lead.run.length}
				<ol class="tracks" aria-label="{lead.title}, tracks">
					{#each lead.run as t, i (t.uid)}
						<li><button type="button" class={['trk', { on: isOn(t) }]} aria-label="{isOn(t) && player.playing ? 'Pause' : 'Play'} {t.title}" onclick={() => (isOn(t) ? player.toggle() : player.playFrom(lead.run, i))}>
							<span class="trk-n">{#if isOn(t)}<Icon playing={player.playing} />{:else}{i + 1}{/if}</span>
							<span class="trk-t">{t.title}</span>
							<span class="trk-d">{clock(t.durationS)}</span>
						</button></li>
					{/each}
				</ol>
			{/if}
			<p class="spot-links">{#each lead.listen as l}<a class="btn" href={l.url} target="_blank" rel="noopener">{l.text}</a>{/each}<a class="btn" href={lead.href}>Credits</a></p>
		</section>
	{/if}
	{#if data.rest.length}
		<h2 class="label">Earlier records</h2>
		<ul class="crate">
			{#each data.rest as r (r.href)}
				<li>
					<a class="record small" href={r.href} aria-label="{r.title}, {r.kind}, {r.year}">
						<span class="disc"></span>
						{#if r.art}<img src={r.art.thumb} alt="" width="480" height="480" loading="lazy" style:view-transition-name={vtName('cover', sl(r.href))} />{/if}
					</a>
					<a class="crate-title" href={r.href} style:view-transition-name={vtName('rtitle', sl(r.href))}>{r.title}</a>
					<span class="crate-sub">{r.kind} / {r.year}{#if r.fixture} <i class="stamp">Fixture</i>{/if}</span>
				</li>
			{/each}
		</ul>
	{/if}
</div>
