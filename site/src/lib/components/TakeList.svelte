<script lang="ts">
	// Every recording of one song. Near-identical exports of the same performance wait behind their own opener.
	import type { SongView, TakeView } from '#lib/server/cuttingRoom.ts';
	import { player } from '#lib/player.svelte.ts';
	import Icon from './Icon.svelte';
	import { within } from '#lib/vt.ts';
	let { song, full = false, marked = null }: { song: SongView; full?: boolean; marked?: string | null } = $props();
	const main = $derived(song.takes.filter((t) => t.primary)), extra = $derived(song.takes.filter((t) => !t.primary));
	let showExtra = $state(false);
	// on a song that is wholly from before the band, saying so on every version is noise
	const allBefore = $derived(song.takes.every((t) => t.before));
	const detail = (t: TakeView) => (allBefore ? t.detail.filter((d) => !/before viruette/i.test(d)) : t.detail);
	$effect(() => { if (marked && extra.some((t) => t.id === marked)) showExtra = true; });
	function play(t: TakeView) {
		if (player.is(t.play.uid)) return player.toggle();
		const run = (t.primary ? main : song.takes).map((x) => x.play);
		player.playFrom(run, run.findIndex((x) => x.uid === t.play.uid));
	}
</script>
{#snippet row(t: TakeView)}
	<li class={["take", { playing: player.is(t.play.uid), marked: marked === t.id }]} id={t.id.toLowerCase()}>
		<button type="button" class="take-play" aria-label="{player.is(t.play.uid) && player.playing ? 'Pause' : 'Play'} {song.title}, {t.label}, {t.when}" onclick={() => play(t)}><Icon playing={player.is(t.play.uid) && player.playing} /></button>
		<div class="take-name"><span class="take-label">{t.label}</span>{#if t.provisional}<span class="pencil" title="Filed under this song by its title. Not yet confirmed.">?</span>{/if}
			{#if !t.label.toLowerCase().startsWith(t.kindText.toLowerCase()) && t.kind !== 'demo'}<span class="take-kind k-{t.kind}">{t.kindText}</span>{/if}{#if t.before && !allBefore}<span class="take-kind k-before">Before Viruette</span>{/if}{#if t.tag}<span class="take-kind k-tag">{t.tag}</span>{/if}</div>
		<span class="take-when">{t.when}</span>
		<span class="take-len">{t.length}</span>
		<a class="take-no" href={t.href} aria-label="Link to {song.title}, {t.label}, take {t.id}" title="Link to this version">#</a>
		{#if full && (detail(t).length || t.note)}<p class="take-detail">{detail(t).join('. ')}{detail(t).length ? '.' : ''}{#if t.note} {t.note}{/if}</p>{/if}
	</li>
{/snippet}
<ol class={["takes", { full }]}>
	{#each main as t (t.id)}{@render row(t)}{/each}
</ol>
{#if extra.length}
	<button type="button" class="takes-extra" aria-expanded={showExtra} onclick={() => within(() => (showExtra = !showExtra))}>{showExtra ? '-' : '+'} {extra.length} near-identical export{extra.length === 1 ? '' : 's'}</button>
	{#if showExtra}<ol class={["takes extras", { full }]}>{#each extra as t (t.id)}{@render row(t)}{/each}</ol>{/if}
{/if}
{#if !full}
	<p class="takes-out"><a href={song.href}>About this song</a>{#if song.finished}<a href={song.finished}>The finished recording</a>{/if}{#if song.words}<a href={song.words}>Words</a>{/if}</p>
{/if}
