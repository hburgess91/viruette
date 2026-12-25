<script lang="ts">
	// The question a visitor must answer before the Meta pixel may do anything. This file holds no wording: the owner
	// approves every word, and the approved words arrive at build time (see +layout.server.ts). Without them this
	// renders nothing, nobody can say yes, and the pixel stays silent.
	// A thin strip along the bottom of song pages only (the pixel does nothing anywhere else). It covers none of the
	// ways to listen, both answers are the same size, and tapping Spotify without answering is simply not counted.
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { consent, type Consent } from '#lib/consent.ts';
	import { SONG_PATH } from '#lib/ad.svelte.ts';
	let { words }: { words: { ask: string; yes: string; no: string; again: string | null } } = $props();
	let answer = $state<Consent | null>(null);
	const id = $props.id();
	const song = $derived(SONG_PATH.test(page.url.pathname));
	onMount(() => {
		consent.load(); answer = consent.state;
		return consent.onChange((now) => { answer = now; document.documentElement.classList.toggle('consent-done', now !== 'pending'); });
	});
</script>
{#if song && answer === 'pending'}
	<div class="consent" role="region" aria-labelledby="ask-{id}">
		<p id="ask-{id}">{words.ask}</p>
		<button type="button" class="btn" onclick={() => consent.grant()}>{words.yes}</button>
		<button type="button" class="btn" onclick={() => consent.deny()}>{words.no}</button>
	</div>
{:else if song && answer && words.again && (!consent.free || answer === 'denied')}
	<p class="consent-again"><button type="button" onclick={() => consent.reset()}>{words.again}</button></p>
{/if}
