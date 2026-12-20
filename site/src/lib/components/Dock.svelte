<script lang="ts">
	import { clock } from '#lib/format.ts';
	import { player } from '#lib/player.svelte.ts';
	import Icon from './Icon.svelte';
</script>
{#if player.current}
	<div class="dock" role="region" aria-label="Player">
		<button type="button" class="dock-play" aria-label={player.playing ? 'Pause' : 'Play'} onclick={() => player.toggle()}><Icon playing={player.playing} /></button>
		<div class="dock-text">
			<a class="dock-title" href={player.current.href}>{player.current.title}</a>
			<span class="dock-time" aria-label="Elapsed">{clock(player.time)}</span>
			<span class="dock-sub">{player.notice || (player.current.fixture ? 'Development fixture' : 'Viruette')}</span>
		</div>
		{#if player.queue.length > 1}
			<div class="dock-skip">
				<button type="button" class="dock-step" aria-label="Previous" disabled={player.index <= 0 && player.time <= 3} onclick={() => player.previous()}>&lt;</button>
				<button type="button" class="dock-step" aria-label="Next" disabled={player.index >= player.queue.length - 1} onclick={() => player.next()}>&gt;</button>
			</div>
		{/if}
		<div class="dock-bar" aria-hidden="true"><i style:width="{player.duration ? (player.time / player.duration) * 100 : 0}%"></i></div>
	</div>
{/if}
<p class="vh" role="status" aria-live="polite">{player.playing && player.current ? `Playing: ${player.current.title}` : ''}</p>
<style>
	.dock { grid-template-columns: auto 1fr auto; }
	.dock-title { color: inherit; text-decoration: none; overflow: hidden; white-space: nowrap; text-overflow: clip; }
	.dock-skip { display: flex; gap: calc(3 * var(--t)); }
	.dock-step { width: 44px; height: 44px; background: var(--petrol); color: var(--page); border: var(--t) solid #000; font-family: var(--typed); cursor: pointer; }
	.dock-step:disabled { color: var(--petrol-3); cursor: default; }
</style>
