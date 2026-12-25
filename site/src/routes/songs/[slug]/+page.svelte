<script lang="ts">
	import Credits from '#lib/components/Credits.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import AdHub from '#lib/components/AdHub.svelte';
	import { afterNavigate } from '$app/navigation';
	import { player } from '#lib/player.svelte.ts';
	import { ad, isAdSearch } from '#lib/ad.svelte.ts';
	import { pixel } from '#lib/pixel.ts';
	import { analytics } from '#lib/analytics.ts';
	let { data } = $props();
	// Arriving here, from outside or from another page of the site (this component is reused from song to song):
	// decide the advert view from the address, and count the visit once (lib/pixel.ts; nothing is sent unless it is
	// switched on and the visitor has agreed). A change of the address on the same song is not a new visit.
	afterNavigate((nav) => {
		ad.on = !!data.hub && isAdSearch(location.search);
		document.documentElement.classList.toggle('ad-view', ad.on);
		if (nav.type === 'enter' || nav.from?.url.pathname !== nav.to?.url.pathname) pixel.seen({ slug: data.slug, trackId: data.hub?.trackId ?? null, spotify: data.hub?.spotify ?? null });
		// the song's words are on the page (they are not in the landing view)
		if (data.hasWords && !ad.on && (nav.type === 'enter' || nav.from?.url.pathname !== nav.to?.url.pathname)) { analytics.page(); analytics.event('lyrics_view'); }
	});
	$effect(() => () => { ad.on = false; document.documentElement.classList.remove('ad-view'); pixel.left(); });
</script>
<svelte:head><title>{data.title} / Songs / Viruette</title><meta name="description" content="{data.title}, a song by Viruette." /><link rel="canonical" href="{data.origin}/songs/{data.slug}" /></svelte:head>
<div class={['page', { 'has-hub': data.hub }]}>
	<p class="crumb"><a href="/">Home</a> / {#if data.hasWords}<a href="/lyrics">Lyrics</a>{:else}<a href="/songs">Songs</a>{/if}</p>
	<div class="ad-head">{#if data.hub}<div class="hub-art" aria-hidden="true"></div>{/if}<h1 class="title">{data.title}</h1>{#if data.hub?.by}<p class="hub-by">Song by <span>{data.hub.by}</span></p>{/if}{#if data.hub}<AdHub links={data.hub.links} />{/if}</div>
	{#if data.streams.length}<p class="stream-btns">{#each data.streams as l}<a class="btn" href={l.url} target="_blank" rel="noopener" data-spotify-track={l.url === data.hub?.spotify ? '' : undefined}><img src="/art/social/{l.service}.png" alt="" width="15" height="16" />{l.text}</a>{/each}</p>{/if}
	<p class="facts">{#each data.facts as f}<span>{f}</span>{/each}{#if data.fixture}<span class="fx">Development fixture</span>{/if}</p>
	<div class={["grid2", { solo: !data.words.length && !data.summary && !data.story }]}>
		{#if data.words.length || data.summary || data.story}<div style="display:grid;gap:calc(8 * var(--t))" id="words">
			{#each data.words as v}
				<div class="paper sheet" lang={v.lang}><span class="ref">Words{v.dated ? ` / ${v.dated}` : ''}</span><p class="lyrics">{v.body}</p></div>
			{/each}
			{#if data.summary}<div class="paper"><p>{data.summary}</p></div>{/if}
			{#if data.story}<div class="paper"><p>{data.story}</p></div>{/if}
		</div>{/if}
		<div style="display:grid;gap:calc(8 * var(--t))">
			{#if data.takes.length}
				<h2 class="label ad-off">Recordings</h2>
				<ul class="ledger ad-off">
					{#each data.takes as t}
						<li><div class="line">
							{#if t.play}<button type="button" class="btn lamp" aria-label="Play {t.title}" onclick={() => (player.is(t.play!.uid) ? player.toggle() : player.playNow(t.play!))}><Icon playing={player.is(t.play.uid) && player.playing} /></button>{:else}<span class="n" aria-hidden="true">-</span>{/if}
							<a class="name" href={t.href} style="color:inherit;text-decoration:none">{t.title}</a>
							<span class="aside">{t.stage}<br />{t.when}</span>
						</div></li>
					{/each}
				</ul>
			{/if}
			<Credits groups={data.credits} />
			{#if data.shows.length}
				<h2 class="label">Played at<small>Earliest documented: {data.earliest}</small></h2>
				<ul class="ledger">{#each data.shows as s}<li><a class="line two" href={s.href}><span class="name">{s.title}</span></a></li>{/each}</ul>
			{/if}
			{#each data.links as l}<div class="paper"><span class="ref">{l.phrase}</span><p>{#if l.href}<a href={l.href}>{l.title}</a>{:else}{l.title}{/if}. {l.reason}</p></div>{/each}
		</div>
	</div>
</div>
