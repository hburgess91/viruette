<script lang="ts" module>
	export interface Pick { key: string; title: string; sub: string; arts: string[]; demo?: boolean }
	export interface PickGroup { label: string; picks: Pick[] }
</script>
<script lang="ts">
	// Rows of sleeves above a collection, in labelled groups. Each sleeve is a link to its shelf (#key), so without a
	// script every shelf stays on the page and the links jump to it; with a script only the chosen shelf is shown.
	// `resolve` turns any other address fragment (a song's slug, say) into the shelf that holds it.
	import { onMount } from 'svelte';
	import { within } from '#lib/vt.ts';
	import { afterNavigate } from '$app/navigation';
	let { groups, label, current = $bindable(null), chosen = $bindable(false), resolve = () => null }: { groups: PickGroup[]; label: string; current?: string | null; chosen?: boolean; resolve?: (hash: string) => string | null } = $props();
	// on a phone the sleeves and the songs take turns: `chosen` says the address names a shelf, so its songs are what shows
	const all = $derived(groups.flatMap((g) => g.picks));
	const fromHash = () => { const h = decodeURIComponent(location.hash.slice(1)); chosen = !!h && (all.some((p) => p.key === h) || !!resolve(h)); return all.some((p) => p.key === h) ? h : (h && resolve(h)) || all[0]?.key || null; };
	onMount(() => {
		current = fromHash();
		const on = () => within(() => (current = fromHash()));
		addEventListener('hashchange', on); addEventListener('popstate', on);
		return () => { removeEventListener('hashchange', on); removeEventListener('popstate', on); };
	});
	// a link to this page from this page (the Demos key, pressed while a record's demos are showing) goes back to the
	// sleeves: the address loses its fragment, and the shelf follows the address
	afterNavigate((nav) => { if (nav.type === 'link' || nav.type === 'goto') within(() => (current = fromHash())); });
	function choose(e: MouseEvent, key: string) {
		if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
		e.preventDefault();
		const phone = matchMedia('(max-width: 759px), (max-aspect-ratio: 1/1)').matches;
		within(() => { current = key; chosen = true; });
		// a phone's back gesture returns to the sleeves
		if (phone && !history.state?.shelf) history.pushState({ ...history.state, shelf: true }, '', '#' + key); else history.replaceState(history.state, '', '#' + key);
		if (phone) scrollTo({ top: 0 });
		else requestAnimationFrame(() => { const el = document.getElementById(key); if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start' }); });
	}
</script>
<nav class="picker" aria-label={label}>
	{#each groups as g (g.label)}
		{#if g.picks.length}
			<div class="pick-group">
				{#if groups.length > 1}<p class="pick-label">{g.label}</p>{/if}
				<ul>
					{#each g.picks as p (p.key)}
						<li>
							<a class={['sleeve-pick', { on: current === p.key, tape: !p.arts.length, dubbed: p.demo }]} href="#{p.key}" aria-current={current === p.key ? 'true' : undefined} onclick={(e) => choose(e, p.key)}>
								{#if p.arts.length === 1}<img src={p.arts[0]} alt="" width="64" height="64" loading="lazy" />
								{:else if p.arts.length > 1}<span class="mosaic">{#each p.arts.slice(0, 4) as a}<img src={a} alt="" width="32" height="32" loading="lazy" />{/each}</span>{/if}
								{#if p.demo}<span class="dub-tape" aria-hidden="true">Demos</span>{/if}
								{#if p.arts.length}<span class="pick-title">{p.title}</span>{:else}<span class="tape-pick"><span class="pick-title">{p.title}</span></span>{/if}
								<span class="pick-sub">{p.sub}</span>
							</a>
						</li>
					{/each}
				</ul>
			</div>
		{/if}
	{/each}
</nav>
