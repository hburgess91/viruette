<script lang="ts">
	import type { CreditGroup } from '#lib/server/archive.ts';
	let { groups }: { groups: CreditGroup[] } = $props();
</script>
{#if groups.length}
	<div class="paper credits">
		<span class="ref">Credits</span>
		{#each groups as g}
			{#if g.title}<h3>{#if g.href}<a href={g.href}>{g.title}</a>{:else}{g.title}{/if}</h3>{/if}
			<ul>
				{#each g.lines as l}<li>{#if l.nameFirst}<span class="signed">{l.name}</span> {l.text}{:else}{l.text} <span class="signed">{l.name}</span>{/if}</li>{/each}
			</ul>
		{/each}
	</div>
{/if}
<style>
	ul { list-style: none; margin: 0; padding: 0; display: grid; gap: calc(2 * var(--t)); }
	h3 { margin: calc(6 * var(--t)) 0 calc(2 * var(--t)); font: inherit; font-family: var(--typed); text-transform: uppercase; color: var(--stamp); }
	h3 a { color: inherit; }
	.signed { font-weight: 700; }
</style>
