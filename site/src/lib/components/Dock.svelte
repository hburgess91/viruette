<script lang="ts">
	import { clock } from '#lib/format.ts';
	import { player } from '#lib/player.svelte.ts';
	import Icon from './Icon.svelte';
	import { watch } from '#lib/watch.svelte.ts';
	const total = $derived(player.duration || player.current?.durationS || 0);
	const demo = $derived(!!player.current?.uid.startsWith('take:'));
	const done = $derived(total ? Math.min(1, player.time / total) : 0);
	// a tag points at Watch for the first few songs, until someone has tried it
	let hint = $state(false), seenUid = '';
	$effect(() => {
		const uid = player.current?.uid; if (!uid || !player.playing || uid === seenUid) return;
		seenUid = uid;
		let n = 0; try { if (localStorage.getItem('watched')) return; n = +(localStorage.getItem('watch-hints') || 0); localStorage.setItem('watch-hints', String(n + 1)); } catch {}
		if (n >= 4) return;
		hint = true; const t = setTimeout(() => (hint = false), 7000); return () => clearTimeout(t);
	});
	const open = () => { hint = false; try { localStorage.setItem('watched', '1'); } catch {} watch.show(); };
	// the dock's height, so a page that fills the screen can leave room for it
	function room(el: HTMLElement) {
		const root = document.documentElement, set = () => root.style.setProperty('--dock-h', `${Math.ceil(innerHeight - Math.min(...[el, ...el.querySelectorAll('.dock-seek, .dock-wave, .dock-bar, .dock-tv')].map((c) => c.getBoundingClientRect().top)))}px`);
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
		</div>
		{#if player.queue.length > 1}
			<div class="dock-skip">
				<button type="button" class="dock-step fit fit-plate" aria-label="Previous" disabled={player.index <= 0 && player.time <= 3} onclick={() => player.previous()}>&lt;</button>
				<button type="button" class="dock-step fit fit-plate" aria-label="Next" disabled={player.index >= player.queue.length - 1} onclick={() => player.next()}>&gt;</button>
			</div>
		{/if}
		<div class="dock-tab">
			{#if hint}<button type="button" class="tv-hint" onclick={open} tabindex="-1" aria-hidden="true">Watch it <b>▸</b></button>{/if}
			<button type="button" class="dock-tv" onclick={open} aria-label="Watch: the song's world, full screen">
				<span class={['tv-screen', { on: player.playing }]} style:background-image={player.current.art ? `url(${player.current.art})` : null}><i></i></span>
				<span class="tv-word">Watch</span>
			</button>
		</div>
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
	.dock:has(.dock-flip):not(:has(.dock-skip)) { grid-template-columns: auto auto 1fr auto; }
	.dock:has(.dock-flip):not(:has(.dock-skip)):not(:has(.dock-art)) { grid-template-columns: auto 1fr auto; }
	/* Watch: a tab standing on the player's top edge, right-hand end */
	.dock-tab { position: absolute; right: 10px; bottom: calc(100% + 12 * var(--t) + 2 * var(--t) - 2px); display: flex; align-items: center; gap: 10px; }
	.dock-tv { display: flex; align-items: center; gap: 7px; height: 34px; padding: 4px 10px 4px 6px; border: 2px solid #000; border-bottom: 0; background: var(--night); color: var(--page); cursor: pointer; box-shadow: inset 0 2px 0 color-mix(in srgb, var(--rain) 40%, transparent); }
	.tv-screen { position: relative; width: 30px; height: 21px; border-radius: 4px / 5px; background: #0c1514 center / cover no-repeat; box-shadow: 0 0 0 2px #000, 0 0 0 3px var(--rain); overflow: hidden; image-rendering: pixelated; filter: saturate(.7) brightness(.55); }
	.tv-screen.on { filter: none; animation: tv-glow 1.6s steps(4) infinite; }
	.tv-screen i { position: absolute; inset: 0; background: repeating-linear-gradient(#0000 0 1px, #0006 1px 2px); }
	.tv-screen.on i::after { content: ''; position: absolute; left: 0; right: 0; height: 30%; background: linear-gradient(#fff0, #fff3, #fff0); animation: tv-roll 2.4s linear infinite; }
	@keyframes tv-roll { from { top: -30%; } to { top: 100%; } }
	@keyframes tv-glow { 0%, 100% { box-shadow: 0 0 0 2px #000, 0 0 0 3px var(--rain); } 50% { box-shadow: 0 0 0 2px #000, 0 0 0 3px var(--lamp), 0 0 8px 2px color-mix(in srgb, var(--lamp) 45%, transparent); } }
	.tv-word { font-family: var(--typed); font-size: 14px; letter-spacing: .12em; text-transform: uppercase; line-height: 1; }
	.dock-tv:hover .tv-word { color: var(--lamp); }
	.tv-hint { white-space: nowrap; padding: 4px 8px 5px; border: 2px solid #000; background: var(--lamp); color: var(--ink); font: 13px/1 var(--typed); text-transform: uppercase; letter-spacing: .06em; cursor: pointer; box-shadow: 3px 3px 0 #000; animation: tv-hint 7s steps(1) both, tv-bob .8s steps(2) infinite; }
	.tv-hint b { font-weight: normal; }
	@keyframes tv-hint { 0% { opacity: 0; } 4% { opacity: 1; } 94% { opacity: 1; } 100% { opacity: 0; } }
	@keyframes tv-bob { 50% { translate: 0 -3px; } }
	.dock-art { width: calc(34 * var(--t)); height: calc(34 * var(--t)); min-width: 44px; min-height: 44px; object-fit: cover; image-rendering: auto; box-shadow: 0 0 0 var(--t) #000; }
	.dock:not(:has(.dock-art)) { grid-template-columns: auto 1fr auto; }
	.dock:has(.dock-flip) { grid-template-columns: auto auto 1fr auto auto; }
	.dock:has(.dock-flip):not(:has(.dock-art)) { grid-template-columns: auto 1fr auto auto; }
	.dock-flip { display: flex; gap: var(--t); }
	.flip-one { display: none; }
	.dock-flip button { min-height: 44px; padding-inline: calc(6 * var(--t)); font-size: calc(7 * var(--t)); }
	@media (max-width: 759px) {
		.dock:has(.dock-flip) .dock-art { display: none; }
		.dock:has(.dock-flip) { grid-template-columns: auto 1fr auto auto; }
		.dock-flip button[aria-pressed] { display: none; }
		.dock-flip .flip-one { display: grid; justify-items: center; line-height: 1; min-height: 44px; padding-inline: calc(5 * var(--t)); }
		.dock-flip .flip-one small { font-size: .7em; opacity: .7; }
		.dock-text { grid-template-columns: minmax(0, 1fr) auto; }
		.dock:has(.dock-flip):not(:has(.dock-skip)) { grid-template-columns: auto 1fr auto; }
		.dock-tab { right: 6px; }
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
