const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function softBox(w, h, d, r) {
  const rad = Math.min(r, Math.min(w, h, d) * 0.45);
  const geo = new THREE.BoxGeometry(w, h, d, 5, 5, 5);
  const pos = geo.attributes.position;
  const nor = geo.attributes.normal;
  const half = [w / 2, h / 2, d / 2];
  const o = [0, 0, 0];
  const v = [0, 0, 0];
  const delta = [0, 0, 0];
  for (let i = 0; i < pos.count; i += 1) {
    o[0] = pos.getX(i);
    o[1] = pos.getY(i);
    o[2] = pos.getZ(i);
    for (let a = 0; a < 3; a += 1) {
      const hh = half[a];
      const k = clamp(Math.round(((o[a] + hh) / (2 * hh)) * 5), 0, 5);
      const q = [-hh, -hh + rad * 0.3, -hh + rad, hh - rad, hh - rad * 0.3, hh][k];
      v[a] = clamp(q, -hh + rad, hh - rad);
      delta[a] = q - v[a];
    }
    const len = Math.hypot(delta[0], delta[1], delta[2]) || 1;
    pos.setXYZ(i, v[0] + (delta[0] / len) * rad, v[1] + (delta[1] / len) * rad, v[2] + (delta[2] / len) * rad);
    nor.setXYZ(i, delta[0] / len, delta[1] / len, delta[2] / len);
  }
  geo.type = 'SoftBoxGeometry';
  return geo;
}

export function keycapGeometry(width, depth, height) {
  const geo = softBox(width, height, depth, 0.02);
  const pos = geo.attributes.position;
  const nor = geo.attributes.normal;
  const taperX = 0.2;
  const taperZ = 0.3;
  const dish = 0.007;
  const slopeX = (taperX * width * 0.5) / height;
  const slopeZ = (taperZ * depth * 0.5) / height;
  for (let i = 0; i < pos.count; i += 1) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    let nx = nor.getX(i);
    let ny = nor.getY(i);
    let nz = nor.getZ(i);
    const t = (y + height / 2) / height;
    x *= 1 - taperX * t;
    z *= 1 - taperZ * t;
    ny += slopeX * Math.abs(nx) + slopeZ * Math.abs(nz);
    if (ny > 0.35) {
      const hw = width * 0.5 * (1 - taperX);
      const u = clamp(x / hw, -1, 1);
      y -= dish * (1 - u * u);
      nx -= (2 * dish * u) / hw;
    }
    const len = Math.hypot(nx, ny, nz) || 1;
    pos.setXYZ(i, x, y, z);
    nor.setXYZ(i, nx / len, ny / len, nz / len);
  }
  pos.needsUpdate = true;
  nor.needsUpdate = true;
  geo.computeBoundingSphere();
  return geo;
}

const legendCache = new Map();

export function legendTexture(text, color, size = 128) {
  const key = `${text}|${color}|${size}`;
  if (legendCache.has(key)) return legendCache.get(key);
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const px = text.length <= 1 ? 0.5 : text.length === 2 ? 0.4 : text.length === 3 ? 0.31 : 0.25;
  ctx.font = `700 ${Math.round(size * px)}px "Space Grotesk", "Segoe UI", Arial, sans-serif`;
  ctx.fillText(text, size / 2, size / 2 + size * 0.03);
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  tex.anisotropy = 4;
  legendCache.set(key, tex);
  return tex;
}

const legendMats = new Map();

export function legendPlane(text, color, w, d, y) {
  const key = `${text}|${color}`;
  if (!legendMats.has(key)) {
    legendMats.set(key, new THREE.MeshStandardMaterial({
      map: legendTexture(text, color),
      transparent: true,
      roughness: 0.6,
      metalness: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    }));
  }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), legendMats.get(key));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  return mesh;
}

export function solarTexture() {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 96;
  const ctx = c.getContext('2d');
  const base = ctx.createLinearGradient(0, 0, 384, 96);
  base.addColorStop(0, '#1b2350');
  base.addColorStop(0.5, '#2a2f6b');
  base.addColorStop(1, '#161c43');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 384, 96);
  ctx.strokeStyle = 'rgba(190,200,235,0.55)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo((384 / 4) * i, 0);
    ctx.lineTo((384 / 4) * i, 96);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(150,160,210,0.28)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i += 1) {
    for (let k = 1; k < 4; k += 1) {
      const x = (384 / 4) * i + (96 / 4) * k;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 96);
      ctx.stroke();
    }
  }
  const sheen = ctx.createLinearGradient(0, 0, 384, 96);
  sheen.addColorStop(0.25, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.45, 'rgba(255,255,255,0.14)');
  sheen.addColorStop(0.6, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 384, 96);
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  tex.anisotropy = 4;
  return tex;
}

export function lcdTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 232;
  const ctx = c.getContext('2d');
  const bg = ctx.createLinearGradient(0, 0, 0, 232);
  bg.addColorStop(0, '#c4d6bf');
  bg.addColorStop(1, '#aebfa9');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 232);
  ctx.textBaseline = 'alphabetic';
  ctx.font = '700 70px "JetBrains Mono", "Courier New", monospace';
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(30,50,30,0.07)';
  ctx.fillText('8.8.8.8.8.8.8', 492, 190);
  ctx.fillStyle = '#16231a';
  ctx.fillText('0.2588190', 492, 190);
  ctx.font = '600 30px "JetBrains Mono", "Courier New", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('sin(π÷12)', 22, 100);
  ctx.font = '700 20px "JetBrains Mono", "Courier New", monospace';
  ctx.fillText('D   STAT   M   ▲', 22, 38);
  ctx.textAlign = 'right';
  ctx.fillText('R² 0.9189', 492, 38);
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  tex.anisotropy = 4;
  return tex;
}

export function labelTexture(lines, color) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 96);
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  ctx.font = '700 40px "Space Grotesk", "Segoe UI", Arial, sans-serif';
  ctx.fillText(lines[0], 8, 34);
  ctx.font = '600 22px "JetBrains Mono", "Courier New", monospace';
  ctx.fillText(lines[1], 10, 74);
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  tex.anisotropy = 4;
  return tex;
}

export function marbleTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const base = ctx.createLinearGradient(0, 0, size, 0);
  base.addColorStop(0, '#0a2a5e');
  base.addColorStop(0.5, '#0d3b82');
  base.addColorStop(1, '#0a2a5e');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  const palette = ['rgba(56,140,255,0.22)', 'rgba(5,18,48,0.32)', 'rgba(120,190,255,0.16)', 'rgba(8,60,130,0.3)'];
  for (let i = 0; i < 46; i += 1) {
    const y = Math.random() * size;
    const amp = 6 + Math.random() * 26;
    const freq = 0.006 + Math.random() * 0.012;
    const phase = Math.random() * Math.PI * 2;
    ctx.strokeStyle = palette[i % palette.length];
    ctx.lineWidth = 3 + Math.random() * 14;
    ctx.beginPath();
    for (let x = 0; x <= size; x += 8) {
      const yy = y + Math.sin(x * freq + phase) * amp + Math.sin(x * freq * 2.3 + phase * 1.7) * amp * 0.35;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}
