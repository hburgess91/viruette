<script lang="ts">
	// A record's tracks with a switch above them: the album as released (a dark list, a tap plays from that track), or its
	// demos (the cream cards of the Cutting Room Floor, each song with its versions to open).
	import type { SongView } from '#lib/server/cuttingRoom.ts';
	import type { Item } from '#lib/player.svelte.ts';
	import { player } from '#lib/player.svelte.ts';
	import Icon from './Icon.svelte';
	import SongRow from './SongRow.svelte';
	export interface Track { n: number; title: string; length: string; play: Item | null; words?: string | null }
	let { title, tracks, demos = [], kind = 'Album' }: { title: string; tracks: Track[]; demos?: SongView[]; kind?: string } = $props();
	let mode: 'album' | 'demos' = $state('album');
	let opened: string | null = $state(null);
	const queue = $derived(tracks.map((t) => t.play).filter((p): p is Item => p !== null));
	const demoRun = $derived(demos.map((s) => s.lead.play));
	const versions = $derived(demos.reduce((n, s) => n + s.takes.length, 0));
	const isOn = (p: Item | null) => !!p && (player.is(p.uid) || (!!p.alt && player.is(p.alt.uid)));
	function tap(t: Track) {
		if (!t.play) return;
		if (isOn(t.play)) player.toggle(); else player.playFrom(queue, queue.indexOf(t.play));
	}
</script>
<div class="rt">
	{#if demos.length}
		<div class="rt-switch" role="group" aria-label="{title}: which recordings">
			<button type="button" class="plate key-s" aria-pressed={mode === 'album'} onclick={() => (mode = 'album')}>{kind}</button>
			<button type="button" class="plate key-s" aria-pressed={mode === 'demos'} onclick={() => (mode = 'demos')}>Demos <small>{versions}</small></button>
		</div>
	{/if}
	{#key mode}
		<div class="rt-face">
			{#if mode === 'album'}
				<ol class="tracks" aria-label="{title}, tracks">
					{#each tracks as t (t.n)}
						<li><div class={['trk', { on: isOn(t.play), off: !t.play }]}>
							<button type="button" class="trk-hit" disabled={!t.play} onclick={() => tap(t)}>
								<span class="trk-n" aria-hidden="true">{#if isOn(t.play)}<Icon playing={player.playing} />{:else}{t.n}{/if}</span>
								<span class="trk-t"><span class="vh">{isOn(t.play) && player.playing ? 'Pause' : 'Play'} </span>{t.title}</span>
							</button>
							{#if t.words}<a class="trk-w" href={t.words}>Words</a>{/if}
							<span class="trk-d">{t.length}</span>
						</div></li>
					{/each}
				</ol>
			{:else}
				<section class="shelf records rt-demos" aria-label="{title}, demos">
					<header class="rt-demo-head">
						<span>{demos.length} {demos.length === 1 ? 'song' : 'songs'}, {versions} {versions === 1 ? 'recording' : 'recordings'}</span>
						<button type="button" class="btn" onclick={() => player.playFrom(demoRun, 0)}><Icon /> Play the demos</button>
					</header>
					<ul class="songs">
						{#each demos as s, i (s.slug)}
							<SongRow song={s} numbered n={i + 1} run={demoRun} at={i} bind:open={() => opened === s.slug, (v) => (opened = v ? s.slug : opened === s.slug ? null : opened)} />
						{/each}
					</ul>
				</section>
			{/if}
		</div>
	{/key}
</div>
