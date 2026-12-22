<script lang="ts">
	import { onMount } from 'svelte';
	import Credits from '#lib/components/Credits.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import PlayKey from '#lib/components/PlayKey.svelte';
	import { clock, srcsetOf } from '#lib/format.ts';
	import { player } from '#lib/player.svelte.ts';
	let { data } = $props();
	let cue = $state(0), shared = $state('');
	const mine = $derived(!!data.play && player.is(data.play.uid));
	const at = $derived(mine ? player.time : cue);
	const length = $derived((mine && player.duration) || data.play?.durationS || 0);

	// a link to a moment opens paused at that moment and leaves anything already playing alone
	onMount(() => {
		const read = (jump: boolean) => { const m = /^#t=(\d+(?:\.\d+)?)$/.exec(location.hash); if (!m || !data.play || +m[1] >= data.play.durationS) return; cue = +m[1]; if (jump && mine) player.seek(cue); };
		const changed = () => read(true);
		read(false); window.addEventListener('hashchange', changed);
		return () => window.removeEventListener('hashchange', changed);
	});
	function seek(e: MouseEvent) {
		if (!data.play) return;
		const box = (e.currentTarget as HTMLElement).getBoundingClientRect(), t = Math.max(0, Math.min(1, (e.clientX - box.left) / box.width)) * data.play.durationS;
		if (mine) player.seek(t); else player.playNow(data.play, t);
	}
	async function share() {
		const url = `${location.origin}/recordings/${data.uid}#t=${Math.floor(at)}`;
		try { await navigator.clipboard.writeText(url); shared = `Link to ${clock(at)} copied.`; } catch { shared = url; }
	}
</script>
<svelte:head><title>{data.title}, recording / Viruette</title><meta name="description" content="{data.title}. {data.facts.join(', ')}." /></svelte:head>
<div class="page">
	<p class="crumb"><a href="/">Home</a> / {#if data.issued}<a href="/music">Music</a>{:else}<a href="/cutting-room">Demos</a>{/if}</p>
	<h1 class="title">{data.title}</h1>
	<p class="facts">{#each data.facts as f}<span>{f}</span>{/each}{#if data.fixture}<span class="fx">Development fixture</span>{/if}</p>

	<div class="grid2">
		<div style="display:grid;gap:calc(8 * var(--t))">
			{#if data.play}
				<div class="deck">
					<PlayKey item={data.play} at={cue} label={cue && !mine ? `From ${clock(cue)}` : data.title} />
					{#if data.peaks.length}
						<button type="button" class="wave" onclick={seek} aria-label="Waveform. Press to play from that point.">
							{#each data.peaks as p, i}<i class={{ done: length > 0 && (i + 1) / data.peaks.length <= at / length, cue: !mine && cue > 0 && Math.floor((cue / length) * data.peaks.length) === i }} style:height="{Math.max(6, p)}%"></i>{/each}
						</button>
					{/if}
					<div class="deck-time"><span>{clock(at)}</span><span>{clock(length)}</span></div>
					<div class="btns">
						<button type="button" class="btn" onclick={() => player.playNext(data.play!)}>Play next</button>
						<button type="button" class="btn" onclick={() => player.add(data.play!)}>Add to queue</button>
						<button type="button" class="btn" onclick={share}>Share this moment</button>
						{#if data.downloadOk}<a class="btn" href={data.play.url} download>Download</a>{/if}
					</div>
					{#if shared}<p class="unavailable" role="status">{shared}</p>{/if}
				</div>
			{:else}
				{#if data.elsewhere.length}<div class="btns">{#each data.elsewhere as l}<a class="btn lamp" href={l.url} rel="noopener">Listen on {l.text}</a>{/each}</div>
				{:else}<p class="unavailable">This recording is listed but cannot be played here.</p>{/if}
			{/if}

			{#each data.compare as c}
				<div class="paper">
					<span class="ref">Compare / {c.label}</span>
					<p>The same passage in two recordings. Each starts at its own mark.</p>
					<div class="btns">
						<button type="button" class="btn lamp" onclick={() => player.playNow(data.play!, c.here)}><Icon /> This one, {clock(c.here)}</button>
						<button type="button" class="btn lamp" onclick={() => player.playNow(c.other, c.there)}><Icon /> {c.other.title}, {clock(c.there)}</button>
					</div>
					<p><a href={c.other.href}>{c.other.title}</a> ({c.otherFacts})</p>
				</div>
			{/each}

			{#each data.words as v}
				<div class="paper sheet" lang={v.lang} id="words"><span class="ref">Words{data.words.length > 1 ? ` / ${v.title}` : ''}</span><p class="lyrics">{v.body}</p>{#if v.more}<p><a href={v.more}>Other versions</a></p>{/if}</div>
			{/each}
			{#each data.notes as n}
				<div class="paper">
					<span class="ref">{n.kind} / {n.by}</span>
					<p>{n.body}</p>
					{#if n.at != null && data.play}<div class="btns"><button type="button" class="btn" onclick={() => player.playNow(data.play!, n.at!)}><Icon /> Play from {clock(n.at)}</button></div>{/if}
				</div>
			{/each}
			{#if data.story}<div class="paper"><p>{data.story}</p></div>{/if}
		</div>

		<div style="display:grid;gap:calc(8 * var(--t))">
			{#if data.art}<figure class="picture sleeve"><img src={data.art.thumb} srcset={srcsetOf(data.art)} sizes="(max-width: 759px) 90vw, 480px" width={data.art.width} height={data.art.height} alt={data.art.alt} />{#if data.art.credit}<figcaption><small>{data.art.credit}</small></figcaption>{/if}</figure>{/if}
			{#if data.songs.length || data.releases.length}
				<ul class="ledger">
					{#each data.songs as s}<li><a class="line two" href={s.href}><span class="name">{s.title}</span><span class="aside">Song</span></a></li>{/each}
					{#each data.releases as r}<li><a class="line two" href={r.href}><span class="name">{r.title}</span><span class="aside">Track {r.n}</span></a></li>{/each}
				</ul>
			{/if}
			<Credits groups={data.credits} />
			{#each data.objects as o}
				<a class="card" href={o.href}>
					<span class="card-ref">Object / {o.kind}</span>
					{#if o.pic}<img src={o.pic.url} width={o.pic.width} height={o.pic.height} alt={o.pic.alt} loading="lazy" style="width:100%;height:auto;display:block" />{/if}
					<strong>{o.title}</strong>
				</a>
			{/each}
			{#if data.next.length}
				<h2 class="label"><small>Next</small></h2>
				<ul class="ledger">{#each data.next as n}<li><a class="line stack" href={n.href}><span class="name">{n.label}</span><span class="aside">{n.reason}</span></a></li>{/each}</ul>
			{/if}
		</div>
	</div>
</div>
