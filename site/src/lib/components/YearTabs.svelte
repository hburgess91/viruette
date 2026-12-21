<script lang="ts">
	// A row of small tape-deck keys, one per year plus "All". Without a script every year stays on the page.
	let { years, label, current = $bindable(null) }: { years: string[]; label: string; current?: string | null } = $props();
	import { onMount } from 'svelte';
	import { within } from '#lib/vt.ts';
	onMount(() => { current ??= years[0] ?? null; });
</script>
{#if years.length > 1}
	<div class="year-tabs" role="group" aria-label={label}>
		{#each years as y (y)}<button type="button" class="plate key-s" aria-pressed={current === y} onclick={() => within(() => (current = y))}>{y}</button>{/each}
		<button type="button" class="plate key-s" aria-pressed={current === 'all'} onclick={() => within(() => (current = 'all'))}>All</button>
	</div>
{/if}
