<script lang="ts">
	// The reception hall, as a picture: the rain runs, the clocks keep the visitor's time and the reels turn while anything plays.
	// Nothing in it is a control; the page below it has the links.
	import { onMount } from 'svelte';
	import { player } from '#lib/player.svelte.ts';
	import { ui } from '#lib/ui.svelte.ts';
	let hatch: HTMLDivElement, hall: HTMLDivElement, clockA: HTMLCanvasElement, clockB: HTMLCanvasElement;
	const on = $derived(player.playing);

	onMount(() => {
		// whole device pixels per art pixel, cropped around the part that matters
		function fit() {
			const dpr = window.devicePixelRatio || 1, vh = window.innerHeight, wide = window.matchMedia('(min-width: 760px)').matches;
			const room = wide ? Math.min(vh * 0.6, 620) : vh * 0.42;
			for (const sc of [hatch, hall]) {
				if (getComputedStyle(sc).display === 'none') continue;
				const W = sc.clientWidth, aw = +sc.dataset.w!, ah = +sc.dataset.h!, band = +sc.dataset.band!;
				let k = Math.max(1, Math.ceil((W * dpr) / aw - 0.001));
				const fits = (n: number) => (aw - (W * dpr) / n) / aw <= 0.14 && (band * n) / dpr <= room;
				while (k > 1 && !fits(k) && (aw * (k - 1)) / dpr >= W * 0.72) k--;
				const s = k / dpr, iw = aw * s, ih = ah * s, H = Math.min(ih, Math.max(room, band * s));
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
		<i class="layer clerk" style="--x:62;--y:112;--w:60;--h:60;--n:3"></i>
		<i class="layer reels" style="--x:144;--y:145;--w:48;--h:26;--n:4"></i>
		<i class="layer rain" style="--x:200;--y:4;--w:16;--h:282;--n:6"></i>
		<canvas class="clock px" bind:this={clockA} width="32" height="32" style="--x:38.5;--y:19.5;--w:32;--h:32" data-hour="7" data-minute="11" data-second="12" aria-hidden="true"></canvas>
		<span class="sign px" style="--x:88;--y:30;--w:86;--h:24" aria-hidden="true">Enquiries</span>
	</div>
</div>
<div class={["scene", "scene-desk", { playing: on }]} bind:this={hall} data-w="480" data-h="270" data-band="150" data-fx="240" data-fy="132">
	<div class="inner" role="img" aria-label="A council reception hall at night. At the left, a long counter with a tape machine, folders, a bell and a green lamp; a white jewellery display bust stands behind it in place of a clerk. In the middle, a cork noticeboard, a wall clock, a lift and an open door to the basement stairs. At the right, rain on a wired-glass window above a radiator, a photocopier and a rubber plant.">
		<i class="layer clerk" style="--x:10;--y:86;--w:48;--h:58;--n:3"></i>
		<i class="layer reels" style="--x:9;--y:144;--w:40;--h:26;--n:4"></i>
		<i class="layer rain" style="--x:390;--y:58;--w:90;--h:106;--n:6"></i>
		<canvas class="clock px" bind:this={clockB} width="20" height="20" style="--x:241.5;--y:66.5;--w:20;--h:20" data-hour="4" data-minute="6" aria-hidden="true"></canvas>
	</div>
</div>
