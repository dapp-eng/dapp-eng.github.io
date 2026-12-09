
function roundBox(geo) {
  const { width, height, depth } = geo.parameters;
  const half = [width / 2, height / 2, depth / 2];
  const r = Math.min(0.035, Math.min(width, height, depth) * 0.3);
  const out = new THREE.BoxGeometry(width, height, depth, 5, 5, 5);
  const pos = out.attributes.position;
  const normal = out.attributes.normal;
  const v = [0, 0, 0];
  for (let i = 0; i < pos.count; i += 1) {
    const d = [pos.getX(i), pos.getY(i), pos.getZ(i)].map((value, axis) => {
      const h = half[axis];
      const k = Math.round(((value + h) / (2 * h)) * 5);
      const p = [-h, -h + r * 0.3, -h + r, h - r, h - r * 0.3, h][k];
      v[axis] = Math.max(-h + r, Math.min(h - r, p));
      return p - v[axis];
    });
    const len = Math.hypot(...d) || 1;
    pos.setXYZ(i, v[0] + (d[0] / len) * r, v[1] + (d[1] / len) * r, v[2] + (d[2] / len) * r);
    normal.setXYZ(i, d[0] / len, d[1] / len, d[2] / len);
  }
  const faces = [[2, -1, 1, 1], [2, 1, 1, 1], [0, 1, 2, -1], [0, 1, 2, 1], [0, 1, 1, 1], [0, -1, 1, 1]];
  const uv = out.attributes.uv;
  for (let i = 0; i < pos.count; i += 1) {
    const [ua, us, va, vs] = faces[Math.floor(i / (pos.count / 6))];
    const q = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    uv.setXY(i, (q[ua] * us) / (2 * half[ua]) + 0.5, (q[va] * vs) / (2 * half[va]) + 0.5);
  }
  return out;
}

function surfaceTexture(kind) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f4f4f4';
  ctx.fillRect(0, 0, size, size);
  if (kind === 'metal') {
    for (let i = 0; i < 2600; i += 1) {
      const g = 214 + Math.floor(Math.random() * 42);
      ctx.fillStyle = `rgba(${g},${g},${g},${0.35 + Math.random() * 0.5})`;
      ctx.fillRect(Math.random() * size, Math.random() * size, 40 + Math.random() * 260, 1);
    }
    for (let i = 0; i < 700; i += 1) {
      const g = 170 + Math.floor(Math.random() * 40);
      ctx.fillStyle = `rgba(${g},${g},${g},0.25)`;
      ctx.fillRect(Math.random() * size, Math.random() * size, 20 + Math.random() * 120, 1);
    }
  } else if (kind === 'paper') {
    for (let i = 0; i < 5200; i += 1) {
      const g = 206 + Math.floor(Math.random() * 50);
      ctx.strokeStyle = `rgba(${g},${g},${g},0.55)`;
      ctx.lineWidth = 1;
      const x = Math.random() * size;
      const y = Math.random() * size;
      const a = Math.random() * Math.PI;
      const l = 2 + Math.random() * 8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      ctx.stroke();
    }
  } else if (kind === 'rubber') {
    for (let i = 0; i < 16000; i += 1) {
      const g = 188 + Math.floor(Math.random() * 68);
      ctx.fillStyle = `rgb(${g},${g},${g})`;
      ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
    }
  } else {
    for (let i = 0; i < 14000; i += 1) {
      const g = 214 + Math.floor(Math.random() * 42);
      ctx.fillStyle = `rgb(${g},${g},${g})`;
      ctx.fillRect(Math.random() * size, Math.random() * size, 1, 1);
    }
    for (let i = 0; i < 36; i += 1) {
      const r = 14 + Math.random() * 40;
      const x = Math.random() * size;
      const y = Math.random() * size;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, 'rgba(255,255,255,0.18)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

export function refineObjects(root) {
  const textures = {
    metal: surfaceTexture('metal'),
    plastic: surfaceTexture('plastic'),
    paper: surfaceTexture('paper'),
    rubber: surfaceTexture('rubber')
  };
  const cache = new Map();
  const done = new Set();
  root.traverse((mesh) => {
    if (!mesh.isMesh || mesh.isInstancedMesh) return;
    const geo = mesh.geometry;
    const p = geo.parameters;
    if (geo.type === 'BoxGeometry' && Math.min(p.width, p.height, p.depth) > 0.03 && p.width < 8) {
      if (!cache.has(geo)) cache.set(geo, roundBox(geo));
      mesh.geometry = cache.get(geo);
    }
    [].concat(mesh.material).forEach((m) => {
      if (!m.isMeshStandardMaterial || m.transparent || done.has(m)) return;
      done.add(m);
      if (m.map) {
        if (!m.bumpMap && !m.emissiveMap) { m.bumpMap = m.map; m.bumpScale = 0.004; }
      } else {
        const dark = m.color.r + m.color.g + m.color.b < 0.9;
        const kind = m.metalness >= 0.4 ? 'metal' : m.roughness >= 0.85 && dark ? 'rubber' : m.roughness >= 0.7 ? 'paper' : 'plastic';
        m.map = m.bumpMap = textures[kind];
        m.bumpScale = kind === 'metal' ? 0.0022 : kind === 'rubber' ? 0.006 : kind === 'plastic' ? 0.0028 : 0.004;
        if (kind === 'metal') m.roughnessMap = textures.metal;
      }
      m.needsUpdate = true;
    });
  });
}

export function studioEnvironment(renderer) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, 128);
  sky.addColorStop(0, '#f8fbff');
  sky.addColorStop(0.4, '#60a5fa');
  sky.addColorStop(0.55, '#0f294d');
  sky.addColorStop(1, '#040d1b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(40, 14, 60, 22);
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(155, 18, 65, 18);
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.encoding = THREE.sRGBEncoding;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromEquirectangular(tex).texture;
  tex.dispose();
  pmrem.dispose();
  return env;
}
