<script lang="ts">
	// The reception hall. Every object in it is an ordinary link or button with a visible label.
	import { onMount } from 'svelte';
	import { player, type Item } from '#lib/player.svelte.ts';
	import { ui } from '#lib/ui.svelte.ts';
	let { featured }: { featured: Item | null } = $props();
	const REST = 'Please ring for attention.';
	let say = $state(REST), clerk = $state(0), busy = false, timer = 0;
	let hatch: HTMLDivElement, hall: HTMLDivElement, clockA: HTMLCanvasElement, clockB: HTMLCanvasElement;
	const on = $derived(!!featured && player.is(featured.uid) && player.playing);

	function setSay(text: string, hold = 0) { say = text; clearTimeout(timer); if (hold) timer = window.setTimeout(() => (say = REST), hold); }
	const point = (text: string) => ({ onpointerenter: (e: PointerEvent) => { if (e.pointerType === 'mouse') setSay(text); }, onpointerleave: () => setSay(REST), onfocus: () => setSay(text), onblur: () => setSay(REST) });
	function bell() {
		setSay('Ding.', 2600); if (busy) return; busy = true;
		for (const [f, at] of ui.still ? [[0, 0]] : [[1, 0], [2, 200], [1, 2000], [0, 2200]]) setTimeout(() => (clerk = f), at);
		setTimeout(() => (busy = false), 2300);
	}
	function play() { if (!featured) return; if (player.is(featured.uid)) player.toggle(); else player.playNow(featured); }

	onMount(() => {
		// whole device pixels per art pixel, cropped around the part that matters
		function fit() {
			const dpr = window.devicePixelRatio || 1, vh = window.innerHeight, wide = window.matchMedia('(min-width: 760px)').matches;
			const top = (hatch.offsetParent ? hatch : hall).getBoundingClientRect().top + window.scrollY;
			const sentence = document.querySelector<HTMLElement>('.sentence')!.offsetHeight, desk = document.querySelector<HTMLElement>('.desk')!;
			const key = desk.querySelector<HTMLElement>('.key, .row')!.offsetHeight;
			const room = Math.max(wide ? 240 : 190, vh - top - sentence - (wide ? desk.offsetHeight : key + 30));
			for (const sc of [hatch, hall]) {
				if (getComputedStyle(sc).display === 'none') continue;
				const W = sc.clientWidth, aw = +sc.dataset.w!, ah = +sc.dataset.h!, band = +sc.dataset.band!;
				let k = Math.max(1, Math.ceil((W * dpr) / aw - 0.001));
				const fits = (n: number) => (aw - (W * dpr) / n) / aw <= 0.14 && (band * n) / dpr <= room;
				while (k > 1 && !fits(k) && (aw * (k - 1)) / dpr >= W * 0.72) k--;
				const s = k / dpr, iw = aw * s, ih = ah * s, H = Math.min(ih, room, Math.max(band * s, vh - top - sentence - desk.offsetHeight));
				const snap = (v: number) => Math.round(v * dpr) / dpr;
				const ox = iw <= W ? (W - iw) / 2 : Math.min(0, Math.max(W - iw, W / 2 - +sc.dataset.fx! * s));
				const oy = ih <= H ? 0 : Math.min(0, Math.max(H - ih, H / 2 - +sc.dataset.fy! * s));
				sc.style.setProperty('--s', `${s}px`); sc.style.height = `${snap(H)}px`; sc.style.maxHeight = 'none'; sc.classList.add('fitted');
				(sc.firstElementChild as HTMLElement).style.transform = `translate(${snap(ox)}px, ${snap(oy)}px)`;
			}
		}
		// the clocks keep the visitor's own time
		function line(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number) {
			x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
			const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
			for (;;) { ctx.fillRect(x0, y0, 1, 1); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
		}
		function tick() {
			const now = new Date(), h = now.getHours() % 12, m = now.getMinutes(), sec = now.getSeconds();
			for (const c of [clockA, clockB]) {
				const ctx = c.getContext('2d')!, n = c.width, mid = (n - 1) / 2;
				const hand = (turn: number, len: number) => line(ctx, mid, mid, mid + Math.sin(turn * 2 * Math.PI) * len, mid - Math.cos(turn * 2 * Math.PI) * len);
				ctx.clearRect(0, 0, n, n);
				if (c.dataset.second && !ui.still) { ctx.fillStyle = '#A63D2D'; hand(sec / 60, +c.dataset.second); }
				ctx.fillStyle = '#152E30'; hand((h + m / 60) / 12, +c.dataset.hour!); hand(m / 60, +c.dataset.minute!);
				ctx.fillRect(Math.floor(mid), Math.floor(mid), 2, 2);
			}
		}
		fit(); tick();
		const iv = setInterval(tick, 1000);
		window.addEventListener('resize', fit); document.fonts?.ready.then(fit);
		return () => { clearInterval(iv); window.removeEventListener('resize', fit); };
	});
</script>

<div class={["scene", "scene-hatch", { playing: on }]} bind:this={hatch} data-w="216" data-h="288" data-band="180" data-fx="118" data-fy="109">
	<div class="inner" role="img" aria-label="A council enquiry hatch at night. Behind the glass, where a clerk would sit, stands a white jewellery display bust with a spike earring and a skull pendant. On the counter: a green lamp, a brass bell, a stack of folders and a reel-to-reel tape machine. Rain runs down the window at the right.">
		<i class="layer clerk" data-f={clerk} style="--x:62;--y:112;--w:60;--h:60;--n:3"></i>
		<i class="layer reels" style="--x:144;--y:145;--w:48;--h:26;--n:4"></i>
		<i class="layer rain" style="--x:200;--y:4;--w:16;--h:282;--n:6"></i>
		<canvas class="clock px" bind:this={clockA} width="32" height="32" style="--x:38.5;--y:19.5;--w:32;--h:32" data-hour="7" data-minute="11" data-second="12" aria-hidden="true"></canvas>
		<span class="sign px" style="--x:88;--y:30;--w:86;--h:24" aria-hidden="true">Enquiries</span>
		{#if featured}<button type="button" class="spot px" style="--x:144;--y:140;--w:50;--h:54" onclick={play} {...point('Use tape machine')}><span class="tag tag-key fit fit-holder">{on ? 'Pause' : 'Play'}</span></button>{/if}
		<a class="spot px" href="/music" style="--x:104;--y:166;--w:40;--h:28" {...point('Open file')}><span class="tag fit fit-plate">Records</span></a>
		<button type="button" class="spot px" style="--x:44;--y:170;--w:24;--h:24" onclick={bell} {...point('Ring bell')}><span class="tag fit fit-plate">Bell</span></button>
	</div>
</div>
<div class={["scene", "scene-desk", { playing: on }]} bind:this={hall} data-w="480" data-h="270" data-band="150" data-fx="240" data-fy="132">
	<div class="inner" role="img" aria-label="A council reception hall at night. At the left, a long counter with a tape machine, folders, a bell and a green lamp; a white jewellery display bust stands behind it in place of a clerk. In the middle, a cork noticeboard, a wall clock, a lift and an open door to the basement stairs. At the right, rain on a wired-glass window above a radiator, a photocopier and a rubber plant.">
		<i class="layer clerk" data-f={clerk} style="--x:10;--y:86;--w:48;--h:58;--n:3"></i>
		<i class="layer reels" style="--x:9;--y:144;--w:40;--h:26;--n:4"></i>
		<i class="layer rain" style="--x:390;--y:58;--w:90;--h:106;--n:6"></i>
		<canvas class="clock px" bind:this={clockB} width="20" height="20" style="--x:241.5;--y:66.5;--w:20;--h:20" data-hour="4" data-minute="6" aria-hidden="true"></canvas>
		{#if featured}<button type="button" class="spot px" style="--x:4;--y:140;--w:48;--h:58" onclick={play} {...point('Use tape machine')}><span class="tag tag-key tag-mid fit fit-holder">{on ? 'Pause' : 'Play'}</span></button>{/if}
		<button type="button" class="spot px" style="--x:106;--y:146;--w:26;--h:26" onclick={bell} {...point('Ring bell')}><span class="tag tag-low fit fit-plate">Bell</span></button>
		<a class="spot px" href="/epk" style="--x:62;--y:86;--w:78;--h:58" {...point('Ask at hatch')}><span class="tag fit fit-plate">Press / booking</span></a>
		<a class="spot px" href="/shows" style="--x:156;--y:97;--w:64;--h:50" {...point('Read noticeboard')}><span class="tag fit fit-plate">Shows</span></a>
		<a class="spot px" href="/directory" style="--x:226;--y:94;--w:54;--h:108" {...point('Call lift')}><span class="tag fit fit-plate">Directory</span></a>
		<a class="spot px" href="/cutting-room" style="--x:294;--y:86;--w:60;--h:114" {...point('Take stairs down')}><span class="tag fit fit-plate">Basement</span></a>
	</div>
</div>
<p class="sentence fit fit-plate" role="status" aria-live="polite">{say}</p>
