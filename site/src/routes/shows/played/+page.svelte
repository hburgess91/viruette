<script lang="ts">
	let coarse = $state(false);
	$effect(() => { coarse = window.matchMedia('(pointer: coarse)').matches; });
	let { data } = $props();
	const n = $derived(data.cols.length);
	let tip: { text: string; x: number; y: number } | null = $state(null);
	const show = (e: PointerEvent | FocusEvent, text: string) => {
		const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
		tip = { text, x: r.left + r.width / 2, y: r.top };
	};
</script>
<svelte:head><title>Most played / Shows / Viruette</title><meta name="description" content="Which songs Viruette have played live, and how often." /></svelte:head>
<div class="page">
	<p class="crumb"><a href="/">Home</a> / <a href="/shows">Shows</a> / Most played</p>
	<h1 class="title">Most played</h1>
	<p class="meta">{n} setlists of {data.played} shows / {data.cols[0]?.year}–{data.cols.at(-1)?.year}</p>
	<div class="punch" style="--n:{n}" role="table" aria-label="Songs played live, by show">
		<div class="prow years" role="row" aria-hidden="true">
			<span></span><span></span>
			{#each data.years as y}<span class="yr" style="grid-column: span {y.span}"><span class="long">{y.year}</span><span class="short">’{y.year.slice(2)}</span></span>{/each}
		</div>
		{#each data.rows as r}
			<div class="prow" role="row">
				<span class="song" role="rowheader">{#if r.href}<a href={r.href}>{r.title}</a>{:else}{r.title}{/if}{#if r.cover}<small> / {r.cover}</small>{/if}</span>
				<span class="count" role="cell" aria-label="{r.on.length} shows">{r.on.length}</span>
				{#each data.cols as c, i}
					{#if r.on.includes(i) && coarse}<span class="hole on" role="cell" aria-label="{c.venue}, {c.when}"></span>
					{:else if r.on.includes(i)}
						<span class="cell" role="cell"><a class="hole on" href={c.href} aria-label="{r.title}, {c.venue}, {c.when}"
							onpointerenter={(e) => show(e, `${c.venue}, ${c.when}`)} onpointerleave={() => (tip = null)}
							onfocus={(e) => show(e, `${c.venue}, ${c.when}`)} onblur={() => (tip = null)}></a></span>
					{:else}<span class="hole" role="cell" aria-hidden="true"></span>{/if}
				{/each}
			</div>
		{/each}
	</div>
	{#if tip}<div class="ptip" style="left:{tip.x}px; top:{tip.y}px" aria-hidden="true">{tip.text}</div>{/if}
</div>
<style>
	.meta { margin: 0 0 calc(10 * var(--t)); font-family: var(--typed); color: var(--mist); text-transform: uppercase; letter-spacing: .04em; }
	.punch { display: grid; gap: 2px; padding: calc(6 * var(--t)); background: var(--night); border: 2px solid var(--petrol-2); box-shadow: inset 0 0 0 2px var(--night), 4px 4px 0 rgba(0,0,0,.35); max-width: 100%; width: fit-content; }
	.prow { display: grid; grid-template-columns: 13em 2.4em repeat(var(--n), 20px); gap: 4px; align-items: center; }
	.prow:not(.years) { min-height: 24px; }
	.song a { display: inline-flex; align-items: center; min-height: 24px; }
	.prow:not(.years):hover { background: rgba(241, 201, 103, .07); }
	.years { margin-bottom: 4px; }
	.cell { display: contents; }
	.yr .short { display: none; }
	.yr { font-family: var(--typed); font-size: .72rem; color: var(--rain); border-left: 2px solid var(--petrol-3); padding-left: 3px; white-space: nowrap; overflow: hidden; }
	.song { line-height: 1.15; font-family: var(--typed); font-size: .86rem; color: var(--paper); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding-right: 6px; }
	.song a { color: inherit; text-decoration: none; }
	.song a:hover, .song a:focus-visible { color: var(--lamp); }
	.song small { color: var(--rain); font-size: .72rem; }
	.count { line-height: 1.15; font-family: var(--typed); font-size: .86rem; color: var(--lamp); text-align: right; padding-right: 6px; }
	.hole { display: block; height: 20px; background: var(--petrol); box-shadow: inset 1px 1px 0 rgba(0,0,0,.45); }
	.hole.on { background: var(--lamp); box-shadow: inset -1px -1px 0 var(--lamp-dark), inset 1px 1px 0 var(--lamp-light); transition: transform .12s steps(2); }
	.hole.on:hover, .hole.on:focus-visible { transform: scale(1.5); outline: 2px solid var(--night); z-index: 2; position: relative; }
	.ptip { position: fixed; transform: translate(-50%, calc(-100% - 8px)); background: var(--paper); color: var(--ink); font-family: var(--typed); font-size: .8rem; padding: 3px 7px; border: 2px solid var(--ink); box-shadow: 3px 3px 0 rgba(0,0,0,.4); pointer-events: none; white-space: nowrap; z-index: 40; }
	@media (max-width: 640px) {
		.punch { padding: 4px; gap: 1px; width: auto; }
		.prow { grid-template-columns: 8.6em 1.6em repeat(var(--n), minmax(0, 1fr)); gap: 1px; }
		/* on a phone the squares are a picture to read, too small to aim at: the song name takes the tap, a full row tall */
		.song, .count { font-size: .8rem; }
		.prow:not(.years) { min-height: 28px; }
		.song a { display: flex; align-items: center; min-height: 28px; }
		.hole.on { pointer-events: none; }
		.song small { display: none; }
		.yr { font-size: .75rem; }
		.yr .long { display: none; } .yr .short { display: inline; }
		.hole { height: 14px; }
	}
</style>
