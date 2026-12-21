<script lang="ts">
	// One song on a shelf. A song with one recording plays straight away; one with several opens to show them.
	// The play key, the title and the opener sit side by side: no control is inside another.
	import type { SongView } from '#lib/server/cuttingRoom.ts';
	import type { Item } from '#lib/player.svelte.ts';
	import { player } from '#lib/player.svelte.ts';
	import Icon from './Icon.svelte';
	import TakeList from './TakeList.svelte';
	let { song, run = [], at = -1, numbered = false, open = $bindable(false), aside = null }: { song: SongView; run?: Item[]; at?: number; numbered?: boolean; open?: boolean; aside?: string | null } = $props();
	const many = $derived(song.takes.length > 1);
	const mine = $derived(song.takes.some((t) => player.is(t.play.uid)));
	const leadOn = $derived(player.is(song.lead.play.uid));
	function play() {
		if (mine && (leadOn || !many)) return player.toggle();
		if (at >= 0 && run[at]) player.playFrom(run, at); else player.playFrom([song.lead.play], 0);
	}
</script>
<li class={["song", { playing: mine, open: open && many }]} id={song.slug}>
	<div class={["song-line", { numbered }]}>
		<button type="button" class="btn lamp" aria-label="{leadOn && player.playing ? 'Pause' : 'Play'} {song.title}, {song.lead.label}" onclick={play}><Icon playing={leadOn && player.playing} /></button>
		{#if numbered}<span class="song-no" aria-hidden="true">{song.no || '--'}</span>{/if}
		<div class="song-name">
			<a href={song.href}>{song.title}</a>
			<span class="song-sub">{#if song.fixture}Development fixture{' / '}{/if}{song.lead.label}{' / '}{song.lead.when}{' / '}{song.lead.length}{#if aside}{' / '}{aside}{/if}{#if song.provisional}{' / '}<span class="pencil">provisional</span>{/if}</span>
		</div>
		{#if many}
			<button type="button" class="song-more" aria-expanded={open} aria-controls="takes-{song.slug}" onclick={() => (open = !open)}>
				<span>{song.count > 1 ? `${song.count} versions` : `${song.extras} export${song.extras === 1 ? '' : 's'}`}</span><span class="song-sign" aria-hidden="true">{open ? '-' : '+'}</span><span class="vh">{open ? 'Hide' : 'Show'} the versions of {song.title}</span>
			</button>
		{/if}
	</div>
	{#if many && open}<div id="takes-{song.slug}"><TakeList {song} /></div>{/if}
</li>
