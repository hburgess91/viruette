<script lang="ts">
	import { srcsetOf, ldJson } from '#lib/format.ts';
	import { bandLd } from '#lib/band.ts';
	import { page } from '$app/state';
	import { vtName } from '#lib/vt.ts';
	import Credits from '#lib/components/Credits.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import RecordTracks from '#lib/components/RecordTracks.svelte';
	import { player } from '#lib/player.svelte.ts';
	import { watch } from '#lib/watch.svelte.ts';
	import TvIcon from '#lib/components/TvIcon.svelte';
	let { data } = $props();
	const KIND: Record<string, string> = { album: 'Album', ep: 'EP', single: 'Single' };
	// Watch: start the record if it isn't already playing, and open its world full screen
	function watchIt() { if (!data.queue.some((q) => player.is(q.uid))) playAll(); try { localStorage.setItem('watched', '1'); } catch {} watch.show(); }
	// the record for search engines and AI tools: what it is, who made it, when, and its tracks
	const iso8601 = (len: string) => { const m = /^(\d+):(\d\d)$/.exec(len); return m ? `PT${+m[1]}M${+m[2]}S` : undefined; };
	const ld = $derived(ldJson({ '@context': 'https://schema.org', '@type': 'MusicAlbum', name: data.title, url: data.origin + page.url.pathname,
		albumReleaseType: `https://schema.org/${data.kind === 'single' ? 'SingleRelease' : data.kind === 'ep' ? 'EPRelease' : 'AlbumRelease'}`,
		byArtist: bandLd(data.origin), ...(data.iso ? { datePublished: data.iso } : {}), ...(data.art ? { image: data.origin + data.art.url } : {}),
		...(data.label ? { recordLabel: { '@type': 'Organization', name: data.label } } : {}),
		numTracks: data.tracks.length, track: data.tracks.map((t) => ({ '@type': 'MusicRecording', name: t.title, position: t.n, ...(iso8601(t.length) ? { duration: iso8601(t.length) } : {}) })),
		sameAs: data.links.map((l) => l.url) }));
	function playAll() { for (const q of data.queue) player.add(q); if (data.queue[0]) player.playNow(data.queue[0]); }
</script>
<svelte:head><title>{data.title}, {KIND[data.kind] ?? 'record'} / Viruette</title><meta name="description" content="{data.title}, {(KIND[data.kind] ?? 'record').toLowerCase()} by Viruette, an indie art rock band from Boston, MA. Released {data.issued}." />{@html ld}</svelte:head>
<div class="page music-page">
	<nav class="rstrip" aria-label="Records" style:--n={data.crate.length + 1}>
		<a class="btn rstrip-all" href="/music"><span aria-hidden="true">◂</span> All<span class="rstrip-word"> records</span></a>
		<ul>{#each data.crate as r (r.href)}<li><a class={['rstrip-sleeve', { here: r.here }]} href={r.href} aria-current={r.here ? 'page' : undefined} title={r.title}>{#if r.art}<img src={r.art} alt={r.title} width="56" height="56" />{:else}<span>{r.title}</span>{/if}</a></li>{/each}</ul>
	</nav>
	<section class="spotlight" aria-labelledby="rec-title">
		<div class="record">
			<span class={["disc", { spin: data.queue.some((q) => player.is(q.uid)) }]}></span>
			{#if data.art}<img src={data.art.thumb} srcset={srcsetOf(data.art)} sizes="(max-width: 759px) 45vw, 480px" fetchpriority="high" alt={data.art.alt} width="480" height="480" style:view-transition-name={vtName('cover', data.slug)} />{/if}
		</div>
		<div class="spot-text">
			<p class="spot-kind">{KIND[data.kind] ?? data.kind}{#if data.fixture} <i class="stamp">Fixture</i>{/if}</p>
			<h1 id="rec-title" class="rec-h" style:view-transition-name={vtName('rtitle', data.slug)}>{data.title}</h1>
			<p class="spot-meta">{data.issued}{#if data.by && data.by !== 'Viruette'} / {data.by}{/if}{#if data.label} / {data.label}{/if} / {data.tracks.length} {data.tracks.length === 1 ? 'track' : 'tracks'}</p>
			{#if data.queue.length}<div class="spot-keys"><p><button type="button" class="btn lamp" onclick={playAll}><Icon /> Play</button> <button type="button" class="btn lamp rec-watch" onclick={watchIt}><TvIcon /> Watch</button></p></div>{/if}
		</div>
		{#if data.links.length}<p class="spot-links">{#each data.links as l}<a class="btn" href={l.url} target="_blank" rel="noopener">{l.text}</a>{/each}</p>{/if}
		<RecordTracks title={data.title} kind={KIND[data.kind] ?? 'Album'} tracks={data.tracks.map((t) => ({ n: t.n, title: t.title, length: t.length, play: t.play, words: t.song?.words && t.song.href ? `${t.song.href}#words` : null }))} demos={data.demos} />
	</section>
	{#if data.notes || data.credits.length || data.press.length || data.art?.credit}
		<div class="rec-more">
			{#if data.notes}<div class="paper"><p>{data.notes}</p></div>{/if}
			<Credits groups={data.credits} />
			{#if data.art?.credit}<p class="rec-artcredit"><small>Cover: {data.art.credit}</small></p>{/if}
			{#each data.press as p}<div class="paper"><span class="ref">Press / {p.outlet}</span><p>{p.summary}</p>{#if p.url}<p><a href={p.url} rel="noopener">{p.title}</a></p>{/if}</div>{/each}
		</div>
	{/if}
</div>
