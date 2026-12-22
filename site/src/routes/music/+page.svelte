<script lang="ts">
	import { srcsetOf } from '#lib/format.ts';
	// Every record at once, newest first: the visitor picks where to start. A cover opens the record; its key plays it.
	import Icon from '#lib/components/Icon.svelte';
	import { player } from '#lib/player.svelte.ts';
	import { vtName } from '#lib/vt.ts';
	import { live } from '#lib/live.svelte.ts';
	const sl = (h: string) => h.split('/').pop()!;
	const KIND: Record<string, string> = { album: 'Album', ep: 'EP', single: 'Single' };
	let { data } = $props();
	const on = (run: { uid: string }[]) => run.some((t) => player.is(t.uid));
</script>
<svelte:head><title>Listen / Viruette</title><meta name="description" content="Releases by Viruette, newest first." /></svelte:head>
<div class="page music-page">
	<h1 class="vh">Listen</h1>
	{#if data.streams.length}<p class="listen-on">{#each data.streams as l}<a href={l.url} target="_blank" rel="noopener"><img src="/art/social/{l.service}.png" alt="" width="15" height="16" />{l.text}</a>{/each}</p>{/if}
	<ul class="shelf-covers">
		{#each live.releases as r (r.url)}
			<li><div class="cover-box"><a class="record" href={r.url} target="_blank" rel="noopener" aria-label="{r.title}, {KIND[r.kind] ?? r.kind}, on Apple Music">
					<span class="disc"></span>{#if r.art}<img src={r.art} alt="" width="480" height="480" />{/if}<span class="new-tag">New</span></a></div>
				<a class="cover-title" href={r.url} target="_blank" rel="noopener">{r.title}</a>
				<span class="cover-sub">{KIND[r.kind] ?? r.kind} / {r.date?.slice(0, 4)} / Apple Music</span></li>
		{/each}
		{#each data.list as r, i (r.href)}
			<li class={{ playing: on(r.run) }}>
				<div class="cover-box"><a class="record" href={r.href} aria-label="{r.title}, {KIND[r.kind] ?? r.kind}, {r.year}">
					<span class="disc"></span>
					{#if r.art}<img src={r.art.thumb} srcset={srcsetOf(r.art)} sizes="(max-width: 759px) 46vw, 300px" fetchpriority={i < 2 ? 'high' : undefined} alt="" width="480" height="480" loading={i < 4 ? 'eager' : 'lazy'} style:view-transition-name={vtName('cover', sl(r.href))} />{/if}
					{#if i === 0 && !live.releases.length}<span class="new-tag">New</span>{/if}
				</a>
				{#if r.run.length}<button type="button" class="cover-play" aria-label="{on(r.run) && player.playing ? 'Pause' : 'Play'} {r.title}" onclick={() => (on(r.run) ? player.toggle() : player.playFrom(r.run, 0))}><Icon playing={on(r.run) && player.playing} /></button>{/if}</div>
				<a class="cover-title" href={r.href} style:view-transition-name={vtName('rtitle', sl(r.href))}>{r.title}</a>
				<span class="cover-sub">{KIND[r.kind] ?? r.kind} / {r.year}{#if r.fixture} <i class="stamp">Fixture</i>{/if}</span>
			</li>
		{/each}
	</ul>
</div>
