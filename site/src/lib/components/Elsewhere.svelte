<script lang="ts">
	// The band's pages on other sites: small pixel marks, cream at rest, amber when pointed at.
	// They open in a new tab so whatever is playing here keeps playing.
	let { links, label = 'Viruette elsewhere' }: { links: { service: string; text: string; url: string }[]; label?: string } = $props();
</script>
{#if links.length}<ul class="elsewhere" aria-label={label}>
	{#each links as l}<li><a href={l.url} target="_blank" rel="noopener" title={l.text}><span class="vh">Viruette on {l.text}</span>
		<img src="/art/social/{l.service}.png" alt="" width="15" height="16" /><img class="lit" src="/art/social/{l.service}_lit.png" alt="" width="15" height="16" /></a></li>{/each}
</ul>{/if}
