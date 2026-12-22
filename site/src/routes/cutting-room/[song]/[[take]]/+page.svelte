<script lang="ts">
	import { vtName } from '#lib/vt.ts';
	import TakeList from '#lib/components/TakeList.svelte';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	let { data } = $props();
	// old links: every song now lives in the Demos list, so this page sends the visitor there
	const to = $derived(`/cutting-room#song-${data.song.slug}`);
	onMount(() => { goto(to, { replaceState: true }); });
	const s = $derived(data.song);
	const theme = $derived(s.shelf === 'records' ? 'records' : s.shelf === 'outtakes' ? 'outtakes' : 'before');
</script>
<svelte:head>
	<meta http-equiv="refresh" content="0; url={to}" /><link rel="canonical" href={to} />
	<title>{s.title}{data.markedLabel ? `, ${data.markedLabel}` : ''} / The Cutting Room Floor / Viruette</title>
	<meta name="description" content="{s.title}: {s.count} demo recording{s.count === 1 ? '' : 's'} by Viruette." />
</svelte:head>
<div class="page room-floor">
	<p class="crumb"><a href="/">Home</a> / <a href="/cutting-room">Demos</a> / <a href={data.shelf.href}>{data.shelf.name}</a></p>
	<div class="song-head">
		{#if data.release?.art}<img src={data.release.art} alt="" width="480" height="480" style:view-transition-name={data.release.href ? vtName('cover', data.release.href.split('/').pop()!) : undefined} />{/if}
		<h1 class="title" style:view-transition-name={vtName('song', s.slug)}>{s.title}</h1>
		<p class="floor-count">
			{#if s.fixture}Development fixture{' / '}{/if}
			{#if data.release}{data.release.single ? 'Single' : `On ${data.release.title}`}{#if data.release.year}, {data.release.year}{/if}{#if s.no && !data.release.single}{' / '}track {s.no}{/if}
			{:else if data.era}{data.era}{#if s.provisional}{' / '}<span class="pencil">filed here provisionally</span>{/if}
			{:else}Before Viruette{/if}
		</p>
	</div>
	<section class="shelf {theme}" aria-label="Recordings">
		<div class="songs single"><TakeList song={s} full marked={data.marked} /></div>
	</section>
	{#if s.finished || s.words || data.alsoBefore}
		<p class="btns">
			{#if s.finished}<a class="btn" href={s.finished}>The finished recording</a>{/if}
			{#if s.words}<a class="btn" href={s.words}>Words</a>{/if}
			{#if data.alsoBefore}<a class="btn" href={data.alsoBefore}>Before Viruette</a>{/if}
		</p>
	{/if}
</div>
