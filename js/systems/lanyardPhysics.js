function attachLanyardPhysics({
  containerId,
  canvasId,
  stageId,
  maxOffsetX = 90,
  maxOffsetY = 96,
  idleSway = false,
  onClick
}) {
  const container = document.getElementById(containerId);
  const canvas = document.getElementById(canvasId);
  const stage = document.getElementById(stageId);
  if (!container || !canvas || !stage) return;

  const ctx = canvas.getContext('2d');
  let offsetX = 0;
  let offsetY = 0;
  let velX = 0;
  let velY = 0;
  let isDragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let movedDist = 0;
  let tick = 0;
  let cachedW = 300;
  let cachedH = 540;
  let baseClipX = 150;
  let baseClipY = 86;
  let needsDraw = true;

  function measure() {
    cachedW = container.clientWidth || 300;
    cachedH = container.clientHeight || 540;
    canvas.width = cachedW;
    canvas.height = cachedH;
    baseClipX = stage.offsetLeft + stage.offsetWidth / 2;
    baseClipY = stage.offsetTop + 6;
    needsDraw = true;
  }

  window.addEventListener('resize', measure);
  requestAnimationFrame(measure);

  stage.addEventListener('dragstart', (e) => e.preventDefault());

  stage.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    e.preventDefault();
    measure();
    isDragging = true;
    movedDist = 0;
    velX = 0;
    velY = 0;
    dragStartX = e.clientX - offsetX;
    dragStartY = e.clientY - offsetY;
    stage.setPointerCapture(e.pointerId);
  });

  stage.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    e.stopPropagation();
    const nextX = Math.max(-maxOffsetX, Math.min(maxOffsetX, e.clientX - dragStartX));
    const nextY = Math.max(-20, Math.min(maxOffsetY, e.clientY - dragStartY));
    movedDist += Math.hypot(nextX - offsetX, nextY - offsetY);
    velX = (nextX - offsetX) * 0.6;
    velY = (nextY - offsetY) * 0.6;
    offsetX = nextX;
    offsetY = nextY;
    drawFrame();
  });

  stage.addEventListener('pointerup', (e) => {
    if (!isDragging) return;
    e.stopPropagation();
    if (stage.hasPointerCapture(e.pointerId)) {
      stage.releasePointerCapture(e.pointerId);
    }
    isDragging = false;
    needsDraw = true;
    if (movedDist < 7 && typeof onClick === 'function') {
      onClick();
    }
  });

  stage.addEventListener('pointercancel', () => {
    isDragging = false;
    needsDraw = true;
  });

  function drawFrame() {
    const rotZ = offsetX * 0.14;
    stage.style.transform = `translate3d(${offsetX.toFixed(2)}px, ${offsetY.toFixed(2)}px, 0) rotate(${rotZ.toFixed(2)}deg)`;

    ctx.clearRect(0, 0, cachedW, cachedH);
    const anchorX = cachedW / 2;
    const anchorY = 0;
    const targetX = baseClipX + offsetX;
    const targetY = baseClipY + offsetY;
    const ctrlX = (anchorX + targetX) / 2 + offsetX * 0.22;
    const ctrlY = (anchorY + targetY) / 2 + 12;

    const grad = ctx.createLinearGradient(anchorX, anchorY, targetX, targetY);
    grad.addColorStop(0, '#07162c');
    grad.addColorStop(1, '#1d6fe8');

    ctx.lineWidth = 14;
    ctx.strokeStyle = grad;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.moveTo(anchorX, anchorY);
    ctx.quadraticCurveTo(ctrlX, ctrlY, targetX, targetY);
    ctx.stroke();
  }

  function step() {
    requestAnimationFrame(step);
    if (isDragging) return;

    tick += 0.025;
    const targetRestX = idleSway ? Math.sin(tick) * 2.0 : 0;
    const isActive =
      idleSway ||
      Math.abs(offsetX - targetRestX) > 0.05 ||
      Math.abs(offsetY) > 0.05 ||
      Math.abs(velX) > 0.05 ||
      Math.abs(velY) > 0.05 ||
      needsDraw;

    if (!isActive) return;

    const springK = 0.22;
    const damp = 0.85;
    velX = (velX - (offsetX - targetRestX) * springK) * damp;
    velY = (velY - offsetY * springK) * damp;
    offsetX += velX;
    offsetY += velY;

    if (!idleSway && Math.abs(offsetX) < 0.05 && Math.abs(offsetY) < 0.05 && Math.abs(velX) < 0.05 && Math.abs(velY) < 0.05) {
      offsetX = 0;
      offsetY = 0;
      velX = 0;
      velY = 0;
    }

    drawFrame();
    needsDraw = false;
  }
  step();
}

export function initLanyardPhysics(portfolioUrl) {
  const flipper = document.getElementById('badge-flipper');
  const qrBox = document.getElementById('lanyard-qr-box');

  if (qrBox && typeof QRCode !== 'undefined') {
    qrBox.innerHTML = '';
    new QRCode(qrBox, {
      text: portfolioUrl || 'https://dapp-eng.github.io/',
      width: 62,
      height: 62,
      colorDark: '#0b2239',
      colorLight: '#ffffff'
    });
  }

  attachLanyardPhysics({
    containerId: 'lanyard-card-wrap',
    canvasId: 'lanyard-canvas',
    stageId: 'lanyard-badge-stage',
    maxOffsetX: 90,
    maxOffsetY: 96,
    idleSway: false,
    onClick: () => {
      flipper?.classList.toggle('flipped');
    }
  });
}
