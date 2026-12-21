<script lang="ts">
	import { player } from '#lib/player.svelte.ts';
	import { within } from '#lib/vt.ts';
	import Icon from '#lib/components/Icon.svelte';
	let { data } = $props();
	type Film = (typeof data.videos)[number];
	const all = $derived([...data.videos, ...data.live]);
	let chosen = $state<string | null>(null), playing = $state(false), screen: HTMLElement | undefined = $state();
	const film = $derived(all.find((f) => f.uid === chosen) ?? all.find((f) => !f.short) ?? all[0]);
	function choose(f: Film, play = true) {
		within(() => { chosen = f.uid; playing = play; });
		if (play) player.pauseForVideo();
		if (screen && screen.getBoundingClientRect().top < 0) screen.scrollIntoView({ behavior: 'smooth', block: 'start' });
	}
</script>
<svelte:head><title>Videos / Viruette</title><meta name="description" content="Music videos and live films by Viruette." /></svelte:head>

<div class="page videos-page">
	<nav class="crumb" aria-label="Breadcrumb"><a href="/">Home</a> / Videos</nav>
	<h1 class="title">Videos</h1>
	{#if film}
		<div class="tv-wrap">
			<section class={["tv fit fit-deck", { tall: film.short }]} aria-label="Now showing" bind:this={screen}>
				<div class="tv-glass">
					{#if playing}
						{#key film.uid}<iframe src="https://www.youtube-nocookie.com/embed/{film.yt}?autoplay=1&rel=0&playsinline=1&modestbranding=1" title={film.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>{/key}
					{:else}
						<button type="button" class="tv-poster" onclick={() => choose(film)} aria-label="Play {film.title}">
							{#if film.still}<img src={film.still.url} alt={film.still.alt} />{/if}
							<span class="tv-play fit fit-key"><Icon /></span>
						</button>
					{/if}
				</div>
				<p class="tv-caption"><b>{film.title}</b><span>{film.when}{#if film.director}{' / '}Directed by {film.director}{/if}{#if film.song?.href}{' / '}<a href={film.song.href}>the song</a>{/if}{' / '}<a href={film.url} target="_blank" rel="noopener">YouTube</a></span></p>
			</section>
			<p class="tv-note">Plays from YouTube when you press play.</p>
		</div>
		<div class="reels">
			{#each [{ title: 'Music videos', list: data.videos }, { title: 'Live and sessions', list: data.live }] as group}
				{#if group.list.length}
					<section class="reel" aria-label={group.title}>
						<h2 class="sub-title">{group.title}</h2>
						<ul>
							{#each group.list as f (f.uid)}
								<li>
									<button type="button" class="reel-item" aria-pressed={f.uid === film.uid} onclick={() => choose(f)}>
										<span class={["reel-still", { tall: f.short }]}>{#if f.still}<img src={f.still.url} alt="" loading="lazy" />{/if}<i class="reel-glyph"><Icon /></i></span>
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
