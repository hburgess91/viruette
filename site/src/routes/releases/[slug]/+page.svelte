<script lang="ts">
	import { vtName } from '#lib/vt.ts';
	import Credits from '#lib/components/Credits.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import RecordTracks from '#lib/components/RecordTracks.svelte';
	import { player } from '#lib/player.svelte.ts';
	let { data } = $props();
	function playAll() { for (const q of data.queue) player.add(q); if (data.queue[0]) player.playNow(data.queue[0]); }
</script>
<svelte:head><title>{data.title} / Viruette</title><meta name="description" content="{data.title}, {data.kind}, {data.issued}." /></svelte:head>
<div class="page">
	<p class="crumb"><a href="/">Home</a> / <a href="/music">Music</a></p>
	<h1 class="title" style:view-transition-name={vtName('rtitle', data.slug)}>{data.title}</h1>
	<p class="facts"><span>{data.kind}</span><span>{data.issued}</span>{#if data.by}<span>{data.by}</span>{/if}{#if data.label}<span>{data.label}</span>{/if}{#if data.fixture}<span class="fx">Development fixture</span>{/if}</p>
	<div class="grid2">
		<div style="display:grid;gap:calc(8 * var(--t))">
			{#if data.queue.length}<div class="btns"><button type="button" class="btn lamp" onclick={playAll}><Icon /> Play all</button></div>{/if}
			<RecordTracks title={data.title} tracks={data.tracks.map((t) => ({ n: t.n, title: t.title, length: t.length, play: t.play, words: t.song?.words && t.song.href ? `${t.song.href}#words` : null }))} demos={data.demos} />
			{#if data.links.length}<div class="btns">{#each data.links as l}<a class="btn" href={l.url} rel="noopener">{l.text}</a>{/each}</div>{/if}
		</div>
		<div style="display:grid;gap:calc(8 * var(--t))">
			{#if data.art}<figure class="picture sleeve"><img src={data.art.url} width={data.art.width} height={data.art.height} alt={data.art.alt} style:view-transition-name={vtName('cover', data.slug)} />{#if data.art.credit}<figcaption><small>{data.art.credit}</small></figcaption>{/if}</figure>{/if}
			{#if data.notes}<div class="paper"><p>{data.notes}</p></div>{/if}
			<Credits groups={data.credits} />
			{#each data.press as p}<div class="paper"><span class="ref">Press / {p.outlet}</span><p>{p.summary}</p>{#if p.url}<p><a href={p.url} rel="noopener">{p.title}</a></p>{/if}</div>{/each}
		</div>
	</div>
</div>
