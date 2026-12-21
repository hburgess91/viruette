<script lang="ts">
	import { vtName } from '#lib/vt.ts';
	let { data } = $props();
</script>
<svelte:head><title>Photos / Viruette</title><meta name="description" content="Photographs of Viruette: shoots, shows and sessions." /></svelte:head>

<div class="page photos-page">
	<nav class="crumb" aria-label="Breadcrumb"><a href="/">Home</a> / Photos</nav>
	<h1 class="title">Photos</h1>
	<ul class="sheets">
		{#each data.shoots as s (s.slug)}
			<li>
				<a class="sheet-card" href="/photos/{s.slug}">
					<span class="sheet-cover">
						{#if s.cover}<img src={s.cover.thumb} alt="" loading="lazy" width={s.cover.width} height={s.cover.height} />{/if}
					</span>
					<span class="sheet-strip" aria-hidden="true">{#each s.strip as f}<img src={f.thumb} alt="" loading="lazy" />{/each}</span>
					<span class="sheet-label">
						<b style:view-transition-name={vtName('shoottitle', s.slug)}>{s.title}</b>
						<small>{s.when}{#if s.by}{' / '}{s.by}{/if}</small>
						<small class="sheet-n">{s.count} frames</small>
					</span>
				</a>
			</li>
		{/each}
	</ul>
</div>
