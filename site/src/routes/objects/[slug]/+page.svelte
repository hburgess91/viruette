<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { player } from '#lib/player.svelte.ts';
	let { data } = $props();
</script>
<svelte:head><title>{data.title} / Viruette</title><meta name="description" content="{data.title}. {data.facts.join(', ')}." /></svelte:head>
<div class="page">
	<p class="crumb"><a href="/">Front desk</a> / <a href="/objects">Stores</a> / Object</p>
	<h1 class="title">{data.title}</h1>
	<p class="facts">{#each data.facts as f}<span>{f}</span>{/each}{#if data.fixture}<span class="fx">Development fixture</span>{/if}</p>
	<div class="grid2">
		<div style="display:grid;gap:calc(8 * var(--t))">
			{#if data.pic}<figure class="picture"><img src={data.pic.url} width={data.pic.width} height={data.pic.height} alt={data.pic.alt} /><figcaption>{data.pic.caption}{#if data.pic.credit} <small>{data.pic.credit}</small>{/if}</figcaption></figure>{/if}
			{#if data.transcription}<div class="paper"><span class="ref">Transcription</span><p class="lyrics">{data.transcription}</p></div>{/if}
		</div>
		<div style="display:grid;gap:calc(8 * var(--t))">
			{#if data.story}<div class="paper"><p>{data.story}</p></div>{/if}
			{#if data.provenance}<div class="paper"><span class="ref">Provenance</span><p>{data.provenance}</p></div>{/if}
			{#if data.about.length}
				<h2 class="label">Belongs with</h2>
				<ul class="ledger">
					{#each data.about as a}
						<li><div class="line">
							{#if a.play}<button type="button" class="btn lamp" aria-label="Play {a.title}" onclick={() => (player.is(a.play!.uid) ? player.toggle() : player.playNow(a.play!))}><Icon playing={player.is(a.play.uid) && player.playing} /></button>{:else}<span class="n" aria-hidden="true">-</span>{/if}
							{#if a.href}<a class="name" href={a.href} style="color:inherit;text-decoration:none">{a.title}</a>{:else}<span class="name">{a.title}</span>{/if}
							<span class="aside">{a.what}</span>
						</div></li>
					{/each}
				</ul>
			{/if}
			{#if data.next.length}
				<h2 class="label"><small>Next</small></h2>
				<ul class="ledger">{#each data.next as n}<li><a class="line stack" href={n.href}><span class="name">{n.label}</span><span class="aside">{n.reason}</span></a></li>{/each}</ul>
			{/if}
		</div>
	</div>
</div>
