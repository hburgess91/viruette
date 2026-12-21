<script lang="ts">
	// One song on a shelf, on one line: its number (a play key when pointed at), its title, the length of its main
	// recording and, when it has more than one, a quiet count that opens the list of versions.
	// The play key, the title and the opener sit side by side: no control is inside another.
	import type { SongView } from '#lib/server/cuttingRoom.ts';
	import type { Item } from '#lib/player.svelte.ts';
	import { player } from '#lib/player.svelte.ts';
	import Icon from './Icon.svelte';
	import TakeList from './TakeList.svelte';
	import { vtName, within } from '#lib/vt.ts';
	let { song, run = [], at = -1, numbered = false, n = 0, open = $bindable(false), aside = null }: { song: SongView; run?: Item[]; at?: number; numbered?: boolean; n?: number; open?: boolean; aside?: string | null } = $props();
	const many = $derived(song.takes.length > 1);
	const mine = $derived(song.takes.some((t) => player.is(t.play.uid)));
	const leadOn = $derived(player.is(song.lead.play.uid));
	const no = $derived(numbered ? song.no || '--' : String(n || '').padStart(2, '0'));
	function play() {
		if (mine && (leadOn || !many)) return player.toggle();
		if (at >= 0 && run[at]) player.playFrom(run, at); else player.playFrom([song.lead.play], 0);
	}
</script>
<li class={["song", { playing: mine, open: open && many }]} id="song-{song.slug}" style:--vt-row={vtName('row', song.slug)}>
	<div class="song-line">
		<button type="button" class="song-play" aria-label="{leadOn && player.playing ? 'Pause' : 'Play'} {song.title}, {song.lead.label}" onclick={play}>
			<span class="song-no" aria-hidden="true">{no}</span><Icon playing={leadOn && player.playing} />
		</button>
		<div class="song-name">
			<button type="button" class="song-title" aria-hidden="true" tabindex="-1" onclick={play} style:view-transition-name={vtName('song', song.slug)}>{song.title}</button>{#if aside}<span class="song-aside">{aside}</span>{/if}{#if song.provisional}<span class="pencil" title="Filed under this song provisionally">?</span>{/if}{#if song.fixture}<span class="song-aside">Development fixture</span>{/if}
		</div>
		<span class="song-len">{song.lead.length}</span>
		{#if many}
			<button type="button" class="song-more" aria-expanded={open} aria-controls="takes-{song.slug}" onclick={() => within(() => (open = !open))}>
				{song.takes.length}<span class="more-word">&nbsp;versions</span><span class="song-sign" aria-hidden="true"></span><span class="vh">: {open ? 'hide' : 'show'} the versions of {song.title}</span>
			</button>
		{:else}<a class="song-more none" href={song.href} aria-label="Link to {song.title}" title="Link to this song">#</a>{/if}
	</div>
	{#if many && open}<div id="takes-{song.slug}"><TakeList {song} /></div>{/if}
</li>
