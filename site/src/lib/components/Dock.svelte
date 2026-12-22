<script lang="ts">
	import { clock } from '#lib/format.ts';
	import { player } from '#lib/player.svelte.ts';
	import Icon from './Icon.svelte';
	import { watch } from '#lib/watch.svelte.ts';
	const total = $derived(player.duration || player.current?.durationS || 0);
	const demo = $derived(!!player.current?.uid.startsWith('take:'));
	const done = $derived(total ? Math.min(1, player.time / total) : 0);
	// the dock's height, so a page that fills the screen can leave room for it
	function room(el: HTMLElement) {
		const root = document.documentElement, set = () => root.style.setProperty('--dock-h', `${Math.ceil(innerHeight - Math.min(...[el, ...el.querySelectorAll('.dock-seek, .dock-wave, .dock-bar')].map((c) => c.getBoundingClientRect().top)))}px`);
		const seen = new ResizeObserver(set); seen.observe(el); set(); addEventListener('resize', set);
		return () => { removeEventListener('resize', set); seen.disconnect(); root.style.setProperty('--dock-h', '0px'); };
	}
</script>
{#if player.current}
	<div class="dock fit fit-deck" role="region" aria-label="Player" {@attach room}>
		<button type="button" class="dock-play fit fit-key" aria-label={player.playing ? 'Pause' : 'Play'} onclick={() => player.toggle()}><Icon playing={player.playing} /></button>
		{#if player.current.art}<img class="dock-art" src={player.current.art} alt="" width="68" height="68" />{/if}
		<div class="dock-text">
			<a class="dock-title" href={player.current.href}>{player.current.title}</a>
			<span class="dock-sub">{player.notice || player.current.sub || (player.current.fixture ? 'Development fixture' : 'Viruette')}</span>
			<span class="dock-time"><span class="vh">Elapsed </span>{clock(player.time)}{#if total}<span class="dock-total">{' / '}{clock(total)}</span>{/if}</span>
			<button type="button" class="dock-watch" onclick={() => watch.show()} aria-label="Watch: the song's picture, full screen"><span class="wtv" aria-hidden="true"></span>Watch</button>
		</div>
		{#if player.queue.length > 1}
			<div class="dock-skip">
				<button type="button" class="dock-step fit fit-plate" aria-label="Previous" disabled={player.index <= 0 && player.time <= 3} onclick={() => player.previous()}>&lt;</button>
				<button type="button" class="dock-step fit fit-plate" aria-label="Next" disabled={player.index >= player.queue.length - 1} onclick={() => player.next()}>&gt;</button>
			</div>
		{/if}
		{#if player.current.alt}
			<div class="dock-flip" role="group" aria-label="Version">
				<button type="button" class="plate key-s" aria-pressed={demo} onclick={() => demo || player.flip()}>Demo</button>
				<button type="button" class="plate key-s" aria-pressed={!demo} onclick={() => demo && player.flip()}>Released</button>
				<button type="button" class="plate key-s flip-one" aria-label="Version: {demo ? 'demo' : 'released'}. Switch" onclick={() => player.flip()}><small>Version</small>{demo ? 'Demo' : 'Album'}</button>
			</div>
		{/if}
		<div class="dock-seek">
			{#if player.current.peaks?.length}
				<div class="dock-wave" aria-hidden="true">{#each player.current.peaks as p, i}<i class={{ done: (i + 0.5) / player.current.peaks.length <= done }} style:height="{Math.max(12, p)}%"></i>{/each}</div>
			{:else}<div class="dock-bar" aria-hidden="true"><i style:width="{done * 100}%"></i></div>{/if}
			<input type="range" min="0" max={Math.max(1, Math.round(total))} step="1" value={Math.round(player.time)} aria-label="Position" aria-valuetext="{clock(player.time)} of {clock(total)}" oninput={(e) => player.seek(+e.currentTarget.value)} />
		</div>
	</div>
{/if}
<p class="vh" role="status" aria-live="polite">{player.playing && player.current ? `Playing: ${player.current.title}${player.current.sub ? ', ' + player.current.sub : ''}` : ''}</p>
<style>
	.dock { grid-template-columns: auto auto 1fr auto; }
	.dock-art { width: calc(34 * var(--t)); height: calc(34 * var(--t)); min-width: 44px; min-height: 44px; object-fit: cover; image-rendering: auto; box-shadow: 0 0 0 var(--t) #000; }
	.dock:not(:has(.dock-art)) { grid-template-columns: auto 1fr auto; }
	.dock:has(.dock-flip) { grid-template-columns: auto auto 1fr auto auto; }
	.dock:has(.dock-flip):not(:has(.dock-art)) { grid-template-columns: auto 1fr auto auto; }
	.dock:has(.dock-flip):not(:has(.dock-skip)) { grid-template-columns: auto auto 1fr auto; }
	.dock:has(.dock-flip):not(:has(.dock-skip)):not(:has(.dock-art)) { grid-template-columns: auto 1fr auto; }
	.dock-flip { display: flex; gap: var(--t); }
	.flip-one { display: none; }
	.dock-flip button { min-height: 44px; padding-inline: calc(6 * var(--t)); font-size: calc(7 * var(--t)); }
	@media (max-width: 759px) {
		.dock:has(.dock-flip) .dock-art { display: none; }
		.dock:has(.dock-flip) { grid-template-columns: auto 1fr auto auto; }
		.dock:has(.dock-flip):not(:has(.dock-skip)) { grid-template-columns: auto 1fr auto; }
		.dock-flip button[aria-pressed] { display: none; }
		.dock-flip .flip-one { display: grid; justify-items: center; line-height: 1; min-height: 44px; padding-inline: calc(5 * var(--t)); }
		.dock-flip .flip-one small { font-size: .7em; opacity: .7; }
		.dock-text { grid-template-columns: minmax(0, 1fr) auto auto; }
		.dock-title { grid-column: 1 / -1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; letter-spacing: 0; }
		.dock-sub { grid-column: 1; }
		.dock-step { min-width: 40px; }
		.dock-step[aria-label="Previous"] { display: none; }
		.dock-title { font-size: min(var(--f), 4vw); }
		.dock-sub, .dock-time { font-size: min(var(--f), 3.4vw); }
		.dock-flip .flip-one { padding-inline: calc(3 * var(--t)); font-size: min(calc(7 * var(--t)), 3vw); }
	}
	.dock-title { color: inherit; text-decoration: none; overflow: hidden; white-space: nowrap; text-overflow: clip; min-width: 0; }
	.dock-title { grid-column: 1 / -1; }
	.dock-sub { grid-column: 1; min-width: 0; }
	.dock-watch { grid-column: 3; grid-row: 2; align-self: center; display: inline-flex; align-items: center; gap: .35em; margin-left: .6em; padding: .15em .4em; min-height: 0;
		background: none; border: 1px solid color-mix(in srgb, var(--rain) 60%, transparent); color: var(--rain); font-family: var(--typed); font-size: min(var(--f), 3.4vw); text-transform: uppercase; letter-spacing: .06em; cursor: pointer; line-height: 1; }
	.dock-watch:hover { color: var(--page); border-color: var(--page); }
	.wtv { flex: none; width: .95em; height: .7em; border: 1.5px solid currentColor; border-radius: 2px; position: relative; margin-bottom: .15em; }
	.wtv::after { content: ''; position: absolute; left: 25%; right: 25%; bottom: -.3em; height: 1.5px; background: currentColor; }
	@media (max-width: 759px) { .dock-watch { font-size: 0; gap: 0; padding: .3em .35em; position: relative; } .dock-watch .wtv { font-size: min(var(--f), 3.8vw); } .dock-watch::before { content: ''; position: absolute; inset: -10px -6px; } }
	.dock-time { grid-column: 2; grid-row: 2; white-space: nowrap; line-height: calc(13 * var(--t)); }
	.dock-total { color: var(--rain); }
	@media (max-width: 759px) { .dock-total { display: none; } }
	.dock-skip { display: flex; gap: calc(3 * var(--t)); }
	.dock-step { width: 44px; height: 44px; padding: 0; color: var(--page); font-family: var(--typed); cursor: pointer; --cl: 6; --cr: 6; }
	.dock-step:disabled { color: var(--petrol-3); cursor: default; }
	/* the seek strip sits along the top edge of the deck: the outline of the sound, with a real slider over it */
	.dock-seek { position: absolute; left: calc(-12 * var(--t)); right: calc(-12 * var(--t)); bottom: 100%; height: calc(12 * var(--t)); margin-bottom: calc(2 * var(--t)); background: var(--night); box-shadow: 0 0 0 var(--t) #000; }
	.dock-seek .dock-bar { position: absolute; inset: auto 0 0 0; top: auto; left: 0; right: 0; height: calc(2 * var(--t)); }
	.dock-wave { position: absolute; inset: var(--t); display: flex; align-items: flex-end; gap: 1px; }
	.dock-wave i { flex: 1 1 0; min-width: 0; background: var(--petrol-3); }
	.dock-wave i.done { background: var(--lamp); }
	.dock-seek input { position: absolute; inset: -8px 0; width: 100%; height: calc(100% + 16px); margin: 0; opacity: 0; cursor: pointer; }
	.dock-seek:has(input:focus-visible) { outline: calc(2 * var(--t)) solid var(--lamp); outline-offset: var(--t); }
</style>
