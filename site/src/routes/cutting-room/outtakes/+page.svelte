<script lang="ts">
	// This shelf now lives on the one Demos page; old links land there.
	import { onMount } from 'svelte';
	onMount(() => location.replace('/cutting-room' + location.hash));
</script>
<svelte:head><title>Demos / Viruette</title><meta http-equiv="refresh" content="0; url=/cutting-room" /><meta name="robots" content="noindex" /><meta name="description" content="Viruette demos, now on one page." /></svelte:head>
<div class="page"><p><a class="link" href="/cutting-room">The demos are on one page now.</a></p></div>
