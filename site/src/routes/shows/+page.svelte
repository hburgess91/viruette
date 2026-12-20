<script lang="ts">let { data } = $props();</script>
<svelte:head><title>Shows / Viruette</title><meta name="description" content="Viruette live dates, announced and past." /></svelte:head>
<div class="page">
	<p class="crumb"><a href="/">Front desk</a> / Transport</p>
	<h1 class="title">Shows</h1>
	<h2 class="label">Announced</h2>
	{#if data.coming.length}
		<ul class="ledger">
			{#each data.coming as s}
				<li><div class="line">
					<a class="name" href={s.href} style="color:inherit;text-decoration:none">{s.when}<br /><small>{s.venue}{s.place ? `, ${s.place}` : ''}</small></a>
					<span class="aside">{s.status}</span>
					{#if s.tickets}<a class="btn lamp" href={s.tickets} rel="noopener">Tickets</a>{/if}
				</div></li>
			{/each}
		</ul>
	{:else}<p class="unavailable">None announced.</p>{/if}
	{#if data.past.length}
		<h2 class="label">Past</h2>
		<ul class="ledger">
			{#each data.past as s}<li><a class="line two" href={s.href}><span class="name">{s.when}<br /><small>{s.venue}{s.place ? `, ${s.place}` : ''}</small></span><span class="aside">{s.status}</span></a></li>{/each}
		</ul>
	{/if}
</div>
