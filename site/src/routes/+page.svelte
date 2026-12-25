<script lang="ts">
	import { merchUrl, ldJson } from '#lib/format.ts';
	import { BAND, bandLd } from '#lib/band.ts';
	import { live } from '#lib/live.svelte.ts';
	import Icon from '#lib/components/Icon.svelte';
	import Hero from '#lib/components/Hero.svelte';
	import Elsewhere from '#lib/components/Elsewhere.svelte';
	import MailingList from '#lib/components/MailingList.svelte';
	import { keyName } from '#lib/keys.ts';
	import { onMount } from 'svelte';
	let { data } = $props();
	// built pages are static: a show whose day has gone stops showing without waiting for the next build
	let today = $state('');
	onMount(() => { const d = new Date(); today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
	const next = $derived(data.next && (!today || data.next.date >= today) ? data.next : null);
	const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
	const merch = $derived(merchUrl(data.social));
	const nextDate = $derived(next?.date ?? live.shows[0]?.date ?? '');
	const nextShort = $derived(/^\d{4}-\d{2}-\d{2}$/.test(nextDate) ? `${+nextDate.slice(8)} ${MON[+nextDate.slice(5, 7) - 1]}` : '');

</script>
<svelte:head>
	<title>Viruette / Indie art rock band from Boston, MA</title>
	<meta name="description" content="Viruette is an indie art rock band from Boston, MA. Listen to the records, and find shows, demos, lyrics, videos and press." />
	{@html ldJson({ '@context': 'https://schema.org', ...bandLd(data.origin, { logo: data.origin + '/art/logo/logo.png',
		...(data.contact ? { email: data.contact } : {}), ...(data.bio ? { description: data.bio } : {}), sameAs: [...data.social.map((l) => l.url), ...BAND.databases.map((d) => d.url)],
		album: data.albums.map((a) => ({ '@type': 'MusicAlbum', name: a.title, url: data.origin + a.href, datePublished: a.date })) }) })}
</svelte:head>

<section class="home-screen" aria-labelledby="h-name">
	<div class="home-brand">
		<h1 id="h-name" class="home-name"><span class="vh">Viruette</span><span class="logo-wave" aria-hidden="true" style:view-transition-name="vt-logo"></span></h1>
		<p class="home-tag">{BAND.tagline.replace(/, (\S+)$/, ',\u00a0$1')}</p>
		{#each data.nav.filter((n) => n.lead) as n}<a class="plate plate-lead home-listen" href={n.href} style:view-transition-name={keyName(n.href)}><Icon />{n.text}</a>{/each}
		{#each data.nav.filter((n) => n.second) as n}<a class="plate home-demos" href={n.href} style:view-transition-name={keyName(n.href)}>{n.long}</a>{/each}
		<Elsewhere links={data.social} />
		<p class="home-extras"><button type="button" class="btn" popovertarget="list-card"><img src="/art/social/list.png" alt="" width="15" height="16" /> Mailing list</button>{#if merch}<a class="btn" href={merch} target="_blank" rel="noopener" data-ga="merch_click">Merch</a>{/if}</p>
		{#if data.contact}<p class="home-contact"><span>Press and booking</span><a href="mailto:{data.contact}">{data.contact}</a></p>{/if}
	</div>
	<div class="home-picture">
		<Hero cell weather heads={["lacuna", "meridian", "bald", "m1", "m2", "m3"].map((k) => `/art/hero/head_${k}.png`)} src="/art/hero/bust.png" flash="/art/hero/bust_flash.png" rain="/art/hero/bust_rain.png" stormFlash="/art/hero/bust_storm_flash.png" scenes={{ snow: "/art/hero/bust_snow.png", clear: "/art/hero/bust_clear.png", dawn: "/art/hero/bust_dawn.png" }} w={212} h={308}
			alt="A white jewellery display bust, cut off above the nose, with a spike earring and a skull pendant, on a wooden plinth before an arched window. Rain runs down the glass; the city is lit behind it." />
	</div>
	<div class="home-side">
		<nav class="plates home-plates" aria-label="Main">
			{#each data.nav.filter((n) => !n.lead && !n.second) as n}<a class="plate" href={n.href} style:view-transition-name={keyName(n.href)}>{n.text}{#if n.href === '/shows'}{#if nextShort}<span class="plate-tag"><span class="vh">, next show </span>{nextShort}</span>{:else}<span class="plate-tag quiet"><span class="vh">, next show </span>TBA</span>{/if}{/if}</a>{/each}
		</nav>
	</div>
</section>
<div id="list-card" class="list-card card" popover>
	<MailingList />
	<button type="button" class="list-close" popovertarget="list-card" popovertargetaction="hide"><span class="vh">Close</span><span aria-hidden="true">×</span></button>
</div>
