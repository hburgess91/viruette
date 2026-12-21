<script lang="ts">
	// The band's mailing list. Without a script the form still posts and the page comes back with ?list=thanks.
	import { page } from '$app/state';
	let { compact = false }: { compact?: boolean } = $props();
	let state = $state<'idle' | 'sending' | 'thanks' | 'check' | 'down'>('idle');
	$effect(() => { const q = page.url.searchParams.get('list'); if (q === 'thanks' || q === 'check') state = q; });
	async function send(e: SubmitEvent) {
		e.preventDefault();
		const form = e.currentTarget as HTMLFormElement;
		state = 'sending';
		try {
			const r = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
			state = r.ok ? 'thanks' : r.status === 400 ? 'check' : 'down';
			if (r.ok) form.reset();
		} catch { state = 'down'; }
	}
	const uid = $props.id();
	const id = `list-${uid}`;
</script>
<form class={['list', { compact }]} method="post" action="/__subscribe" onsubmit={send}>
	<label for={id}>Mailing list</label>
	<div class="list-row">
		<input id={id} name="email" type="email" inputmode="email" autocomplete="email" placeholder="your@email" required maxlength="254" />
		<button type="submit" class="plate key-s" disabled={state === 'sending'}>Sign up</button>
	</div>
	<p hidden><label>Leave this empty <input name="website" tabindex="-1" autocomplete="off" /></label></p>
	<input type="hidden" name="back" value={page.url.pathname} />
	<p class="list-note" role="status" aria-live="polite">{state === 'thanks' ? 'Thanks. You are on the list.' : state === 'check' ? 'That address did not look right.' : state === 'down' ? 'Could not sign up just now. Try again later.' : ''}</p>
</form>
