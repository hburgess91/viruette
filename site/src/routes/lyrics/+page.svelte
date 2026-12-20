<script lang="ts">
	let { data } = $props();
	let q = $state('');
	const needle = $derived(q.trim().toLowerCase());
	const everything = $derived([...data.shelves.flatMap((s) => s.sheets.map((x) => ({ ...x, from: s.title }))), ...data.loose.map((x) => ({ ...x, from: '' }))]);
	// a title match lists the song; a match inside the words also shows the lines that matched
	const found = $derived(needle.length < 2 ? [] : everything.map((s) => ({ ...s, hits: s.lines.filter((l) => l.toLowerCase().includes(needle)).slice(0, 3), named: s.title.toLowerCase().includes(needle) })).filter((s) => s.named || s.hits.length));
</script>
<svelte:head><title>Lyrics / Viruette</title><meta name="description" content="Viruette lyrics, album by album, as approved by the band." /></svelte:head>
<div class="page">
	<p class="crumb"><a href="/">Front desk</a> / Reading room</p>
	<h1 class="title">Lyrics</h1>
	{#if data.total}
		<label class="find"><span>Search the words</span><input type="search" bind:value={q} autocomplete="off" /></label>
		{#if needle.length >= 2}
			<p class="unavailable" role="status">{found.length ? `${found.length} ${found.length === 1 ? 'song' : 'songs'}` : 'Nothing found.'}</p>
			<ul class="ledger">
				{#each found as s}
					<li><a class="line stack" href={s.href}><span class="name">{s.title}</span>{#if s.from}<span class="aside">{s.from}</span>{/if}{#each s.hits as h}<span class="hit">{h}</span>{/each}</a></li>
				{/each}
			</ul>
		{:else}
			{#each data.shelves as shelf}
				<h2 class="label shelf">{#if shelf.art}<img src={shelf.art.thumb} alt="" width="96" height="96" loading="lazy" />{/if}<a href={shelf.href} style="color:inherit;text-decoration:none">{shelf.title}</a><small>{shelf.issued}</small></h2>
				<ol class="ledger">
					{#each shelf.sheets as s}<li><a class="line" href={s.href}><span class="n">{s.n}</span><span class="name">{s.title}</span><span class="aside">{s.versions > 1 ? `${s.versions} versions` : ''}</span></a></li>{/each}
				</ol>
			{/each}
			{#if data.loose.length}
				<h2 class="label">Other songs</h2>
				<ul class="ledger">{#each data.loose as s}<li><a class="line two" href={s.href}><span class="name">{s.title}</span><span class="aside">{s.versions > 1 ? `${s.versions} versions` : ''}</span></a></li>{/each}</ul>
			{/if}
		{/if}
	{:else}<p class="unavailable">No lyrics have been filed yet.</p>{/if}
	<p><a class="btn" href="/songs">Every song, with or without words</a></p>
</div>
<style>
	.find { display: grid; gap: calc(3 * var(--t)); font-family: var(--typed); text-transform: uppercase; color: var(--lamp); }
	.find input { min-height: 44px; padding: 0 calc(6 * var(--t)); background: var(--page); color: var(--ink); border: var(--t) solid var(--night); font: 1.0625rem var(--read); border-radius: 0; }
	.hit { font: 1rem/1.4 var(--read); color: var(--page); border-left: calc(2 * var(--t)) solid var(--lamp); padding-left: calc(5 * var(--t)); margin-top: calc(3 * var(--t)); }
</style>
