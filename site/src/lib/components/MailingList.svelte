<script lang="ts">
	// The band's mailing list is their Substack. The form posts the address straight to Substack, the way Substack's own
	// embedded form does, and Substack's page opens in a new tab to say a confirmation email is on its way
	// (a new tab, so whatever is playing here keeps playing). The site itself keeps no addresses.
	const SUBSTACK = 'https://viruette.substack.com';
	let { compact = false }: { compact?: boolean } = $props();
	let sent = $state(false);
	const uid = $props.id();
	const id = `list-${uid}`;
</script>
<form class={['list', { compact }]} method="post" action="{SUBSTACK}/api/v1/free?nojs=true" target="_blank" onsubmit={() => (sent = true)}>
	<label for={id}>Mailing list</label>
	<p class="list-why">First to hear about new shows, releases and demos.</p>
	<div class="list-row">
		<input id={id} name="email" type="email" inputmode="email" autocomplete="email" placeholder="your@email" required maxlength="254" />
		<button type="submit" class="plate key-s">Sign up</button>
	</div>
	<input type="hidden" name="source" value="embed" />
	<p class="list-note" role="status" aria-live="polite">{#if sent}Substack will email you to confirm.{:else}Sent by <a href={SUBSTACK} target="_blank" rel="noopener">Substack</a>{/if}</p>
</form>
