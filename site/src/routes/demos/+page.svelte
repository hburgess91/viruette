<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { player } from '#lib/player.svelte.ts';
	let { data } = $props();
</script>
<svelte:head><title>Demos / Viruette</title><meta name="description" content="Demos, rehearsals and unfinished recordings by Viruette." /></svelte:head>
<div class="page">
	<p class="crumb"><a href="/">Front desk</a> / Basement</p>
	<h1 class="title">Demos</h1>
	{#if data.takes.length}
		<ul class="ledger">
			{#each data.takes as t}
				<li><div class="line">
					{#if t.play}<button type="button" class="btn lamp" aria-label="Play {t.title}" onclick={() => (player.is(t.play!.uid) ? player.toggle() : player.playNow(t.play!))}><Icon playing={player.is(t.play.uid) && player.playing} /></button>{:else}<span class="n" aria-hidden="true">-</span>{/if}
					<a class="name" href={t.href} style="color:inherit;text-decoration:none">{t.title}</a>
					<span class="aside">{t.stage}<br />{t.when}</span>
				</div></li>
			{/each}
		</ul>
	{:else}<p class="unavailable">Nothing has been brought up from the basement yet.</p>{/if}
</div>
