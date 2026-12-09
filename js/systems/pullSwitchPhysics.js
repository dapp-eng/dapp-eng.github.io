export function initPullSwitchPhysics(onToggle) {
  const container = document.getElementById('pull-switch-wrap');
  const canvas = document.getElementById('pull-switch-canvas');
  const knob = document.getElementById('pull-switch-knob');
  if (!container || !canvas || !knob) return null;

  const ctx = canvas.getContext('2d');
  let pullY = 0;
  let swayX = 0;
  let velY = 0;
  let velX = 0;
  let isDragging = false;
  let startClientX = 0;
  let startClientY = 0;
  let movedDist = 0;
  let pulledTriggered = false;
  let idleTick = 0;
  let cachedW = 84;
  let cachedH = 196;
  const baseRestY = 104;

  function measure() {
    cachedW = container.clientWidth || 84;
    cachedH = container.clientHeight || 196;
    canvas.width = cachedW;
    canvas.height = cachedH;
  }

  window.addEventListener('resize', measure);
  requestAnimationFrame(measure);

  knob.addEventListener('dragstart', (e) => e.preventDefault());

  knob.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    e.preventDefault();
    measure();
    isDragging = true;
    movedDist = 0;
    pulledTriggered = false;
    velX = 0;
    velY = 0;
    startClientX = e.clientX - swayX;
    startClientY = e.clientY - pullY;
    knob.setPointerCapture(e.pointerId);
  });

  knob.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    e.stopPropagation();
    const nextX = Math.max(-28, Math.min(28, e.clientX - startClientX));
    const nextY = Math.max(-8, Math.min(54, e.clientY - startClientY));
    movedDist += Math.hypot(nextX - swayX, nextY - pullY);
    velX = (nextX - swayX) * 0.55;
    velY = (nextY - pullY) * 0.55;
    swayX = nextX;
    pullY = nextY;

    if (pullY > 24 && !pulledTriggered) {
      pulledTriggered = true;
      if (typeof onToggle === 'function') onToggle();
    }
    drawChain();
  });

  knob.addEventListener('pointerup', (e) => {
    if (!isDragging) return;
    e.stopPropagation();
    if (knob.hasPointerCapture(e.pointerId)) {
      knob.releasePointerCapture(e.pointerId);
    }
    isDragging = false;
    if (!pulledTriggered && movedDist < 8 && typeof onToggle === 'function') {
      velY = 7.5;
      onToggle();
    }
  });

  knob.addEventListener('pointercancel', () => {
    isDragging = false;
  });

  function drawChain() {
    const anchorX = cachedW / 2;
    const anchorY = 0;
    const knobTopX = anchorX + swayX;
    const knobTopY = baseRestY + pullY;
    const rotDeg = swayX * 0.35;

    knob.style.transform = `translate3d(${swayX.toFixed(2)}px, ${pullY.toFixed(2)}px, 0) rotate(${rotDeg.toFixed(2)}deg)`;

    ctx.clearRect(0, 0, cachedW, cachedH);

    const isDark = document.documentElement.getAttribute('data-brightness') === 'dark';
    ctx.strokeStyle = isDark ? 'rgba(251, 191, 36, 0.55)' : 'rgba(226, 232, 240, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(anchorX, anchorY);
    ctx.quadraticCurveTo(anchorX + swayX * 0.4, (anchorY + knobTopY) * 0.5, knobTopX, knobTopY);
    ctx.stroke();

    const beadCount = 13;
    for (let i = 1; i <= beadCount; i++) {
      const t = i / (beadCount + 1);
      const bx =
        (1 - t) * (1 - t) * anchorX +
        2 * (1 - t) * t * (anchorX + swayX * 0.4) +
        t * t * knobTopX;
      const by =
        (1 - t) * (1 - t) * anchorY +
        2 * (1 - t) * t * ((anchorY + knobTopY) * 0.5) +
        t * t * knobTopY;

      const grad = ctx.createRadialGradient(bx - 1, by - 1, 0.5, bx, by, 3.8);
      if (isDark) {
        grad.addColorStop(0, '#fef08a');
        grad.addColorStop(1, '#d97706');
      } else {
        grad.addColorStop(0, '#f8fafc');
        grad.addColorStop(1, '#64748b');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  let onScreen = true;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      onScreen = entries.some((e) => e.isIntersecting);
    }, { rootMargin: '80px' }).observe(container);
  }

  function step() {
    requestAnimationFrame(step);
    if (isDragging || !onScreen) return;
    idleTick += 0.03;
    const idleX = Math.sin(idleTick) * 1.4;
    const springK = 0.24;
    const damp = 0.84;
    velX = (velX - (swayX - idleX) * springK) * damp;
    velY = (velY - pullY * springK) * damp;
    swayX += velX;
    pullY += velY;
    drawChain();
  }
  step();

  return {
    syncVisual: () => drawChain()
  };
}
