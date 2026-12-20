<script lang="ts">
	import { player, type Item } from '#lib/player.svelte.ts';
	import Icon from './Icon.svelte';
	let { item, at = 0, label }: { item: Item; at?: number; label?: string } = $props();
	const on = $derived(player.is(item.uid) && player.playing);
	function press() { if (player.is(item.uid)) player.toggle(); else player.playNow(item, at); }
</script>
<button type="button" class="key fit fit-key" aria-pressed={on} onclick={press}>
	<Icon playing={on} />
	<span class="key-text"><span class="key-verb">{on ? 'Pause' : 'Play'}</span><span class="key-title">{label ?? item.title}</span></span>
</button>
