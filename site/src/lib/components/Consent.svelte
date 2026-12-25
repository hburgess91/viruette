<script lang="ts">
	// The question a visitor in the UK or the EU must answer before the site's tracking may do anything (everyone else is
	// not asked: lib/consent.ts). This file holds no wording: the owner approves every word, and the approved words arrive
	// at build time (see +layout.server.ts). Without them this renders nothing, nobody can say yes, and nothing is sent.
	// A thin strip along the bottom. It covers none of the ways to listen, the answers are the same size, and carrying on
	// without answering simply means nothing is counted. There are two purposes, analytics and marketing: Yes and No answer
	// for both, and where both are switched on a visitor can choose one without the other. The link that reopens the
	// question stands at the foot of every page but the home page, which is one fixed screen with no foot.
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { consent, analyticsConsent } from '#lib/consent.ts';
	import { SONG_PATH } from '#lib/ad.svelte.ts';
	interface Words { ask: string; yes: string; no: string; again: string | null; choose: string | null; analytics: string | null; marketing: string | null; save: string | null }
	let { words, marketing, analytics }: { words: Words; marketing: boolean; analytics: boolean } = $props();
	let pending = $state<boolean | null>(null), denied = $state(false), choosing = $state(false), a = $state(false), m = $state(false);
	let strip: HTMLElement | undefined = $state();
	const id = $props.id();
	const asked = () => [...(analytics ? [analyticsConsent] : []), ...(marketing ? [consent] : [])];
	// analytics covers every page; the pixel by itself acts only on song pages
	const here = $derived(analytics || SONG_PATH.test(page.url.pathname));
	const canChoose = $derived(analytics && marketing && !!(words.choose && words.analytics && words.marketing && words.save));
	function read() {
		pending = asked().some((c) => c.state === 'pending'); denied = asked().some((c) => c.state === 'denied');
		document.documentElement.classList.toggle('consent-done', !pending);
	}
	onMount(() => { asked().forEach((c) => c.load()); read(); const off = asked().map((c) => c.onChange(read)); return () => off.forEach((f) => f()); });
	// the page keeps exactly the strip's height free beneath itself, so the strip never covers anything
	$effect(() => { const el = strip; if (!el) { document.documentElement.style.removeProperty('--consent-h'); return; }
		const fit = () => document.documentElement.style.setProperty('--consent-h', `${el.offsetHeight}px`); fit();
		const ro = new ResizeObserver(fit); ro.observe(el); return () => ro.disconnect(); });
	const all = (yes: boolean) => { choosing = false; asked().forEach((c) => (yes ? c.grant() : c.deny())); };
	const save = () => { choosing = false; if (a) analyticsConsent.grant(); else analyticsConsent.deny(); if (m) consent.grant(); else consent.deny(); };
</script>
{#if here && pending}
	<div class="consent" role="region" aria-labelledby="ask-{id}" bind:this={strip}>
		<p id="ask-{id}">{words.ask}</p>
		{#if choosing}
			<label class="consent-pick"><input type="checkbox" bind:checked={a} /> {words.analytics}</label>
			<label class="consent-pick"><input type="checkbox" bind:checked={m} /> {words.marketing}</label>
			<button type="button" class="btn" onclick={save}>{words.save}</button>
		{:else}
			<button type="button" class="btn" onclick={() => all(true)}>{words.yes}</button>
			<button type="button" class="btn" onclick={() => all(false)}>{words.no}</button>
			{#if canChoose}<button type="button" class="consent-more" onclick={() => (choosing = true)}>{words.choose}</button>{/if}
		{/if}
	</div>
{:else if here && pending === false && words.again && page.url.pathname !== '/' && (!consent.free || denied)}
	<p class="consent-again"><button type="button" onclick={() => asked().forEach((c) => c.reset())}>{words.again}</button></p>
{/if}
