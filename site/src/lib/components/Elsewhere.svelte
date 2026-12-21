<script lang="ts">
	// The band's pages on other sites: small pixel marks in each service's own colours.
	// They open in a new tab so whatever is playing here keeps playing.
	// list: the id of a popover holding the mailing-list form; when given, an envelope at the end of the row opens it
	let { links, label = 'Viruette elsewhere', list = '' }: { links: { service: string; text: string; url: string }[]; label?: string; list?: string } = $props();
</script>
{#if links.length}<ul class="elsewhere" aria-label={label}>
	{#each links as l}<li><a href={l.url} target="_blank" rel="noopener" title={l.text}><span class="vh">Viruette on {l.text}</span>
		<img src="/art/social/{l.service}.png" alt="" width="15" height="16" /></a></li>{/each}
	{#if list}<li><button type="button" popovertarget={list} title="Mailing list"><span class="vh">Join the mailing list</span>
		<img src="/art/social/list.png" alt="" width="15" height="16" /></button></li>{/if}
</ul>{/if}
