<script lang="ts">
	let { data } = $props();
</script>
<svelte:head><title>Lyrics / Viruette</title><meta name="description" content="Viruette lyrics, album by album, as approved by the band." /></svelte:head>
<div class="page">
	<h1 class="title">Lyrics</h1>
	{#if data.total}
		<div class="lyric-shelves">
			{#each data.shelves as shelf}
				<section class="lyric-shelf"><h2 class="label shelf">{#if shelf.art}<img src={shelf.art.thumb} alt="" width="96" height="96" loading="lazy" />{/if}<a href={shelf.href} style="color:inherit;text-decoration:none">{shelf.title}</a><small>{shelf.issued}</small></h2>
				<ol class="ledger tight">
					{#each shelf.sheets as s}<li><a class="line" href={s.href}><span class="n">{s.n}</span><span class="name">{s.title}</span><span class="aside">{s.versions > 1 ? `${s.versions} versions` : ''}</span></a></li>{/each}
				</ol></section>
			{/each}
			{#if data.loose.length}
				<section class="lyric-shelf"><h2 class="label">Other songs</h2>
				<ul class="ledger">{#each data.loose as s}<li><a class="line two" href={s.href}><span class="name">{s.title}</span><span class="aside">{s.versions > 1 ? `${s.versions} versions` : ''}</span></a></li>{/each}</ul></section>
			{/if}
		</div>
	{:else}<p class="unavailable">No lyrics have been filed yet.</p>{/if}
	<p class="lyric-more"><a class="btn" href="/songs">Every song, with or without words</a> <a class="btn" href="/objects/viruette-comic-lyric-book">The comic lyric book</a></p>
</div>
