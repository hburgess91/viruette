<script lang="ts">
	import { tick } from 'svelte';
	import { player } from '#lib/player.svelte.ts';
	import { within } from '#lib/vt.ts';
	import { analytics } from '#lib/analytics.ts';
	import Icon from '#lib/components/Icon.svelte';
	let { data } = $props();
	type Film = (typeof data.videos)[number];
	const all = $derived([...data.videos, ...data.live]);
	// open: the film on the big screen; morph: the tile it grew out of, which shares the screen's transition name
	let open = $state<string | null>(null), morph = $state<string | null>(null), closer: HTMLButtonElement | undefined = $state();
	const film = $derived(all.find((f) => f.uid === open) ?? null);
	async function show(f: Film) {
		morph = f.uid; await tick();
		player.pauseForVideo();
		analytics.event('video_play', { video_title: f.title.slice(0, 100), video_id: f.yt });
		within(() => { open = f.uid; });
		await tick(); closer?.focus();
	}
	async function hide() {
		if (!open) return;
		const was = open;
		within(() => { open = null; });
		await tick(); document.querySelector<HTMLElement>(`[data-film="${was}"]`)?.focus();
	}
	$effect(() => {
		document.documentElement.classList.toggle('theatre-open', !!open);
		return () => document.documentElement.classList.remove('theatre-open');
	});
</script>
<svelte:window onkeydown={(e) => e.key === 'Escape' && hide()} />
<svelte:head><title>Videos / Viruette</title><meta name="description" content="Music videos and live films by Viruette." /></svelte:head>

<div class="page videos-page">
	<h1 class="title">Videos</h1>
	{#if all.length}
		<div class="reels">
			{#each [{ title: 'Music videos', list: data.videos }, { title: 'Live and sessions', list: data.live }] as group}
				{#if group.list.length}
					<section class="reel" aria-label={group.title}>
						<h2 class="sub-title">{group.title}</h2>
						<ul>
							{#each group.list as f (f.uid)}
								<li>
									<button type="button" class="reel-item" data-film={f.uid} onclick={() => show(f)} aria-label="Play {f.title}">
										<span class={["reel-still", { tall: f.short }]} style:view-transition-name={morph === f.uid && open !== f.uid ? 'vt-film' : null}>{#if f.still}<img src={f.still.url} alt="" loading="lazy" />{/if}<i class="reel-glyph"><Icon /></i></span>
										<span class="reel-text"><b>{f.title}</b><small>{f.when}{f.short ? ' / short' : ''}</small></span>
									</button>
								</li>
							{/each}
						</ul>
					</section>
				{/if}
			{/each}
		</div>
	{:else}
		<p>No videos yet.</p>
	{/if}
</div>
{#if film}
	<div class="theatre" role="dialog" aria-modal="true" aria-label={film.title}>
		<button type="button" class="theatre-back" aria-label="Close" tabindex="-1" onclick={hide}></button>
		<section class={["tv fit fit-deck theatre-tv", { tall: film.short }]}>
			<button type="button" class="btn theatre-close" onclick={hide} bind:this={closer}>✕ Close</button>
			<div class="tv-glass" style:view-transition-name="vt-film">
				{#key film.uid}<iframe src="https://www.youtube-nocookie.com/embed/{film.yt}?autoplay=1&rel=0&playsinline=1&modestbranding=1" title={film.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>{/key}
			</div>
			<p class="tv-caption"><b>{film.title}</b><span>{film.when}{#if film.director}{' / '}Directed by {film.director}{/if}{#if film.song?.href}{' / '}<a href={film.song.href}>the song</a>{/if}{' / '}<a href={film.url} target="_blank" rel="noopener">YouTube</a></span></p>
		</section>
	</div>
{/if}
