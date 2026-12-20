// Reception study. Everything here is an enhancement: the page reads and navigates without it.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let still = reduce.matches;

  // ---- whole device pixels per art pixel, cropped around the part that matters ----
  const scenes = $$('.scene');
  function fit() {
    const dpr = window.devicePixelRatio || 1;
    const vh = window.innerHeight;
    const wide = window.matchMedia('(min-width: 760px)').matches;
    // lettering and fittings sit on their own grid, also a whole number of device pixels
    root.style.setProperty('--t', `${(wide ? Math.max(1, Math.round(2 * dpr)) : Math.max(Math.ceil(dpr), Math.floor((window.innerWidth * dpr) / 232))) / dpr}px`);
    const above = $('.study-note').offsetHeight + $('.bar').offsetHeight + $('.sentence').offsetHeight;
    const desk = $('.desk').offsetHeight;
    // Wide: the whole desk band stays in view. Phone: the Play key always does; later rows may scroll.
    const room = Math.max(wide ? 240 : 190, vh - above - (wide ? desk : $('.desk .key').offsetHeight + 30));
    for (const sc of scenes) {
      if (getComputedStyle(sc).display === 'none') continue;
      const W = sc.clientWidth, aw = +sc.dataset.w, ah = +sc.dataset.h, band = +sc.dataset.band;
      // the largest whole number of device pixels per art pixel that still shows the important band
      let k = Math.max(1, Math.ceil((W * dpr) / aw - 0.001));
      const fits = (n) => (aw - (W * dpr) / n) / aw <= 0.14 && (band * n) / dpr <= room;
      while (k > 1 && !fits(k) && (aw * (k - 1)) / dpr >= W * 0.72) k--;
      const s = k / dpr, iw = aw * s, ih = ah * s;
      const H = Math.min(ih, room, Math.max(band * s, vh - above - desk));
      const snap = (v) => Math.round(v * dpr) / dpr;
      const ox = iw <= W ? (W - iw) / 2 : Math.min(0, Math.max(W - iw, W / 2 - sc.dataset.fx * s));
      const oy = ih <= H ? 0 : Math.min(0, Math.max(H - ih, H / 2 - sc.dataset.fy * s));
      sc.style.setProperty('--s', `${s}px`);
      sc.style.height = `${snap(H)}px`; sc.style.maxHeight = 'none';
      sc.classList.add('fitted');
      $('.inner', sc).style.transform = `translate(${snap(ox)}px, ${snap(oy)}px)`;
    }
  }
  fit();
  window.addEventListener('resize', fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);

  // ---- the clocks keep the visitor's own time ----
  const clocks = $$('.clock');
  function line(ctx, x0, y0, x1, y1) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    for (;;) { ctx.fillRect(x0, y0, 1, 1); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  }
  function tick() {
    const now = new Date(), h = now.getHours() % 12, m = now.getMinutes(), sec = now.getSeconds();
    for (const c of clocks) {
      const ctx = c.getContext('2d'), n = c.width, mid = (n - 1) / 2;
      const hand = (turn, len) => line(ctx, mid, mid, mid + Math.sin(turn * 2 * Math.PI) * len, mid - Math.cos(turn * 2 * Math.PI) * len);
      ctx.clearRect(0, 0, n, n);
      if (c.dataset.second && !still) { ctx.fillStyle = '#A63D2D'; hand(sec / 60, +c.dataset.second); }
      ctx.fillStyle = '#152E30';
      hand((h + m / 60) / 12, +c.dataset.hour); hand(m / 60, +c.dataset.minute);
      ctx.fillRect(Math.floor(mid), Math.floor(mid), 2, 2);
    }
  }
  tick(); setInterval(tick, 1000);

  // ---- one sound source for the whole site, above every page ----
  const audio = $('#audio'), dock = $('#dock'), say = $('#say');
  const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  const announce = (t) => { $('#announce').textContent = t; };
  function reflect() {
    const on = !audio.paused && !audio.ended;
    root.classList.toggle('is-playing', on);
    $$('[data-play-verb]').forEach((el) => { el.textContent = on ? 'Pause' : 'Play'; });
    $$('[data-play-label]').forEach((el) => { el.textContent = on ? 'Pause' : 'Play'; });
    $$('.key').forEach((el) => el.setAttribute('aria-pressed', String(on)));
    $('.dock-play').setAttribute('aria-label', on ? 'Pause' : 'Play');
  }
  ['play', 'playing', 'pause', 'ended'].forEach((e) => audio.addEventListener(e, reflect));
  audio.addEventListener('playing', () => { dock.hidden = false; announce('Playing: test tone.'); });
  audio.addEventListener('timeupdate', () => {
    $('#dock-time').textContent = fmt(audio.currentTime);
    if (audio.duration) $('#dock-fill').style.width = `${(audio.currentTime / audio.duration) * 100}%`;
  });
  audio.addEventListener('error', () => { dock.hidden = false; $('.dock-sub').textContent = 'Could not play. Try again.'; });
  function toggle() {
    if (audio.paused) {
      const p = audio.play();            // called inside the tap itself
      if (p && p.catch) p.catch(() => { dock.hidden = false; $('.dock-sub').textContent = 'Press play again.'; });
    } else audio.pause();
  }

  // ---- the bell, the clerk and the photocopier ----
  let busy = false;
  function bell() {
    setSay('Ding.', 2600);
    if (busy) return; busy = true;
    const frames = still ? [[0, 0]] : [[1, 0], [2, 130], [1, 1700], [0, 1830]];
    for (const [f, at] of frames) setTimeout(() => $$('.clerk').forEach((c) => { c.dataset.f = f; }), at);
    setTimeout(() => { busy = false; }, 1900);
  }
  async function copy() {
    try { await navigator.clipboard.writeText(location.href.split('#')[0]); setSay('Link copied.', 2600); }
    catch { setSay('Out of order.', 2600); }
  }
  let sayTimer = 0;
  function setSay(text, hold) {
    say.textContent = text; clearTimeout(sayTimer);
    if (hold) sayTimer = setTimeout(() => { say.textContent = say.dataset.rest; }, hold);
  }
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]'); if (!el) return;
    if (el.dataset.act === 'play') toggle();
    if (el.dataset.act === 'bell') bell();
    if (el.dataset.act === 'copy') copy();
  });
  // pointing at an object says what it does; nothing depends on this
  $$('.spot').forEach((el) => {
    const on = () => { clearTimeout(sayTimer); say.textContent = el.dataset.say; };
    const off = () => { say.textContent = say.dataset.rest; };
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') on(); });
    el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') off(); });
    el.addEventListener('focus', on); el.addEventListener('blur', off);
  });

  // ---- one pause for everything that moves by itself ----
  const motion = $('#motion');
  function setStill(v) {
    still = v; root.classList.toggle('still', v);
    motion.setAttribute('aria-pressed', String(v));
    motion.textContent = v ? 'Resume rain and clock' : 'Pause rain and clock';
    tick();
  }
  setStill(still);
  motion.addEventListener('click', () => setStill(!still));
  reduce.addEventListener('change', (e) => setStill(e.matches));
  document.addEventListener('visibilitychange', () => root.classList.toggle('away', document.hidden));

  // ---- the menu is the same list as the directory on the page ----
  const menu = $('#menu');
  $('#menu-list').innerHTML = $('#directory-list').innerHTML;
  $('#menu-open').addEventListener('click', () => menu.showModal());
  $('#menu-close').addEventListener('click', () => menu.close());
  menu.addEventListener('click', (e) => { if (e.target === menu || e.target.closest('a')) menu.close(); });
})();
