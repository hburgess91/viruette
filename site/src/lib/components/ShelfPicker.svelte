<script lang="ts" module>
	export interface Pick { key: string; title: string; sub: string; arts: string[] }
</script>
<script lang="ts">
	// A row of sleeves above a collection. Each sleeve is a link to its shelf (#key), so without a script every
	// shelf stays on the page and the links jump to it; with a script only the chosen shelf is shown.
	import { onMount } from 'svelte';
	let { picks, label, current = $bindable(null) }: { picks: Pick[]; label: string; current?: string | null } = $props();
	const fromHash = () => { const h = decodeURIComponent(location.hash.slice(1)); return picks.some((p) => p.key === h) ? h : picks[0]?.key ?? null; };
	onMount(() => {
		current = fromHash();
		const on = () => (current = fromHash());
		addEventListener('hashchange', on);
		return () => removeEventListener('hashchange', on);
	});
	function choose(e: MouseEvent, key: string) {
		if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
		e.preventDefault();
		current = key;
		history.replaceState(history.state, '', '#' + key);
	}
</script>
<nav class={["picker", { wide: picks.every((p) => !p.arts.length) }]} aria-label={label}>
	<ul>
		{#each picks as p (p.key)}
			<li>
				<a class={["sleeve-pick", { on: current === p.key, tape: !p.arts.length }]} href="#{p.key}" aria-current={current === p.key ? 'true' : undefined} onclick={(e) => choose(e, p.key)}>
					{#if p.arts.length === 1}<img src={p.arts[0]} alt="" width="64" height="64" loading="lazy" />
					{:else if p.arts.length > 1}<span class="mosaic">{#each p.arts.slice(0, 4) as a}<img src={a} alt="" width="32" height="32" loading="lazy" />{/each}</span>
					{/if}
					{#if p.arts.length}<span class="pick-title">{p.title}</span>{:else}<span class="tape-pick"><span class="pick-title">{p.title}</span></span>{/if}
					<span class="pick-sub">{p.sub}</span>
				</a>
			</li>
		{/each}
	</ul>
</nav>
