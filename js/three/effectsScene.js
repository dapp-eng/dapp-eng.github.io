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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(96, 96, false);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.28;

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(40, 1, 0.1, 40);
    camera.position.set(0, 0.3, 3.6);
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

    const starMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      metalness: 0.78,
      roughness: 0.18,
      emissive: 0x92400e,
      emissiveIntensity: 0.3
    });

    starA = new THREE.Mesh(new THREE.OctahedronGeometry(0.54, 0), starMat);
    starB = new THREE.Mesh(new THREE.OctahedronGeometry(0.54, 0), starMat);
    starB.rotation.z = Math.PI / 4;
    starB.rotation.y = Math.PI / 4;
    starB.scale.set(0.88, 0.88, 0.88);
    root.add(starA, starB);

    const coreMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 20, 20),
      new THREE.MeshBasicMaterial({ color: 0xfef3c7 })
    );
    root.add(coreMesh);

    outerRingGroup = new THREE.Group();
    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.92, 0.042, 16, 48),
      new THREE.MeshStandardMaterial({
        color: 0x2563eb,
        metalness: 0.55,
        roughness: 0.24,
        emissive: 0x0c4a6e,
        emissiveIntensity: 0.36
      })
    );
    outerRingGroup.add(outerRing);

    const beaconDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 14, 14),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    beaconDot.position.set(0.92, 0, 0);
    outerRingGroup.add(beaconDot);
    outerRingGroup.rotation.x = 1.08;
    outerRingGroup.rotation.y = 0.36;
    root.add(outerRingGroup);

    innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.76, 0.028, 14, 42),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        metalness: 0.45,
        roughness: 0.22,
        emissive: 0x0284c7,
        emissiveIntensity: 0.42
      })
    );
    innerRing.rotation.x = -0.92;
    innerRing.rotation.y = -0.52;
    root.add(innerRing);
  }

  let waypoints = [];
  let tlWidth = 0;
  let tlHeight = 0;
  let dpr = 1;

  function syncCanvasSize(tRect) {
    const nextW = Math.max(1, Math.round(tRect.width));
    const nextH = Math.max(1, Math.round(tRect.height));
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
    if (nextW !== tlWidth || nextH !== tlHeight || nextDpr !== dpr) {
      tlWidth = nextW;
      tlHeight = nextH;
      dpr = nextDpr;
      trailCanvas.width = Math.floor(tlWidth * dpr);
      trailCanvas.height = Math.floor(tlHeight * dpr);
      if (trailCtx) {
        trailCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }
  }

  function refreshWaypoints(tRect) {
    const pts = [];
    timeline.querySelectorAll('.timeline-card').forEach((card) => {
      const dock = card.querySelector('.timeline-star-dock');
      if (dock) {
        const d = dock.getBoundingClientRect();
        pts.push({
          el: dock,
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

  function computeScrollTarget(tRect) {
    if (waypoints.length === 0) return { x: tlWidth * 0.5, y: 40 };
    if (waypoints.length === 1) return waypoints[0];

    const triggerLocalY = window.innerHeight * 0.54 - tRect.top;
    const first = waypoints[0];
    const last = waypoints[waypoints.length - 1];

    if (triggerLocalY <= first.y) return { x: first.x, y: first.y };
    if (triggerLocalY >= last.y) return { x: last.x, y: last.y };

    for (let i = 0; i < waypoints.length - 1; i += 1) {
      const a = waypoints[i];
      const b = waypoints[i + 1];
      if (triggerLocalY >= a.y && triggerLocalY <= b.y) {
        const span = Math.max(1, b.y - a.y);
        const u = Math.min(1, Math.max(0, (triggerLocalY - a.y) / span));
        const ease = u * u * (3 - 2 * u);
        const arcLift = -Math.sin(u * Math.PI) * Math.min(44, Math.abs(b.x - a.x) * 0.1);
        return {
          x: a.x + (b.x - a.x) * ease,
          y: a.y + (b.y - a.y) * ease + arcLift
        };
      }
    }
    return last;
  }

  measureLayout();
  const initialTarget = computeScrollTarget(timeline.getBoundingClientRect());
  let starX = initialTarget.x;
  let starY = initialTarget.y;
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

    const target = computeScrollTarget(tRect);
    if (wasHidden) {
      wasHidden = false;
      starX = target.x;
      starY = target.y;
      trail.length = 0;
      sparks.length = 0;
    }
    const prevX = starX;
    const prevY = starY;
    const smooth = 1 - Math.exp(-36 * dt);
    starX += (target.x - starX) * smooth;
    starY += (target.y - starY) * smooth;

    const vx = starX - prevX;
    const vy = starY - prevY;
    const speed = Math.hypot(vx, vy);

    starWrap.style.left = `${starX.toFixed(2)}px`;
    starWrap.style.top = `${starY.toFixed(2)}px`;

    for (let i = 0; i < waypoints.length; i += 1) {
      const wp = waypoints[i];
      if (wp.el) {
        const d = Math.hypot(starX - wp.x, starY - wp.y);
        wp.el.classList.toggle('is-docked', d < 28);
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

    if (trailCtx) {
      trailCtx.clearRect(0, 0, tlWidth, tlHeight);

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
          trailCtx.shadowBlur = 12;
          trailCtx.stroke();

          trailCtx.beginPath();
          trailCtx.moveTo(p0.x, p0.y);
          trailCtx.lineTo(p1.x, p1.y);
          trailCtx.strokeStyle = `rgba(253, 224, 71, ${(alpha * 0.78).toFixed(3)})`;
          trailCtx.lineWidth = Math.max(1, progress * 6.5 * fade);
          trailCtx.shadowColor = 'rgba(251, 191, 36, 0.85)';
          trailCtx.shadowBlur = 8;
          trailCtx.stroke();
        }
        trailCtx.shadowBlur = 0;
      }

      const auraR = 24 + Math.min(18, speed * 1.4);
      const aura = trailCtx.createRadialGradient(starX, starY, 2, starX, starY, auraR);
      aura.addColorStop(0, 'rgba(254, 243, 199, 0.42)');
      aura.addColorStop(0.45, 'rgba(56, 189, 248, 0.16)');
      aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
      trailCtx.fillStyle = aura;
      trailCtx.beginPath();
      trailCtx.arc(starX, starY, auraR, 0, Math.PI * 2);
      trailCtx.fill();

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
      starA.rotation.y += dt * spinRate;
      starB.rotation.y -= dt * spinRate * 0.75;
      outerRingGroup.rotation.z += dt * spinRate * 0.85;
      innerRing.rotation.z -= dt * spinRate * 1.02;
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
    dpr = Math.min(window.devicePixelRatio || 1, 2);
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
      ctx.shadowBlur = boost > 0 ? 14 : 8;
      ctx.fillStyle = `rgba(${p.tone}, ${Math.min(0.62, p.alpha + boost)})`;
      ctx.fillText(p.sym, p.x, p.y);
    }
    ctx.shadowBlur = 0;
  }
  requestAnimationFrame(frame);
}
