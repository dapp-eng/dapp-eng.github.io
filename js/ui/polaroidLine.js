const GRAVITY = 2200;
const NAIL_Y = 20;
const GRIP = 14;
const TILTS = [-2.6, 1.8, -1.2, 2.4, -2, 1.4];

let dispose = null;

export function mountPolaroidLine({ items, wall, thumb, onOpen }) {
  dispose?.();
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const abort = new AbortController();
  const opts = { signal: abort.signal };

  const photos = items.map((item, i) => {
    const el = document.createElement('div');
    el.className = 'pl-item';
    el.tabIndex = 0;
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', item.title);
    el.innerHTML = `
      <figure class="pl-photo">
        <div class="pl-media">${thumb(item)}</div>
      </figure>
      <span class="pl-peg" aria-hidden="true"><b></b><b></b><i></i></span>`;
    const bg = el.querySelector('.pl-media > svg > rect')?.getAttribute('fill');
    if (bg && !bg.startsWith('url')) el.querySelector('.pl-media').style.background = bg;
    return {
      el, item, tilt: TILTS[i % TILTS.length], u: 0.5, row: null,
      x: 0, tx: 0, vx: 0, a: 0, w: 0, pull: 0, pullTo: 0, pullV: 0, drag: null, moved: false, height: 200, width: 220
    };
  });

  let rows = [];
  let width = 0;
  let perRow = 0;
  let raf = 0;
  let last = 0;
  let zTop = 10;

  const ropeY = (row, x) => {
    const u = x / width;
    let y = NAIL_Y + row.sag * 4 * u * (1 - u);
    row.photos.forEach((p) => {
      const load = x < p.x ? x * (width - p.x) : p.x * (width - x);
      y += (7 + p.pull) * load / (width * width / 4);
    });
    return y;
  };

  function paint() {
    rows.forEach((row) => {
      const xs = [];
      for (let i = 0; i <= 32; i += 1) xs.push((width * i) / 32);
      row.photos.forEach((p) => xs.push(p.x));
      xs.sort((a, b) => a - b);
      const d = xs.map((x, i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${ropeY(row, x).toFixed(1)}`).join('');
      row.paths.forEach((path) => path.setAttribute('d', d));
      row.photos.forEach((p) => {
        const left = p.x - p.width / 2;
        const top = ropeY(row, p.x) - GRIP;
        const angle = (p.a * 180) / Math.PI + p.tilt;
        p.el.style.transform = `translate3d(${left.toFixed(2)}px,${top.toFixed(2)}px,0) rotate(${angle.toFixed(2)}deg)`;
      });
    });
  }

  function step(now) {
    const dt = Math.min(0.032, (now - last) / 1000 || 0.016);
    last = now;
    let busy = false;
    photos.forEach((p) => {
      const prevV = p.vx;
      const nextX = p.x + (p.tx - p.x) * (1 - Math.exp(-22 * dt));
      p.vx = (nextX - p.x) / dt;
      p.x = nextX;
      const accel = Math.max(-5000, Math.min(5000, (p.vx - prevV) / dt));
      const len = p.height * 0.6;
      p.w += (-(GRAVITY / len) * Math.sin(p.a) - 1.5 * p.w + (accel / len) * Math.cos(p.a) * 0.45) * dt;
      p.a = Math.max(-0.55, Math.min(0.55, p.a + p.w * dt));
      p.pullV += ((p.pullTo - p.pull) * 190 - p.pullV * 10) * dt;
      p.pull += p.pullV * dt;
      if (p.drag || Math.abs(p.w) > 0.008 || Math.abs(p.a) > 0.003 || Math.abs(p.tx - p.x) > 0.2
        || Math.abs(p.pullTo - p.pull) > 0.15 || Math.abs(p.pullV) > 1) busy = true;
    });
    if (!busy) photos.forEach((p) => { p.x = p.tx; p.a = 0; p.w = 0; p.vx = 0; p.pull = p.pullTo; p.pullV = 0; });
    paint();
    raf = busy ? requestAnimationFrame(step) : 0;
  }

  function wake() {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(step);
  }

  const clampX = (p, x) => {
    const half = p.width / 2 + 6;
    return Math.max(half, Math.min(width - half, x));
  };

  function layout() {
    const nextW = wall.clientWidth;
    if (!nextW || nextW === width) return;
    width = nextW;
    const nextPer = width >= 860 ? 4 : width >= 330 ? 2 : 1;
    const cardW = Math.round(Math.min(224, (width / nextPer) * (nextPer === 1 ? 0.72 : 0.84)));
    wall.style.setProperty('--pl-w', `${cardW}px`);

    if (nextPer !== perRow) {
      perRow = nextPer;
      wall.innerHTML = '';
      rows = [];
      for (let start = 0; start < photos.length; start += perRow) {
        const el = document.createElement('div');
        el.className = 'pl-row';
        el.innerHTML = `
          <svg class="pl-rope" aria-hidden="true"><path class="shadow"/><path class="twine"/><path class="twist"/></svg>
          <span class="pl-nail left" aria-hidden="true"></span><span class="pl-nail right" aria-hidden="true"></span>`;
        const group = photos.slice(start, start + perRow);
        group.forEach((p, i) => {
          p.u = (i + 0.5) / perRow;
          p.row = null;
          el.appendChild(p.el);
        });
        wall.appendChild(el);
        const row = { el, photos: group, paths: [...el.querySelectorAll('path')], sag: 0 };
        group.forEach((p) => { p.row = row; });
        rows.push(row);
      }
    }

    rows.forEach((row) => {
      row.sag = Math.min(30, width * 0.028);
      row.photos.forEach((p) => {
        p.height = p.el.offsetHeight || 200;
        p.width = p.el.offsetWidth || cardW;
        p.tx = clampX(p, p.u * width);
        p.x = p.tx;
      });
      const tallest = Math.max(...row.photos.map((p) => p.height));
      row.el.style.height = `${Math.ceil(NAIL_Y + row.sag + 7 * row.photos.length + tallest + 34)}px`;
    });
    paint();
  }

  photos.forEach((p) => {
    p.el.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return;
      p.drag = { x: e.clientX, y: e.clientY, from: p.tx };
      p.moved = false;
      p.el.setPointerCapture(e.pointerId);
      p.el.classList.add('is-held');
      p.el.style.zIndex = String(++zTop);
    }, opts);
    p.el.addEventListener('pointermove', (e) => {
      if (!p.drag) return;
      const dx = e.clientX - p.drag.x;
      const dy = e.clientY - p.drag.y;
      if (Math.hypot(dx, dy) > 6) p.moved = true;
      if (!p.moved) return;
      p.tx = clampX(p, p.drag.from + dx);
      p.u = p.tx / width;
      p.pullTo = Math.max(0, Math.min(34, dy * 0.6));
      wake();
    }, opts);
    const release = () => {
      if (!p.drag) return;
      p.drag = null;
      p.pullTo = 0;
      p.el.classList.remove('is-held');
      wake();
    };
    p.el.addEventListener('pointerup', release, opts);
    p.el.addEventListener('pointercancel', release, opts);
    p.el.addEventListener('lostpointercapture', release, opts);
    p.el.addEventListener('click', () => {
      if (!p.moved) onOpen(p.item);
      p.moved = false;
    }, opts);
    p.el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onOpen(p.item);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        p.tx = clampX(p, p.tx + (e.key === 'ArrowLeft' ? -28 : 28));
        p.u = p.tx / width;
        wake();
      }
    }, opts);
    p.el.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse' || still || p.drag || Math.abs(p.w) > 0.2) return;
      p.w += 0.45;
      wake();
    }, opts);
    p.el.addEventListener('dragstart', (e) => e.preventDefault(), opts);
  });

  wall.innerHTML = '';
  const ro = new ResizeObserver(layout);
  ro.observe(wall);
  layout();

  const io = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    io.disconnect();
    if (still) return;
    photos.forEach((p, i) => { p.w = (i % 2 ? -1 : 1) * (0.7 + (i % 3) * 0.18); });
    wake();
  }, { threshold: 0.2 });
  io.observe(wall);

  dispose = () => {
    abort.abort();
    ro.disconnect();
    io.disconnect();
    cancelAnimationFrame(raf);
  };
}
