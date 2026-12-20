<script lang="ts">
	let { playing = false }: { playing?: boolean } = $props();
</script>
<svg class="ico" viewBox="0 0 12 12" aria-hidden="true">
	{#if playing}<path d="M1 0h4v12H1zM7 0h4v12H7z" />{:else}<path d="M2 0h2v1h2v1h2v1h2v2h1v2h-1v2H8v1H6v1H4v1H2z" />{/if}
</svg>
<style>.ico { fill: currentColor; shape-rendering: crispEdges; }</style>
