import { refineObjects, studioEnvironment } from './realism.js';
import { LITE, dprCap } from '../systems/perf.js';

let milestoneCleanup = null;
let effectsBound = false;

export function initExpMilestoneScene() {
  if (milestoneCleanup) {
    milestoneCleanup();
    milestoneCleanup = null;
  }

  const timeline = document.getElementById('experience-timeline');
  const trailCanvas = document.getElementById('exp-trail-canvas');
  const starWrap = document.getElementById('exp-shooting-star');
  const starCanvas = document.getElementById('exp-milestone-canvas');
  if (!timeline || !trailCanvas || !starWrap || !starCanvas) return;

  const trailCtx = trailCanvas.getContext('2d');

  let renderer = null;
  let scene = null;
  let camera = null;
  let root = null;
  let starA = null;
  let starB = null;
  let outerRingGroup = null;
  let innerRing = null;

  if (typeof THREE !== 'undefined') {
    renderer = new THREE.WebGLRenderer({ canvas: starCanvas, alpha: true, antialias: true });
    renderer.setPixelRatio(dprCap(2));
    renderer.setSize(96, 96, false);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(40, 1, 0.1, 40);
    camera.position.set(0, 0, 3.6);
    camera.lookAt(0, 0, 0);

    const ambLight = new THREE.AmbientLight(0xdbeafe, 0.85);
    const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.6);
    dirLight.position.set(3.2, 4.5, 4);
    const cyanPoint = new THREE.PointLight(0x38bdf8, 1.4, 10);
    cyanPoint.position.set(-2.5, -1.6, 2.5);
    const goldPoint = new THREE.PointLight(0xfbbf24, 1.25, 10);
    goldPoint.position.set(0, 0.8, 2.4);
    scene.add(ambLight, dirLight, cyanPoint, goldPoint);

    root = new THREE.Group();
    scene.add(root);

    const starMat = new THREE.MeshPhysicalMaterial({
      color: 0xf2b01a,
      metalness: 0.62,
      roughness: 0.2,
      clearcoat: 0.8,
      clearcoatRoughness: 0.1,
      emissive: 0xb45309,
      emissiveIntensity: 0.28,
      flatShading: true
    });

    starA = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), starMat);
    starA.scale.set(0.92, 1.12, 0.92);
    root.add(starA);
    starB = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.3, 0),
      new THREE.MeshBasicMaterial({ color: 0xfff1b8, transparent: true, opacity: 0.5 })
    );
    root.add(starB);

    outerRingGroup = new THREE.Group();
    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.94, 0.03, 16, 96),
      new THREE.MeshPhysicalMaterial({
        color: 0xa9dcff,
        metalness: 0.5,
        roughness: 0.2,
        clearcoat: 0.7,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.38
      })
    );
    outerRingGroup.add(outerRing);

    const beaconDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 14, 14),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    beaconDot.position.set(0.94, 0, 0);
    outerRingGroup.add(beaconDot);
    outerRingGroup.position.set(0.09, -0.05, 0);
    outerRingGroup.rotation.set(1.12, 0.3, -0.5);
    root.add(outerRingGroup);

    innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.8, 0.022, 14, 96),
      new THREE.MeshStandardMaterial({
        color: 0xe4f5ff,
        metalness: 0.4,
        roughness: 0.22,
        emissive: 0x7dd3fc,
        emissiveIntensity: 0.45
      })
    );
    innerRing.position.set(-0.1, 0.07, 0);
    innerRing.rotation.set(0.46, -0.92, 0.3);
    root.add(innerRing);
    scene.environment = studioEnvironment(renderer);
    refineObjects(root);
    [outerRing, innerRing].forEach((ring) => { ring.material.envMapIntensity = 0.45; });
  }

  let waypoints = [];
  let tlWidth = 0;
  let tlHeight = 0;
  let dpr = 1;
  let dirty = null;
  let idleKey = '';

  function syncCanvasSize(tRect) {
    const nextW = Math.max(1, Math.round(tRect.width));
    const nextH = Math.max(1, Math.round(tRect.height));
    const nextDpr = 1;
    if (nextW !== tlWidth || nextH !== tlHeight || nextDpr !== dpr) {
      tlWidth = nextW;
      tlHeight = nextH;
      dpr = nextDpr;
      trailCanvas.width = Math.floor(tlWidth * dpr);
      trailCanvas.height = Math.floor(tlHeight * dpr);
      dirty = null;
      idleKey = '';
      if (trailCtx) {
        trailCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }
  }

  function refreshWaypoints(tRect) {
    const pts = [];
    timeline.querySelectorAll('.timeline-card').forEach((card) => {
      const node = card.closest('.timeline-item-row')?.querySelector('.timeline-node-dot')?.getBoundingClientRect();
      const nodeY = node ? node.top - tRect.top + node.height / 2 : card.getBoundingClientRect().top - tRect.top + 36;
      const dock = card.querySelector('.timeline-star-dock');
      if (dock) {
        const d = dock.getBoundingClientRect();
        pts.push({
          el: dock,
          nodeY,
          x: d.left - tRect.left + d.width / 2,
          y: d.top - tRect.top + d.height / 2
        });
        return;
      }
      const row = card.closest('.timeline-item-row');
      const c = card.getBoundingClientRect();
      const isRight = row?.classList.contains('right');
      pts.push({
        el: null,
        nodeY,
        x: isRight ? c.right - tRect.left - 8 : c.left - tRect.left + 8,
        y: c.top - tRect.top + 8
      });
    });
    waypoints = pts;
  }

  function measureLayout() {
    const tRect = timeline.getBoundingClientRect();
    syncCanvasSize(tRect);
    refreshWaypoints(tRect);
  }

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const beamPercent = (tRect) =>
    Math.max(0, Math.min(100, ((window.innerHeight * 0.56 - tRect.top) / Math.max(1, tRect.height)) * 100));

  function reachedIndex(beamY, current) {
    let idx = 0;
    for (let i = 0; i < waypoints.length; i += 1) {
      const slack = i === current ? 8 : 0;
      if (beamY >= waypoints[i].nodeY - slack) idx = i;
    }
    return idx;
  }

  measureLayout();
  let dockIndex = 0;
  let flight = null;
  let starX = waypoints[0]?.x || 0;
  let starY = waypoints[0]?.y || 0;
  let visible = true;
  let wasHidden = true;
  let rafId = 0;
  let lastTs = performance.now();
  const trail = [];
  const sparks = [];

  let ro = null;
  if ('ResizeObserver' in window) {
    ro = new ResizeObserver(() => measureLayout());
    ro.observe(timeline);
  }
  const onResize = () => measureLayout();
  window.addEventListener('resize', onResize);

  const onToggleClick = (e) => {
    if (e.target && e.target.closest && e.target.closest('.exp-detail-toggle')) {
      setTimeout(measureLayout, 60);
    }
  };
  timeline.addEventListener('click', onToggleClick);

  let io = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          visible = entry.isIntersecting;
        });
      },
      { threshold: 0.02 }
    );
    io.observe(timeline);
  }

  function animate(now) {
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;
    if (!visible) {
      wasHidden = true;
      return;
    }

    const tRect = timeline.getBoundingClientRect();
    syncCanvasSize(tRect);
    refreshWaypoints(tRect);

    const beamEl = document.getElementById('timeline-progress-beam');
    const beamPct = beamPercent(tRect);
    if (beamEl) beamEl.style.setProperty('--line-progress', `${beamPct.toFixed(1)}%`);
    if (!waypoints.length) return;

    const reached = reachedIndex((beamPct / 100) * tRect.height, dockIndex);
    if (wasHidden) {
      wasHidden = false;
      dockIndex = reached;
      flight = null;
      starX = waypoints[reached].x;
      starY = waypoints[reached].y;
      trail.length = 0;
      sparks.length = 0;
    } else if (reached !== dockIndex) {
      dockIndex = reached;
      const dist = Math.hypot(waypoints[reached].x - starX, waypoints[reached].y - starY);
      flight = reduceMotion ? null : {
        x: starX,
        y: starY,
        t: 0,
        duration: Math.min(0.95, 0.55 + dist / 2800),
        retarget: Boolean(flight)
      };
    }
    dockIndex = Math.min(dockIndex, waypoints.length - 1);

    const prevX = starX;
    const prevY = starY;
    const dest = waypoints[dockIndex];
    if (flight) {
      flight.t = Math.min(1, flight.t + dt / flight.duration);
      const u = flight.t;
      const ease = flight.retarget ? 1 - (1 - u) ** 3 : u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;
      const lift = Math.sin(ease * Math.PI) * Math.min(56, 10 + Math.abs(dest.x - flight.x) * 0.12);
      starX = flight.x + (dest.x - flight.x) * ease;
      starY = flight.y + (dest.y - flight.y) * ease - lift;
      if (u >= 1) flight = null;
    } else {
      starX = dest.x;
      starY = dest.y;
    }

    const vx = starX - prevX;
    const vy = starY - prevY;
    const speed = Math.hypot(vx, vy);

    starWrap.style.transform = `translate3d(${starX.toFixed(2)}px, ${starY.toFixed(2)}px, 0) translate(-50%, -50%)`;

    for (let i = 0; i < waypoints.length; i += 1) {
      const wp = waypoints[i];
      if (wp.el) {
        const d = Math.hypot(starX - wp.x, starY - wp.y);
        wp.el.classList.toggle('is-docked', d < 14);
      }
    }

    if (speed > 0.28) {
      trail.push({ x: starX, y: starY, life: 0 });
      if (trail.length > 30) trail.shift();
      const sparkCount = speed > 6 ? 2 : 1;
      for (let s = 0; s < sparkCount; s += 1) {
        if (sparks.length < 38) {
          sparks.push({
            x: starX + (Math.random() - 0.5) * 14,
            y: starY + (Math.random() - 0.5) * 14,
            vx: -vx * 0.08 + (Math.random() - 0.5) * 28,
            vy: -vy * 0.08 + (Math.random() - 0.5) * 28,
            r: 1.3 + Math.random() * 2.1,
            life: 0,
            maxLife: 0.32 + Math.random() * 0.25,
            gold: Math.random() > 0.45
          });
        }
      }
    }

    for (let i = trail.length - 1; i >= 0; i -= 1) {
      trail[i].life += dt;
      if (trail[i].life > 0.44) {
        trail.splice(i, 1);
      }
    }
    for (let i = sparks.length - 1; i >= 0; i -= 1) {
      const sp = sparks[i];
      sp.life += dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      if (sp.life >= sp.maxLife) sparks.splice(i, 1);
    }

    const nextIdleKey = !trail.length && !sparks.length && speed < 0.05 ? `${starX.toFixed(0)},${starY.toFixed(0)}` : '';
    if (trailCtx && (!nextIdleKey || nextIdleKey !== idleKey)) {
      idleKey = nextIdleKey;
      let x0 = starX, y0 = starY, x1 = starX, y1 = starY;
      [trail, sparks].forEach((list) => list.forEach((p) => {
        x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y);
        x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y);
      }));
      const area = [x0 - 60, y0 - 60, x1 + 60, y1 + 60];
      const old = dirty || area;
      trailCtx.clearRect(
        Math.min(old[0], area[0]), Math.min(old[1], area[1]),
        Math.max(old[2], area[2]) - Math.min(old[0], area[0]), Math.max(old[3], area[3]) - Math.min(old[1], area[1])
      );
      dirty = area;

      if (trail.length > 1) {
        trailCtx.lineCap = 'round';
        for (let i = 1; i < trail.length; i += 1) {
          const p0 = trail[i - 1];
          const p1 = trail[i];
          const progress = i / trail.length;
          const fade = Math.max(0, 1 - p1.life / 0.44);
          const alpha = progress * fade;

          trailCtx.beginPath();
          trailCtx.moveTo(p0.x, p0.y);
          trailCtx.lineTo(p1.x, p1.y);
          trailCtx.strokeStyle = `rgba(56, 189, 248, ${(alpha * 0.42).toFixed(3)})`;
          trailCtx.lineWidth = Math.max(2, progress * 15 * fade);
          trailCtx.shadowColor = 'rgba(56, 189, 248, 0.5)';
          trailCtx.shadowBlur = LITE ? 0 : 12;
          trailCtx.stroke();

          trailCtx.beginPath();
          trailCtx.moveTo(p0.x, p0.y);
          trailCtx.lineTo(p1.x, p1.y);
          trailCtx.strokeStyle = `rgba(253, 224, 71, ${(alpha * 0.78).toFixed(3)})`;
          trailCtx.lineWidth = Math.max(1, progress * 6.5 * fade);
          trailCtx.shadowColor = 'rgba(251, 191, 36, 0.85)';
          trailCtx.shadowBlur = LITE ? 0 : 8;
          trailCtx.stroke();
        }
        trailCtx.shadowBlur = 0;
      }

      for (let i = 0; i < sparks.length; i += 1) {
        const sp = sparks[i];
        const fade = Math.max(0, 1 - sp.life / sp.maxLife);
        trailCtx.fillStyle = sp.gold
          ? `rgba(253, 224, 71, ${(fade * 0.9).toFixed(3)})`
          : `rgba(186, 230, 253, ${(fade * 0.85).toFixed(3)})`;
        trailCtx.beginPath();
        trailCtx.arc(sp.x, sp.y, sp.r * fade, 0, Math.PI * 2);
        trailCtx.fill();
      }
    }

    if (renderer && scene && camera && root) {
      const spinRate = 0.85 + Math.min(3.4, speed * 0.18);
      const sec = now * 0.001;
      starA.rotation.y += dt * spinRate;
      starB.rotation.y -= dt * spinRate * 0.75;
      starB.rotation.x += dt * spinRate * 0.4;
      outerRingGroup.rotation.z += dt * spinRate * 0.85;
      innerRing.rotation.z -= dt * spinRate * 1.02;
      outerRingGroup.rotation.x = 1.12 + Math.sin(sec * 0.7) * 0.09;
      innerRing.rotation.y = -0.92 + Math.cos(sec * 0.6) * 0.1;
      root.rotation.z = Math.max(-0.35, Math.min(0.35, -vx * 0.014));
      root.position.y = Math.sin(now * 0.0028) * 0.065;
      renderer.render(scene, camera);
    }
  }
  rafId = requestAnimationFrame(animate);

  milestoneCleanup = () => {
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', onResize);
    timeline.removeEventListener('click', onToggleClick);
    if (ro) ro.disconnect();
    if (io) io.disconnect();
    if (renderer) renderer.dispose();
  };
}

export function initSlateCursorAndParticles() {
  if (effectsBound) return;
  effectsBound = true;

  document.querySelectorAll('.section-slate').forEach((sec) => {
    sec.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const rect = sec.getBoundingClientRect();
      sec.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      sec.style.setProperty('--my', `${e.clientY - rect.top}px`);
      sec.classList.add('cursor-lit');
    });
    sec.addEventListener('pointerleave', () => {
      sec.classList.remove('cursor-lit');
    });
  });

  const canvas = document.getElementById('projects-particles-canvas');
  const section = document.getElementById('projects');
  if (!canvas || !section) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const symbols = ['{}', '[]', 'R²', '01', 'λ', 'Σ', '</>', 'f(x)', '∇', 'π', 'σ', '=>'];
  const particles = [];
  let width = 0;
  let height = 0;
  let dpr = 1;
  let cursorX = -9999;
  let cursorY = -9999;
  let inView = true;

  function seedParticles() {
    const count = width < 760 ? 16 : 28;
    particles.length = 0;
    for (let i = 0; i < count; i += 1) {
      particles.push({
        sym: symbols[i % symbols.length],
        x: Math.random() * Math.max(width, 320),
        y: Math.random() * Math.max(height, 320),
        vx: (Math.random() - 0.5) * 0.24,
        vy: -0.14 - Math.random() * 0.24,
        size: 11 + Math.random() * 5,
        alpha: 0.14 + Math.random() * 0.16,
        phase: Math.random() * Math.PI * 2,
        tone: i % 3 === 0 ? '147, 197, 253' : '56, 189, 248'
      });
    }
  }

  function resizeCanvas() {
    const rect = section.getBoundingClientRect();
    width = Math.max(1, Math.floor(rect.width));
    height = Math.max(1, Math.floor(rect.height));
    dpr = dprCap(LITE ? 1 : 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (particles.length === 0) seedParticles();
  }

  resizeCanvas();
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(() => resizeCanvas());
    ro.observe(section);
  }

  section.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const rect = section.getBoundingClientRect();
    cursorX = e.clientX - rect.left;
    cursorY = e.clientY - rect.top;
  });
  section.addEventListener('pointerleave', () => {
    cursorX = -9999;
    cursorY = -9999;
  });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          inView = entry.isIntersecting;
        });
      },
      { threshold: 0.04 }
    );
    io.observe(section);
  }

  function frame(ts) {
    requestAnimationFrame(frame);
    if (!inView || width < 2 || height < 2) return;

    ctx.clearRect(0, 0, width, height);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';

    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      p.x += p.vx + Math.sin(ts * 0.0008 + p.phase) * 0.12;
      p.y += p.vy;

      if (p.y < -28) {
        p.y = height + 24;
        p.x = Math.random() * width;
      }
      if (p.x < -30) p.x = width + 24;
      if (p.x > width + 30) p.x = -24;

      const dx = p.x - cursorX;
      const dy = p.y - cursorY;
      const dist = Math.hypot(dx, dy);
      const boost = dist < 175 ? (1 - dist / 175) * 0.34 : 0;

      ctx.font = `600 ${p.size}px "JetBrains Mono", monospace`;
      ctx.shadowColor = `rgba(${p.tone}, ${Math.min(0.85, 0.35 + boost)})`;
      ctx.shadowBlur = LITE ? 0 : boost > 0 ? 14 : 8;
      ctx.fillStyle = `rgba(${p.tone}, ${Math.min(0.62, p.alpha + boost)})`;
      ctx.fillText(p.sym, p.x, p.y);
    }
    ctx.shadowBlur = 0;
  }
  requestAnimationFrame(frame);
}

export function initAmbientBackgrounds() {
  const canvases = Array.from(document.querySelectorAll('.section-ambient-canvas'));
  if (canvases.length === 0) return;

  const states = canvases.map((canvas) => {
    const ctx = canvas.getContext('2d');
    const mode = canvas.dataset.ambientMode || 'paper';
    const parent = canvas.parentElement;
    const nodes = Array.from({ length: mode === 'slate' ? 22 : 16 }, (_, idx) => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.00018,
      vy: -0.00012 - Math.random() * 0.00016,
      r: 2.2 + (idx % 4) * 1.1,
      phase: Math.random() * Math.PI * 2,
      kind: idx % 3
    }));
    const st = { canvas, ctx, mode, parent, nodes, w: 0, h: 0, visible: false };

    function resize() {
      if (!parent) return;
      const r = parent.getBoundingClientRect();
      st.w = Math.max(1, Math.floor(r.width));
      st.h = Math.max(1, Math.floor(r.height));
      const dpr = dprCap(LITE ? 1 : 1.5);
      canvas.width = Math.floor(st.w * dpr);
      canvas.height = Math.floor(st.h * dpr);
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    if ('ResizeObserver' in window && parent) {
      new ResizeObserver(resize).observe(parent);
    }
    if ('IntersectionObserver' in window && parent) {
      new IntersectionObserver((entries) => {
        entries.forEach((e) => { st.visible = e.isIntersecting; });
      }, { threshold: 0.02 }).observe(parent);
    } else {
      st.visible = true;
    }
    return st;
  });

  function frame(ts) {
    requestAnimationFrame(frame);
    const isDark = document.documentElement.getAttribute('data-brightness') === 'dark';

    for (let sIdx = 0; sIdx < states.length; sIdx += 1) {
      const st = states[sIdx];
      if (!st.visible || !st.ctx || st.w < 2 || st.h < 2) continue;
      const { ctx, w, h, mode, nodes } = st;
      ctx.clearRect(0, 0, w, h);

      const dotCol = mode === 'slate'
        ? 'rgba(56, 189, 248, 0.34)'
        : isDark
          ? 'rgba(96, 165, 250, 0.24)'
          : 'rgba(29, 111, 232, 0.16)';
      const lineCol = mode === 'slate'
        ? 'rgba(56, 189, 248, 0.09)'
        : isDark
          ? 'rgba(96, 165, 250, 0.08)'
          : 'rgba(29, 111, 232, 0.065)';

      for (let i = 0; i < nodes.length; i += 1) {
        const n = nodes[i];
        n.x += n.vx + Math.sin(ts * 0.0005 + n.phase) * 0.00009;
        n.y += n.vy;
        if (n.y < -0.05) { n.y = 1.05; n.x = Math.random(); }
        if (n.x < -0.05) n.x = 1.05;
        if (n.x > 1.05) n.x = -0.05;

        const px = n.x * w;
        const py = n.y * h;

        for (let j = i + 1; j < nodes.length; j += 1) {
          const m = nodes[j];
          const mx = m.x * w;
          const my = m.y * h;
          const dist = Math.hypot(px - mx, py - my);
          if (dist < 175) {
            ctx.strokeStyle = lineCol;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(mx, my);
            ctx.stroke();
          }
        }

        ctx.fillStyle = dotCol;
        if (n.kind === 1) {
          ctx.strokeStyle = dotCol;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(px, py, n.r + 2.2, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(px, py, n.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
  requestAnimationFrame(frame);
}
