import { LITE, dprCap } from '../systems/perf.js';

let pos = 0;
let target = 0;
let auto = true;
let dispose = null;

export function mountHighlights({ clips, stage, thumb, esc, seeLabel, autoLabel, onOpen }) {
  dispose?.();
  const n = clips.length;
  const frame = stage.closest('.clips-room-frame');
  const title = document.getElementById('clips-tour-title');
  const toggle = document.getElementById('clips-autotour-btn');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wrap = (v) => ((v % n) + n) % n;

  stage.innerHTML = `<canvas class="hl-tunnel" aria-hidden="true"></canvas>` + clips.map((c, i) => `
    <article class="hl-card" data-i="${i}" aria-label="${esc(c.title)}"><div class="hl-face">
      <div class="hl-photo">${thumb(c)}<span class="hl-year">${esc(c.year)}</span></div>
      <h3>${esc(c.title)}</h3><p>${esc(c.subtitle)}</p>
      <button type="button" class="hl-more">${esc(seeLabel)} <i class="fa-solid fa-arrow-right"></i></button>
    </div></article>`).join('');
  const canvas = stage.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const cards = [...stage.querySelectorAll('.hl-card')];
  let w = 0, h = 0, raf = 0, last = 0, current = -1, visible = false, hover = false;
  let px = 0, py = 0, tx = 0, ty = 0, fit = 1;
  const specks = Array.from({ length: 34 }, (_, i) => ({
    x: Math.sin(i * 12.9) * 1.1, y: Math.cos(i * 7.3) * 0.95, z: (i * 0.61) % 6, line: i % 3 === 0
  }));

  function resize() {
    w = stage.clientWidth;
    h = stage.clientHeight;
    const dpr = dprCap(LITE ? 1 : 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cardH = cards[0]?.offsetHeight || 440;
    fit = Math.min(1, Math.max(0.5, (h - 72) / cardH));
  }

  function drawTunnel(time) {
    const dark = document.documentElement.getAttribute('data-brightness') === 'dark';
    const rgb = dark ? '125,190,255' : '52,128,214';
    const cx = w / 2 - px * 40, cy = h / 2 - py * 28;
    const hw = w * 0.56, hh = h * 0.6;
    const travel = pos * 1.3 + (still ? 0 : time * 0.00012);
    const at = (x, y, z) => { const s = 1 / (1 + z * 0.62); return [cx + x * hw * s, cy + y * hh * s, s]; };
    const line = (a, b, color) => {
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    };
    ctx.clearRect(0, 0, w, h);
    ctx.lineWidth = 1;
    for (let k = 0; k < 14; k += 1) {
      const z = k * 0.65 - (((travel % 0.65) + 0.65) % 0.65);
      const [x1, y1, s] = at(-1, -1, z);
      const [x2, y2] = at(1, 1, z);
      ctx.strokeStyle = `rgba(${k % 4 ? rgb : '45,190,180'},${Math.min(0.55, s * 0.6)})`;
      ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
    }
    for (let v = -1; v <= 1.001; v += 0.4) {
      [[v, -1], [v, 1], [-1, v], [1, v]].forEach(([x, y]) => line(at(x, y, -0.2), at(x, y, 9), `rgba(${rgb},0.2)`));
    }
    specks.forEach((d, i) => {
      const z = (((d.z - travel) % 6) + 6) % 6;
      const a = at(d.x, d.y, z);
      const alpha = Math.min(0.75, a[2] * (6 - z) * 0.2);
      if (d.line) line(a, at(d.x, d.y, z + 0.5), `rgba(${rgb},${alpha})`);
      else {
        ctx.fillStyle = i % 2 ? `rgba(38,176,150,${alpha})` : `rgba(66,120,224,${alpha})`;
        ctx.beginPath();
        ctx.arc(a[0], a[1], 1.5 + a[2] * 5, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  function placeCards(time) {
    const narrow = w < 700;
    cards.forEach((card, i) => {
      let d = wrap(i - pos);
      if (d > n - 1) d -= n;
      const side = i % 2 ? 1 : -1;
      const depth = Math.max(d, -0.8);
      const s = 1 / (1 + depth * (depth < 0 ? 0.55 : 1.15));
      const k = Math.min(1, Math.max(0, d));
      const x = narrow
        ? side * w * 0.31 * k + Math.min(0, d) * -side * w
        : side * Math.min(w * 0.25, 330) * s * (1 + (d > 1.5 ? 0.5 : 0)) + Math.min(0, d) * -side * w * 0.5;
      const y = (narrow ? -165 * k : (i % 3 - 1) * 40 * k) + (still ? 0 : Math.sin(time * 0.0011 + i * 2) * 6 * s);
      let o = d < 0 ? 1 + d * 1.4 : Math.min(1, (n - 1 - d) * 1.5 + (n < 3 ? 1 : 0));
      o = Math.max(0, Math.min(1, o));
      card.style.transform = `translate(-50%,-50%) translate3d(${(x - px * 55 * s) * fit}px,${(y - py * 34 * s) * fit}px,0) scale(${s * fit}) perspective(1000px) rotateY(${-side * (narrow ? 3 : 9) - px * 12}deg) rotateX(${py * 8}deg)`;
      card.style.opacity = o;
      card.style.zIndex = String(1000 - Math.round(d * 100));
      card.style.visibility = o < 0.03 ? 'hidden' : 'visible';
      card.style.setProperty('--fog', Math.min(0.45, Math.max(0, d) * 0.13));
    });
    const active = wrap(Math.round(target));
    if (active === current) return;
    current = active;
    cards.forEach((c, i) => {
      c.classList.toggle('is-active', i === active);
      c.querySelector('button').tabIndex = i === active ? 0 : -1;
    });
    if (title) title.textContent = clips[active].title;
    frame.querySelectorAll('.clips-dot').forEach((dot, i) => dot.classList.toggle('active', i === active));
  }

  function tick(time) {
    const dt = Math.min(0.05, (time - last) / 1000 || 0.016);
    last = time;
    const ease = still ? 1 : 1 - Math.exp(-dt * 4.5);
    pos += (target - pos) * ease;
    px += (tx - px) * ease;
    py += (ty - py) * ease;
    drawTunnel(time);
    placeCards(time);
    raf = visible ? requestAnimationFrame(tick) : 0;
  }

  const go = (step) => { target = Math.round(target) + step; };
  const goTo = (i) => {
    let delta = wrap(i - Math.round(target));
    if (delta > n / 2) delta -= n;
    go(delta);
  };

  let dots = frame.querySelector('.clips-dots');
  if (!dots) {
    dots = frame.appendChild(document.createElement('div'));
    dots.className = 'clips-dots';
  }
  dots.innerHTML = clips.map((c) => `<button class="clips-dot" type="button" aria-label="${esc(c.title)}"></button>`).join('');
  [...dots.children].forEach((d, i) => { d.onclick = () => goTo(i); });

  let startX = null, swiped = false;
  stage.tabIndex = 0;
  stage.onpointerdown = (e) => { startX = e.clientX; swiped = false; };
  stage.onpointerup = (e) => {
    if (startX !== null && Math.abs(e.clientX - startX) > 45) {
      swiped = true;
      go(e.clientX < startX ? 1 : -1);
    }
    startX = null;
  };
  stage.onpointercancel = () => { startX = null; };
  stage.onclick = (e) => {
    const card = e.target.closest('.hl-card');
    if (!card || swiped) return;
    const i = Number(card.dataset.i);
    if (e.target.closest('.hl-more')) onOpen(clips[i]);
    else goTo(i);
  };
  stage.onpointermove = (e) => {
    if (e.pointerType === 'touch' || still) return;
    const r = stage.getBoundingClientRect();
    hover = true;
    tx = (e.clientX - r.left) / r.width - 0.5;
    ty = (e.clientY - r.top) / r.height - 0.5;
  };
  stage.onpointerleave = () => { hover = false; tx = 0; ty = 0; };
  stage.onkeydown = (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  };
  const prev = document.getElementById('clips-prev-btn');
  const next = document.getElementById('clips-next-btn');
  if (prev) prev.onclick = () => go(-1);
  if (next) next.onclick = () => go(1);

  const paintToggle = () => {
    if (toggle) toggle.innerHTML = `<i class="fa-solid fa-${auto ? 'pause' : 'play'}"></i> ${esc(autoLabel)}`;
    frame.classList.toggle('auto-tour', auto);
  };
  if (toggle) toggle.onclick = () => { auto = !auto; paintToggle(); };
  paintToggle();
  const timer = setInterval(() => { if (auto && visible && !hover && !document.hidden) go(1); }, 3800);

  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !raf) raf = requestAnimationFrame(tick);
  });
  const ro = new ResizeObserver(() => { resize(); drawTunnel(0); placeCards(0); });
  resize();
  placeCards(0);
  io.observe(stage);
  ro.observe(stage);
  dispose = () => {
    clearInterval(timer);
    cancelAnimationFrame(raf);
    visible = false;
    io.disconnect();
    ro.disconnect();
  };
}
