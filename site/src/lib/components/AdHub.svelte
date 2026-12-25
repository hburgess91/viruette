<script lang="ts">
	// The six ways on from a song page reached from an advert, in the order the band wants them tried: the song on
	// Spotify (the lit key, full width), the band on Instagram, then the song's video, Apple Music and Bandcamp, with
	// the mailing list straight after. The addresses come from the archive (adHub in lib/server/archive.ts).
	// The block is in every song page's file but shows only in the advert view (lib/ad.svelte.ts).
	// The mailing-list form is the site's one form: in the advert view the footer gives it up and it appears here.
	import MailingList from './MailingList.svelte';
	import { ad } from '#lib/ad.svelte.ts';
	interface Way { service: string; text: string; url: string; exact: string; name: string | null }
	let { links }: { links: Way[] } = $props();
	const first = $derived(links[0]), second = $derived(links[1]), rest = $derived(links.slice(2));
</script>
{#snippet way(l: Way, cls: string)}
	<a class={cls} href={l.url} target="_blank" rel="noopener" aria-label={l.name} data-spotify-track={l.service === 'spotify' && l.exact === 'track' ? '' : undefined} data-ga="{l.service.replace('-', '_')}_click" data-ga-to={l.exact}><img src="/art/social/{l.service}.png" alt="" width="15" height="16" />{l.text}</a>
{/snippet}
<div class="ad-hub">
	{@render way(first, 'plate plate-lead hub-main')}
	{#if second}{@render way(second, 'btn hub-second')}{/if}
	{#if rest.length}<p class="hub-rest">{#each rest as l}{@render way(l, 'btn hub-tile')}{/each}</p>{/if}
	<div class="hub-list">{#if ad.on}<MailingList compact />{/if}</div>
</div>
