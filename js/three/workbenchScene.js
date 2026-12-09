import {
  createMatGlowMaterial,
  createFresnelLensMaterial,
  createLampConeMaterial
} from '../shaders/workbenchShaders.js';
import { refineObjects } from './realism.js';
import { softBox, keycapGeometry, legendPlane, solarTexture, lcdTexture, labelTexture } from './parts.js';
import { LITE, dprCap } from '../systems/perf.js';
import { sunProfileAt, nightProfile, cloneProfile, approachProfile, writeSunCss } from '../systems/sunProfile.js';

function createStudioEnvironmentTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');

  const sky = ctx.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, '#f8fbff');
  sky.addColorStop(0.38, '#60a5fa');
  sky.addColorStop(0.52, '#0f294d');
  sky.addColorStop(1, '#040d1b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(85, 28, 120, 42);
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(310, 36, 130, 36);

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function createRoundedRectShape(THREE, w, h, r) {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

function createWoodTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#925a2b';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 110; i++) {
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(62, 34, 14, 0.22)' : 'rgba(224, 178, 128, 0.16)';
    ctx.lineWidth = 1 + (i % 3);
    ctx.beginPath();
    const x = (i * 5) % 512;
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + 12, 160, x - 14, 340, x + 4, 512);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function createDeskSlabTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0c1626';
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? 'rgba(255,255,255,0.015)' : 'rgba(0,0,0,0.03)';
    ctx.fillRect(0, y, 512, 3);
  }
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.14)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 1.5, 1.5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

const SUN_PATH = [[5, -10, 3.2, 0], [8, -8, 5.5, 1], [13, -1.2, 11, 3], [17, 9.2, 4.2, -1.5], [18.5, 10.5, 3, -2.5]];
const SUN_HOURS = { morning: 8, afternoon: 13, golden: 17 };

function sunPositionAt(hour) {
  const next = SUN_PATH.findIndex((k) => k[0] >= hour);
  if (next <= 0) return SUN_PATH[next === 0 ? 0 : SUN_PATH.length - 1].slice(1);
  const a = SUN_PATH[next - 1];
  const b = SUN_PATH[next];
  const f = (hour - a[0]) / (b[0] - a[0]);
  return [1, 2, 3].map((i) => a[i] + (b[i] - a[i]) * f);
}

export function initWorkbenchScene(onSelectSection, onLampToggle, onTimeSelect) {
  const canvas = document.getElementById('workbench-canvas');
  if (!canvas || typeof THREE === 'undefined') return null;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(dprCap(2));
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if (LITE) renderer.shadowMap.autoUpdate = false;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = createStudioEnvironmentTexture(THREE);
  const envMap = pmrem.fromEquirectangular(envTex).texture;
  scene.environment = envMap;
  envTex.dispose();
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(
    37,
    Math.max(canvas.clientWidth, 1) / Math.max(canvas.clientHeight, 1),
    0.1,
    100
  );
  const baseCamPos = new THREE.Vector3(0.35, 7.6, 8.7);
  camera.position.copy(baseCamPos);
  camera.lookAt(0.15, 0.15, 0.1);

  const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x0b2239, 0.85);
  scene.add(hemiLight);

  let curProfile = null;
  let tgtProfile = null;
  let envMats = [];
  let envScaleApplied = -1;

  const sunLight = new THREE.DirectionalLight(0xffffff, 1.3);
  sunLight.position.set(6, 10, 5);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = LITE ? 1024 : 2048;
  sunLight.shadow.mapSize.height = LITE ? 1024 : 2048;
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 28;
  const d = 7.5;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0004;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.55);
  rimLight.position.set(-7, 5, -6);
  scene.add(rimLight);

  const deskSpot = new THREE.SpotLight(0xffcf7d, 0, 15, Math.PI / 4, 0.55, 1.3);
  deskSpot.position.set(3.4, 2.35, -1.45);
  deskSpot.target.position.set(2.3, 0.0, -0.45);
  deskSpot.castShadow = true;
  deskSpot.shadow.mapSize.width = LITE ? 512 : 1024;
  deskSpot.shadow.mapSize.height = LITE ? 512 : 1024;
  scene.add(deskSpot);
  scene.add(deskSpot.target);

  const workbenchGroup = new THREE.Group();
  scene.add(workbenchGroup);

  const deskTable = new THREE.Mesh(
    new THREE.BoxGeometry(16, 0.22, 11.5),
    new THREE.MeshStandardMaterial({
      map: createDeskSlabTexture(THREE),
      roughness: 0.72,
      metalness: 0.14
    })
  );
  deskTable.position.y = -0.22;
  deskTable.receiveShadow = true;
  workbenchGroup.add(deskTable);

  function createMatTexture() {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 768;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0e376b';
    ctx.fillRect(0, 0, 1024, 768);

    ctx.strokeStyle = 'rgba(186, 230, 253, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 32; x < 1024; x += 16) {
      ctx.beginPath();
      ctx.moveTo(x, 24);
      ctx.lineTo(x, 744);
      ctx.stroke();
    }
    for (let y = 32; y < 768; y += 16) {
      ctx.beginPath();
      ctx.moveTo(24, y);
      ctx.lineTo(1000, y);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(186, 230, 253, 0.22)';
    ctx.lineWidth = 1.5;
    for (let x = 32; x < 1024; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 24);
      ctx.lineTo(x, 744);
      ctx.stroke();
    }
    for (let y = 32; y < 768; y += 64) {
      ctx.beginPath();
      ctx.moveTo(24, y);
      ctx.lineTo(1000, y);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(224, 242, 254, 0.5)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(24, 24, 976, 720);

    ctx.fillStyle = 'rgba(224, 242, 254, 0.78)';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('DATA SCIENCE MAT // 01', 42, 54);
    ctx.fillText('SCALE 1:1 · GRID 10MM', 772, 726);

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  const cuttingMat = new THREE.Mesh(
    new THREE.BoxGeometry(10.4, 0.1, 7.4),
    new THREE.MeshStandardMaterial({
      map: createMatTexture(),
      roughness: 0.74,
      metalness: 0.08
    })
  );
  cuttingMat.receiveShadow = true;
  cuttingMat.castShadow = true;
  cuttingMat.position.y = -0.05;
  workbenchGroup.add(cuttingMat);

  const matShaderMat = createMatGlowMaterial(THREE);
  const matShaderOverlay = new THREE.Mesh(new THREE.PlaneGeometry(10.3, 7.3), matShaderMat);
  matShaderOverlay.rotation.x = -Math.PI / 2;
  matShaderOverlay.position.y = 0.004;
  workbenchGroup.add(matShaderOverlay);

  const interactiveItems = [];
  function registerInteractive(meshGroup, meta) {
    meshGroup.userData.meta = meta;
    meshGroup.userData.baseScale = meshGroup.scale.x || 1;
    meshGroup.traverse((child) => {
      if (child.isMesh) {
        child.userData.rootGroup = meshGroup;
      }
    });
    interactiveItems.push(meshGroup);
  }

  const aluminumMat = new THREE.MeshStandardMaterial({ color: 0xc2cfe0, roughness: 0.22, metalness: 0.9 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x111a2b, roughness: 0.3, metalness: 0.72 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.95, roughness: 0.12 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe6980c, metalness: 0.9, roughness: 0.18 });

  const laptopGroup = new THREE.Group();
  laptopGroup.position.set(-3.05, 0.02, -1.85);
  laptopGroup.rotation.y = 0.34;

  const laptopShape = createRoundedRectShape(THREE, 2.38, 1.62, 0.09);
  const laptopChassisGeo = new THREE.ExtrudeGeometry(laptopShape, {
    depth: 0.07,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 3
  });
  laptopChassisGeo.rotateX(Math.PI / 2);
  const laptopBase = new THREE.Mesh(laptopChassisGeo, aluminumMat);
  laptopBase.position.y = 0.07;
  laptopBase.castShadow = true;
  laptopBase.receiveShadow = true;
  laptopGroup.add(laptopBase);

  const kbWell = new THREE.Mesh(
    new THREE.BoxGeometry(2.04, 0.012, 0.78),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65, metalness: 0.25 })
  );
  kbWell.position.set(0, 0.082, -0.22);
  laptopGroup.add(kbWell);

  const chicletGeo = softBox(0.135, 0.02, 0.11, 0.014);
  const chicletMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.2 });
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 12; c++) {
      const k = new THREE.Mesh(chicletGeo, chicletMat);
      k.position.set(-0.88 + c * 0.16, 0.088, -0.52 + r * 0.145);
      laptopGroup.add(k);
    }
  }

  const trackpad = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.01, 0.5),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.22, metalness: 0.55 })
  );
  trackpad.position.set(0, 0.082, 0.48);
  laptopGroup.add(trackpad);

  const hinge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.036, 1.84, 16),
    darkMetalMat
  );
  hinge.rotation.z = Math.PI / 2;
  hinge.position.set(0, 0.085, -0.78);
  laptopGroup.add(hinge);

  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 640;
  screenCanvas.height = 400;
  const sCtx = screenCanvas.getContext('2d');
  const screenTex = new THREE.CanvasTexture(screenCanvas);
  screenTex.encoding = THREE.sRGBEncoding;

  function drawLaptopScreen(t) {
    sCtx.fillStyle = '#071b36';
    sCtx.fillRect(0, 0, 640, 400);

    sCtx.fillStyle = '#0f2d56';
    sCtx.fillRect(18, 18, 604, 42);
    sCtx.fillStyle = '#38bdf8';
    sCtx.font = 'bold 17px monospace';
    sCtx.fillText('TELEMETRY // GNN & FORECASTING', 34, 45);

    sCtx.strokeStyle = 'rgba(147, 197, 253, 0.16)';
    sCtx.lineWidth = 1;
    for (let y = 94; y <= 340; y += 48) {
      sCtx.beginPath();
      sCtx.moveTo(28, y);
      sCtx.lineTo(392, y);
      sCtx.stroke();
    }

    sCtx.strokeStyle = '#38bdf8';
    sCtx.lineWidth = 3.5;
    sCtx.beginPath();
    for (let i = 0; i <= 32; i++) {
      const x = 32 + i * 11;
      const y = 236 - Math.sin(i * 0.34 + t * 2.3) * 40 - i * 2.4;
      if (i === 0) sCtx.moveTo(x, y);
      else sCtx.lineTo(x, y);
    }
    sCtx.stroke();

    sCtx.strokeStyle = '#fbbf24';
    sCtx.lineWidth = 2.8;
    sCtx.beginPath();
    for (let i = 0; i <= 32; i++) {
      const x = 32 + i * 11;
      const y = 270 - Math.cos(i * 0.28 + t * 1.8) * 30 - i * 1.6;
      if (i === 0) sCtx.moveTo(x, y);
      else sCtx.lineTo(x, y);
    }
    sCtx.stroke();

    sCtx.fillStyle = '#113463';
    sCtx.fillRect(416, 82, 200, 276);
    sCtx.strokeStyle = 'rgba(56, 189, 248, 0.32)';
    sCtx.strokeRect(416, 82, 200, 276);
    sCtx.fillStyle = '#e0f2fe';
    sCtx.font = 'bold 17px monospace';
    sCtx.fillText('R2: 0.9189', 436, 126);
    sCtx.fillText('AUC: 0.895', 436, 170);
    sCtx.fillText('GPA: 3.94', 436, 214);
    sCtx.fillStyle = '#34d399';
    sCtx.fillText('ACTIVE MODEL', 436, 272);

    screenTex.needsUpdate = true;
  }
  drawLaptopScreen(0);

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.085, -0.78);
  lidPivot.rotation.x = -0.34;

  const lidShape = createRoundedRectShape(THREE, 2.38, 1.54, 0.08);
  const lidGeo = new THREE.ExtrudeGeometry(lidShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2
  });
  const lidBack = new THREE.Mesh(lidGeo, aluminumMat);
  lidBack.position.set(0, 0.77, -0.02);
  lidBack.castShadow = true;
  lidPivot.add(lidBack);

  const screenBezel = new THREE.Mesh(
    new THREE.PlaneGeometry(2.26, 1.44),
    new THREE.MeshStandardMaterial({ color: 0x050a14, roughness: 0.14, metalness: 0.45 })
  );
  screenBezel.position.set(0, 0.77, 0.032);
  lidPivot.add(screenBezel);

  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.14, 1.32),
    new THREE.MeshBasicMaterial({ map: screenTex })
  );
  screenMesh.position.set(0, 0.77, 0.035);
  lidPivot.add(screenMesh);

  const camDot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.005, 12),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  camDot.rotation.x = Math.PI / 2;
  camDot.position.set(0, 1.46, 0.035);
  lidPivot.add(camDot);

  laptopGroup.add(lidPivot);
  workbenchGroup.add(laptopGroup);

  registerInteractive(laptopGroup, {
    title: 'Workstation Laptop',
    desc: 'Drag across mat or click to inspect 21+ AI models',
    section: '#projects',
    draggable: true
  });

  const kbGroup = new THREE.Group();
  kbGroup.position.set(-2.65, 0.03, 1.85);
  kbGroup.rotation.y = 0.2;
  kbGroup.rotation.x = 0.055;

  const kbCaseMat = new THREE.MeshStandardMaterial({ color: 0x1a2536, roughness: 0.36, metalness: 0.82 });
  const kbBody = new THREE.Mesh(softBox(2.34, 0.1, 0.98, 0.045), kbCaseMat);
  kbBody.position.y = 0.02;
  kbBody.castShadow = true;
  kbBody.receiveShadow = true;
  kbGroup.add(kbBody);

  [
    [2.34, 0.05, 0.12, 0, -0.43],
    [2.34, 0.05, 0.12, 0, 0.43],
    [0.12, 0.05, 0.98, -1.11, 0],
    [0.12, 0.05, 0.98, 1.11, 0]
  ].forEach(([rw, rh, rd, rx, rz]) => {
    const rim = new THREE.Mesh(softBox(rw, rh, rd, 0.02), kbCaseMat);
    rim.position.set(rx, 0.095, rz);
    rim.castShadow = true;
    kbGroup.add(rim);
  });

  const kbPlate = new THREE.Mesh(
    softBox(2.1, 0.02, 0.74, 0.008),
    new THREE.MeshStandardMaterial({ color: 0x0b1320, roughness: 0.55, metalness: 0.45 })
  );
  kbPlate.position.y = 0.078;
  kbGroup.add(kbPlate);

  const housingGeo = softBox(0.115, 0.03, 0.115, 0.012);
  const housingMat = new THREE.MeshStandardMaterial({ color: 0x232c3b, roughness: 0.5, metalness: 0.1 });
  const capMats = new Map();
  const capMat = (color) => {
    if (!capMats.has(color)) capMats.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.02 }));
    return capMats.get(color);
  };
  const capGeos = new Map();
  const capGeo = (w) => {
    if (!capGeos.has(w)) capGeos.set(w, keycapGeometry(w, 0.165, 0.065));
    return capGeos.get(w);
  };

  const keyLegends = [
    ['ESC', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'DEL'],
    ['TAB', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'PGUP'],
    ['CAPS', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'ENTER'],
    ['SHIFT', 'CTRL', 'ALT', '', '', '', '', '', 'FN', 'ALT', 'CTRL']
  ];

  const keycaps = [];
  const capBaseY = 0.1445;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 11; c++) {
      const isSpace = r === 3 && c >= 3 && c <= 7;
      if (isSpace && c !== 3) continue;
      const isEsc = r === 0 && c === 0;
      const isEnter = r === 2 && c === 10;
      const isModifier = c === 0 || c === 10 || r === 3;
      const color = isEsc ? 0xd62828 : isEnter ? 0xf59e0b : isSpace ? 0x1d6fe8 : isModifier ? 0x374357 : 0xeceff4;
      const legendColor = isEsc ? '#ffffff' : isEnter ? '#2b1a05' : isModifier ? '#e6ebf2' : '#1f2937';
      const width = isSpace ? 0.885 : 0.165;
      const x = isSpace ? 0 : -0.9 + c * 0.18;
      const z = -0.27 + r * 0.18;

      const housing = new THREE.Mesh(housingGeo, housingMat);
      housing.position.set(x, 0.093, z);
      kbGroup.add(housing);

      const key = new THREE.Mesh(capGeo(width), capMat(color));
      key.position.set(x, capBaseY, z);
      key.castShadow = true;
      key.userData.baseY = capBaseY;
      key.userData.pressPulse = 0;
      const text = keyLegends[r][c];
      if (text) key.add(legendPlane(text, legendColor, 0.1, 0.085, 0.03));
      kbGroup.add(key);
      keycaps.push(key);
    }
  }

  const kbPort = new THREE.Mesh(softBox(0.13, 0.045, 0.03, 0.012), new THREE.MeshStandardMaterial({ color: 0x05070c, roughness: 0.8, metalness: 0.2 }));
  kbPort.position.set(-0.82, 0.03, -0.485);
  kbGroup.add(kbPort);

  const plugMetal = new THREE.Mesh(softBox(0.09, 0.03, 0.1, 0.012), new THREE.MeshStandardMaterial({ color: 0xd5dde8, roughness: 0.22, metalness: 0.95 }));
  plugMetal.position.set(-0.82, 0.03, -0.54);
  kbGroup.add(plugMetal);

  const plugMold = new THREE.Mesh(softBox(0.105, 0.05, 0.075, 0.022), new THREE.MeshStandardMaterial({ color: 0x0f1623, roughness: 0.55, metalness: 0.05 }));
  plugMold.position.set(-0.82, 0.03, -0.615);
  plugMold.castShadow = true;
  kbGroup.add(plugMold);

  const cablePts = [];
  for (let i = 0; i <= 48; i++) {
    const t = i / 48;
    const x = -0.82 + t * 0.55;
    const y = 0.03 + Math.sin(t * Math.PI * 10) * 0.025;
    const z = -0.64 - Math.cos(t * Math.PI * 10) * 0.025 - t * 0.08 + 0.025;
    cablePts.push(new THREE.Vector3(x, y, z));
  }
  const cableMesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cablePts), 96, 0.018, 12, false),
    new THREE.MeshStandardMaterial({ color: 0x2aa9ea, roughness: 0.82, metalness: 0.02 })
  );
  cableMesh.castShadow = true;
  kbGroup.add(cableMesh);

  workbenchGroup.add(kbGroup);

  registerInteractive(kbGroup, {
    title: 'Mechanical Keyboard 65%',
    desc: 'Drag across mat or click to jump to Technical Ecosystem',
    section: '#skills',
    draggable: true
  });

  const calcGroup = new THREE.Group();
  calcGroup.position.set(3.05, 0.03, 2.15);
  calcGroup.rotation.y = -0.28;

  const calcBody = new THREE.Mesh(
    softBox(1.1, 0.14, 1.7, 0.07),
    new THREE.MeshStandardMaterial({ color: 0x151b28, roughness: 0.5, metalness: 0.06 })
  );
  calcBody.position.y = 0.04;
  calcBody.castShadow = true;
  calcBody.receiveShadow = true;
  calcGroup.add(calcBody);

  const calcFace = new THREE.Mesh(
    softBox(1.02, 0.02, 1.62, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x252e40, roughness: 0.42, metalness: 0.1 })
  );
  calcFace.position.y = 0.108;
  calcFace.receiveShadow = true;
  calcGroup.add(calcFace);

  const lcdBezel = new THREE.Mesh(
    softBox(0.9, 0.02, 0.46, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x06090f, roughness: 0.3, metalness: 0.3 })
  );
  lcdBezel.position.set(0, 0.124, -0.42);
  calcGroup.add(lcdBezel);

  const lcdGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.82, 0.37),
    new THREE.MeshStandardMaterial({ map: lcdTexture(), roughness: 0.3, metalness: 0.05 })
  );
  lcdGlass.rotation.x = -Math.PI / 2;
  lcdGlass.position.set(0, 0.1345, -0.42);
  calcGroup.add(lcdGlass);

  const lcdSheen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.82, 0.37),
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.08,
      roughness: 0.04,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      depthWrite: false
    })
  );
  lcdSheen.rotation.x = -Math.PI / 2;
  lcdSheen.position.set(0, 0.1356, -0.42);
  calcGroup.add(lcdSheen);

  const solarFrame = new THREE.Mesh(
    softBox(0.5, 0.018, 0.14, 0.012),
    new THREE.MeshStandardMaterial({ color: 0x0b0f18, roughness: 0.4, metalness: 0.5 })
  );
  solarFrame.position.set(0.24, 0.125, -0.73);
  calcGroup.add(solarFrame);

  const solarPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.44, 0.1),
    new THREE.MeshStandardMaterial({ map: solarTexture(), roughness: 0.18, metalness: 0.6 })
  );
  solarPanel.rotation.x = -Math.PI / 2;
  solarPanel.position.set(0.24, 0.1345, -0.73);
  calcGroup.add(solarPanel);

  const calcBrand = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.079),
    new THREE.MeshStandardMaterial({
      map: labelTexture(['DATALAB', 'SCIENTIFIC \u00b7 991DS'], '#cfd8e6'),
      transparent: true,
      roughness: 0.6,
      depthWrite: false
    })
  );
  calcBrand.rotation.x = -Math.PI / 2;
  calcBrand.position.set(-0.27, 0.1192, -0.73);
  calcGroup.add(calcBrand);

  const calcKey = (text, x, z, w, d, h, color, legendColor) => {
    const key = new THREE.Mesh(
      softBox(w, h, d, Math.min(0.022, h * 0.5)),
      new THREE.MeshStandardMaterial({ color, roughness: 0.46, metalness: 0.04 })
    );
    key.position.set(x, 0.118 + h / 2, z);
    key.castShadow = true;
    key.add(legendPlane(text, legendColor, w * 0.72, d * 0.72, h / 2 + 0.0006));
    calcGroup.add(key);
  };

  [['SIN', 'COS', 'TAN', 'LOG', 'LN'], ['X\u00b2', '\u221a', '\u03c0', '(', ')']].forEach((row, r) => {
    row.forEach((text, c) => calcKey(text, -0.4 + c * 0.2, -0.05 + r * 0.1, 0.15, 0.075, 0.03, 0x2d3648, '#cbd5e1'));
  });

  const calcLegends = [
    ['7', '8', '9', 'DEL', 'AC'],
    ['4', '5', '6', '\u00d7', '\u00f7'],
    ['1', '2', '3', '+', '\u2212'],
    ['0', '.', 'EXP', 'ANS', '=']
  ];
  calcLegends.forEach((row, r) => {
    row.forEach((text, c) => {
      const isDigit = /^[0-9.]$/.test(text);
      const isClear = text === 'DEL' || text === 'AC';
      const isEquals = text === '=';
      const color = isEquals ? 0x1d6fe8 : isClear ? 0xd97706 : isDigit ? 0xe4e8ef : 0x566075;
      const legendColor = isDigit ? '#111827' : '#ffffff';
      calcKey(text, -0.4 + c * 0.2, 0.2 + r * 0.16, 0.15, 0.14, 0.04, color, legendColor);
    });
  });
  workbenchGroup.add(calcGroup);

  registerInteractive(calcGroup, {
    title: 'Scientific Data Module',
    desc: 'Drag across mat or click to explore Awards',
    section: '#achievements',
    draggable: true
  });

  const magGroup = new THREE.Group();
  magGroup.position.set(-0.25, 0.09, 2.22);
  magGroup.rotation.y = 0.42;

  const magRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.055, 20, 54),
    chromeMat
  );
  magRing.rotation.x = Math.PI / 2;
  magRing.castShadow = true;
  magGroup.add(magRing);

  const innerRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.02, 12, 48),
    brassMat
  );
  innerRim.rotation.x = Math.PI / 2;
  magGroup.add(innerRim);

  const magLens = new THREE.Mesh(
    new THREE.SphereGeometry(0.425, 32, 16),
    createFresnelLensMaterial(THREE)
  );
  magLens.scale.y = 0.16;
  magGroup.add(magLens);

  const ferrule = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.065, 0.14, 18),
    brassMat
  );
  ferrule.rotation.z = Math.PI / 2;
  ferrule.position.set(0.54, 0, 0);
  magGroup.add(ferrule);

  const magHandle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.056, 0.072, 0.86, 20),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.48, metalness: 0.25 })
  );
  magHandle.rotation.z = Math.PI / 2;
  magHandle.position.set(1.02, 0, 0);
  magHandle.castShadow = true;
  magGroup.add(magHandle);

  const gripMat = new THREE.MeshStandardMaterial({ color: 0x0b1220, roughness: 0.9, metalness: 0.02 });
  for (let i = 0; i < 7; i++) {
    const gripRing = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.011, 8, 28), gripMat);
    gripRing.rotation.y = Math.PI / 2;
    gripRing.position.set(0.74 + i * 0.1, 0, 0);
    magGroup.add(gripRing);
  }
  const handleCap = new THREE.Mesh(new THREE.SphereGeometry(0.07, 18, 14), brassMat);
  handleCap.position.set(1.45, 0, 0);
  handleCap.scale.set(0.8, 1, 1);
  magGroup.add(handleCap);
  workbenchGroup.add(magGroup);

  registerInteractive(magGroup, {
    title: 'Fresnel Pattern Magnifier',
    desc: 'Drag freely across the mat or click to view Experience',
    section: '#experience',
    draggable: true
  });

  const clipGroup = new THREE.Group();
  clipGroup.position.set(3.55, 0.02, 0.12);
  clipGroup.rotation.y = -0.24;

  const boardShape = createRoundedRectShape(THREE, 1.48, 1.96, 0.08);
  const boardGeo = new THREE.ExtrudeGeometry(boardShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2
  });
  boardGeo.rotateX(Math.PI / 2);
  const board = new THREE.Mesh(
    boardGeo,
    new THREE.MeshStandardMaterial({ map: createWoodTexture(THREE), roughness: 0.68, metalness: 0.05 })
  );
  board.position.y = 0.04;
  board.castShadow = true;
  board.receiveShadow = true;
  clipGroup.add(board);

  const sheetUnder1 = new THREE.Mesh(
    new THREE.BoxGeometry(1.26, 0.012, 1.66),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.9 })
  );
  sheetUnder1.position.set(0.01, 0.052, 0.06);
  sheetUnder1.rotation.y = -0.02;
  clipGroup.add(sheetUnder1);

  const paperCanvas = document.createElement('canvas');
  paperCanvas.width = 384;
  paperCanvas.height = 480;
  const pCtx = paperCanvas.getContext('2d');
  pCtx.fillStyle = '#fffdf7';
  pCtx.fillRect(0, 0, 384, 480);
  pCtx.fillStyle = 'rgba(220, 38, 38, 0.25)';
  pCtx.fillRect(46, 0, 2, 480);
  pCtx.strokeStyle = 'rgba(29, 111, 232, 0.16)';
  pCtx.lineWidth = 1.5;
  for (let y = 52; y < 450; y += 30) {
    pCtx.beginPath();
    pCtx.moveTo(22, y);
    pCtx.lineTo(362, y);
    pCtx.stroke();
  }
  pCtx.fillStyle = '#1d6fe8';
  pCtx.font = 'bold 22px monospace';
  pCtx.fillText('GNN FOLD AUDIT', 56, 42);
  pCtx.fillStyle = '#0f172a';
  pCtx.font = '18px monospace';
  pCtx.fillText('GPA 3.94 / 4.00', 56, 78);
  pCtx.fillText('MUARA 88.6% CUT', 56, 108);
  pCtx.fillText('TRACE 0.095%', 56, 138);
  pCtx.fillStyle = '#059669';
  pCtx.fillText('R2 SCORE 0.9189', 56, 168);
  const paperTex = new THREE.CanvasTexture(paperCanvas);
  paperTex.encoding = THREE.sRGBEncoding;

  const paper = new THREE.Mesh(
    new THREE.BoxGeometry(1.26, 0.016, 1.66),
    new THREE.MeshStandardMaterial({ map: paperTex, roughness: 0.88 })
  );
  paper.position.set(0, 0.065, 0.05);
  paper.receiveShadow = true;
  clipGroup.add(paper);

  const clipMetal = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.048, 0.18),
    chromeMat
  );
  clipMetal.position.set(0, 0.088, -0.82);
  clipMetal.castShadow = true;
  clipGroup.add(clipMetal);

  const clipWire = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.018, 10, 24, Math.PI),
    chromeMat
  );
  clipWire.position.set(0, 0.11, -0.89);
  clipGroup.add(clipWire);

  const sticky = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.016, 0.52),
    new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.78 })
  );
  sticky.position.set(0.3, 0.082, 0.42);
  sticky.rotation.y = 0.16;
  sticky.castShadow = true;
  clipGroup.add(sticky);

  const pushPinCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.058, 0.045, 0.05, 18),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.25, metalness: 0.15 })
  );
  pushPinCap.position.set(0.3, 0.125, 0.42);
  pushPinCap.castShadow = true;
  clipGroup.add(pushPinCap);

  workbenchGroup.add(clipGroup);

  registerInteractive(clipGroup, {
    title: 'Research Clipboard',
    desc: 'Drag across mat or click to inspect Profile',
    section: '#about',
    draggable: true
  });

  const idCardGroup = new THREE.Group();
  idCardGroup.position.set(-0.45, 0.02, -2.85);
  idCardGroup.rotation.y = 0.32;

  const ID_W = 1.0;
  const ID_H = 1.46;
  const idShape = createRoundedRectShape(THREE, 1.06, 1.52, 0.09);
  const idBaseGeo = new THREE.ExtrudeGeometry(idShape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 3
  });
  idBaseGeo.rotateX(Math.PI / 2);
  const idBase = new THREE.Mesh(
    idBaseGeo,
    new THREE.MeshPhysicalMaterial({
      color: 0xf1f5f9,
      roughness: 0.28,
      metalness: 0.04,
      clearcoat: 0.9,
      clearcoatRoughness: 0.18
    })
  );
  idBase.position.y = 0.028;
  idBase.castShadow = true;
  idBase.receiveShadow = true;
  idCardGroup.add(idBase);

  function makeRoundedFaceGeo(w, h, r) {
    const geo = new THREE.ShapeGeometry(createRoundedRectShape(THREE, w, h, r), 16);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i += 1) {
      uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
    }
    uv.needsUpdate = true;
    geo.rotateX(-Math.PI / 2);
    return geo;
  }

  const ID_CW = 390;
  const ID_CH = 570;
  const ID_SCALE = 2;
  const idCanvas = document.createElement('canvas');
  idCanvas.width = ID_CW * ID_SCALE;
  idCanvas.height = ID_CH * ID_SCALE;
  const idCtx = idCanvas.getContext('2d');

  const idLogoImg = new Image();
  const idPhotoImg = new Image();
  let idLogoReady = false;
  let idPhotoReady = false;

  function idRoundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function idSpacedText(ctx, text, x, y, spacing, align = 'left') {
    const chars = Array.from(window.__tr ? window.__tr(text) : text);
    const widths = chars.map((ch) => ctx.measureText(ch).width);
    const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
    let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
    ctx.textAlign = 'left';
    chars.forEach((ch, i) => {
      ctx.fillText(ch, cx, y);
      cx += widths[i] + spacing;
    });
    return total;
  }

  function drawIdCard() {
    const ctx = idCtx;
    const W = ID_CW;
    const H = ID_CH;
    ctx.setTransform(ID_SCALE, 0, 0, ID_SCALE, 0, 0);
    ctx.clearRect(0, 0, W, H);

    idRoundRectPath(ctx, 0, 0, W, H, 26);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    const hdrH = 212;
    const hdrGrad = ctx.createLinearGradient(0, 0, W, hdrH);
    hdrGrad.addColorStop(0, '#07224d');
    hdrGrad.addColorStop(1, '#0b2f69');
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, hdrH * 0.74);
    ctx.lineTo(W / 2, hdrH);
    ctx.lineTo(0, hdrH * 0.74);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = hdrGrad;
    ctx.fillRect(0, 0, W, hdrH);

    ctx.strokeStyle = 'rgba(147,197,253,0.07)';
    ctx.lineWidth = 1;
    for (let gx = 0; gx <= W; gx += 26) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, hdrH);
      ctx.stroke();
    }
    for (let gy = 0; gy <= hdrH; gy += 26) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(W, gy);
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(W - 28, hdrH * 0.74 + 6);
    ctx.rotate((-23 * Math.PI) / 180);
    const stripeGrad = ctx.createLinearGradient(-110, 0, 110, 0);
    stripeGrad.addColorStop(0, '#1d6fe8');
    stripeGrad.addColorStop(1, '#38bdf8');
    ctx.fillStyle = stripeGrad;
    ctx.globalAlpha = 0.92;
    ctx.fillRect(-110, -11, 230, 22);
    ctx.restore();
    ctx.restore();

    idRoundRectPath(ctx, W / 2 - 28, 16, 56, 11, 5.5);
    ctx.fillStyle = '#e2e8f0';
    ctx.fill();
    ctx.strokeStyle = 'rgba(15,23,42,0.35)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    idRoundRectPath(ctx, W / 2 - 25, 19, 50, 5, 2.5);
    ctx.fillStyle = 'rgba(7,18,40,0.55)';
    ctx.fill();

    ctx.font = '700 24px "Space Grotesk", system-ui, sans-serif';
    const crestTitleW = (() => {
      const chars = Array.from('UNESA');
      return chars.reduce((a, ch) => a + ctx.measureText(ch).width, 0) + 3.2 * 4;
    })();
    ctx.font = '600 10.5px "JetBrains Mono", monospace';
    const crestSubW = Array.from('FMIPA · LAB BIG DATA').reduce((a, ch) => a + ctx.measureText(ch).width, 0) + 1.2 * 19;
    const crestTextW = Math.max(crestTitleW, crestSubW);
    const logoSize = 46;
    const crestTotal = logoSize + 11 + crestTextW;
    const crestX = (W - crestTotal) / 2;
    if (idLogoReady) {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.35)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetY = 2;
      const lr = Math.min(logoSize / idLogoImg.width, logoSize / idLogoImg.height);
      const lw = idLogoImg.width * lr;
      const lh = idLogoImg.height * lr;
      ctx.drawImage(idLogoImg, crestX + (logoSize - lw) / 2, 40 + (logoSize - lh) / 2, lw, lh);
      ctx.restore();
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 24px "Space Grotesk", system-ui, sans-serif';
    idSpacedText(ctx, 'UNESA', crestX + logoSize + 11, 66, 3.2);
    ctx.fillStyle = '#bae6fd';
    ctx.font = '600 10.5px "JetBrains Mono", monospace';
    idSpacedText(ctx, 'FMIPA · LAB BIG DATA', crestX + logoSize + 11, 84, 1.2);

    ctx.fillStyle = '#93c5fd';
    ctx.font = '600 10px "JetBrains Mono", monospace';
    idSpacedText(ctx, 'RESEARCH · ANALYTICS · IMPACT', W / 2, 122, 2.2, 'center');

    const ax = W / 2;
    const ay = 218;
    ctx.save();
    ctx.shadowColor = 'rgba(7,29,64,0.34)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 8;
    ctx.beginPath();
    ctx.arc(ax, ay, 80, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(ax, ay, 76, 0, Math.PI * 2);
    ctx.fillStyle = '#1d6fe8';
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(ax, ay, 71, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(ax - 71, ay - 71, 142, 142);
    if (idPhotoReady) {
      const box = 142;
      const sc = Math.max(box / idPhotoImg.width, box / idPhotoImg.height);
      const dw = idPhotoImg.width * sc;
      const dh = idPhotoImg.height * sc;
      ctx.drawImage(idPhotoImg, ax - dw / 2, ay - 71, dw, dh);
    }
    ctx.restore();

    ctx.fillStyle = '#07224d';
    ctx.font = '700 20px "Space Grotesk", system-ui, sans-serif';
    idSpacedText(ctx, 'DAFFA AHMAD PANGREKSA', W / 2, 330, 0.8, 'center');
    ctx.fillStyle = '#1d6fe8';
    ctx.font = '600 14px "Space Grotesk", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('B.Sc. Data Science · AI Researcher', W / 2, 353);

    const rows = [
      ['ID CODE', ': UNESA DS 024'],
      ['BATCH', ': 2024 to Present'],
      ['DIVISION', ': Big Data Analysis'],
      ['ACADEMIC', ': GPA 3.94 / 4.00']
    ];
    rows.forEach((row, i) => {
      const ry = 388 + i * 23;
      ctx.textAlign = 'left';
      ctx.font = '700 12.5px "JetBrains Mono", monospace';
      ctx.fillStyle = '#0f172a';
      ctx.fillText(row[0], 34, ry);
      ctx.font = '500 12.5px "JetBrains Mono", monospace';
      ctx.fillStyle = '#334155';
      ctx.fillText(row[1], 120, ry);
    });

    ctx.textAlign = 'left';
    ctx.fillStyle = '#0f172a';
    ctx.font = 'italic 28px "Instrument Serif", Georgia, serif';
    ctx.fillText('Daffa A. P.', 34, 512);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(32, 520);
    ctx.lineTo(160, 520);
    ctx.stroke();
    ctx.fillStyle = '#64748b';
    ctx.font = '600 9.5px "JetBrains Mono", monospace';
    idSpacedText(ctx, 'RESEARCHER', 34, 536, 1.6);

    ctx.fillStyle = '#1d6fe8';
    ctx.font = '700 11px "JetBrains Mono", monospace';
    idSpacedText(ctx, 'CLICK TO OPEN', 292, 540, 0.6, 'right');

    ctx.beginPath();
    ctx.moveTo(W, H);
    ctx.lineTo(W, H - 66);
    ctx.lineTo(W - 80, H);
    ctx.closePath();
    ctx.fillStyle = '#07224d';
    ctx.fill();
    ctx.fillStyle = 'rgba(147,197,253,0.55)';
    ctx.font = 'italic 700 20px "Instrument Serif", Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText('DS', W - 12, H - 12);

    ctx.restore();

    idRoundRectPath(ctx, 0.75, 0.75, W - 1.5, H - 1.5, 25);
    ctx.strokeStyle = 'rgba(13,43,82,0.22)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  drawIdCard();

  const idTex = new THREE.CanvasTexture(idCanvas);
  idTex.encoding = THREE.sRGBEncoding;
  idTex.anisotropy = 8;

  const idFaceMesh = new THREE.Mesh(
    makeRoundedFaceGeo(ID_W, ID_H, 0.06),
    new THREE.MeshPhysicalMaterial({
      map: idTex,
      roughness: 0.3,
      metalness: 0.02,
      clearcoat: 0.85,
      clearcoatRoughness: 0.2
    })
  );
  idFaceMesh.position.y = 0.0365;
  idFaceMesh.receiveShadow = true;
  idCardGroup.add(idFaceMesh);

  function loadIdImage(img, src, onReady) {
    img.onload = () => {
      onReady();
      drawIdCard();
      idTex.needsUpdate = true;
    };
    img.src = src;
  }
  loadIdImage(idPhotoImg, 'assets/images/profile.webp', () => { idPhotoReady = true; });
  loadIdImage(idLogoImg, 'assets/logos/unesa.webp', () => { idLogoReady = true; });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      drawIdCard();
      idTex.needsUpdate = true;
    });
  }

  const idMetalClip = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.045, 0.14),
    chromeMat
  );
  idMetalClip.position.set(0, 0.046, -0.7);
  idMetalClip.castShadow = true;
  idCardGroup.add(idMetalClip);

  const lanyardCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.05, -0.74),
    new THREE.Vector3(-0.28, 0.026, -1.0),
    new THREE.Vector3(-0.74, 0.018, -0.78),
    new THREE.Vector3(-0.98, 0.015, -0.24),
    new THREE.Vector3(-0.86, 0.014, 0.28),
    new THREE.Vector3(-1.1, 0.014, 0.56)
  ]);
  const lanyardStrapGeo = new THREE.TubeGeometry(lanyardCurve, 56, 0.046, 8, false);
  const lanyardStrap = new THREE.Mesh(
    lanyardStrapGeo,
    new THREE.MeshStandardMaterial({ color: 0x1d6fe8, roughness: 0.72, metalness: 0.08 })
  );
  lanyardStrap.scale.y = 0.25;
  lanyardStrap.castShadow = true;
  lanyardStrap.receiveShadow = true;
  idCardGroup.add(lanyardStrap);

  const lanyardTip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.07, 12),
    chromeMat
  );
  lanyardTip.rotation.z = Math.PI / 4;
  lanyardTip.position.set(-1.1, 0.016, 0.56);
  idCardGroup.add(lanyardTip);

  workbenchGroup.add(idCardGroup);

  registerInteractive(idCardGroup, {
    title: 'Researcher ID Card',
    desc: 'Drag across mat or click to view interactive flip ID Card',
    section: '#lanyard-card-wrap',
    draggable: true
  });

  const lampGroup = new THREE.Group();
  lampGroup.position.set(4.35, 0.04, -1.75);
  lampGroup.rotation.y = 0.28;

  const lampMat = new THREE.MeshPhysicalMaterial({
    color: 0x1453ba,
    roughness: 0.2,
    metalness: 0.52,
    clearcoat: 0.78,
    clearcoatRoughness: 0.14
  });

  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.1, 36), lampMat);
  lampBase.castShadow = true;
  lampBase.receiveShadow = true;
  lampGroup.add(lampBase);

  const baseStep = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.06, 28), darkMetalMat);
  baseStep.position.y = 0.07;
  lampGroup.add(baseStep);

  const dialKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 20), brassMat);
  dialKnob.position.set(-0.24, 0.07, 0.16);
  lampGroup.add(dialKnob);

  const lowerPivot = new THREE.Group();
  lowerPivot.position.set(0, 0.1, 0);
  lowerPivot.rotation.z = -0.26;
  lampGroup.add(lowerPivot);

  lowerPivot.add(new THREE.Mesh(new THREE.SphereGeometry(0.085, 20, 20), brassMat));

  const strutGeo = new THREE.CylinderGeometry(0.026, 0.026, 1.54, 14);
  const strutL = new THREE.Mesh(strutGeo, chromeMat);
  strutL.position.set(0, 0.77, -0.05);
  strutL.castShadow = true;
  lowerPivot.add(strutL);

  const strutR = new THREE.Mesh(strutGeo, chromeMat);
  strutR.position.set(0, 0.77, 0.05);
  strutR.castShadow = true;
  lowerPivot.add(strutR);

  const upperPivot = new THREE.Group();
  upperPivot.position.set(0, 1.54, 0);
  upperPivot.rotation.z = 1.32;
  lowerPivot.add(upperPivot);

  upperPivot.add(new THREE.Mesh(new THREE.SphereGeometry(0.082, 20, 20), lampMat));

  const arm2 = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.044, 1.34, 18), chromeMat);
  arm2.position.set(0, 0.67, 0);
  arm2.castShadow = true;
  upperPivot.add(arm2);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.34, 0);
  headPivot.rotation.z = -1.36;
  upperPivot.add(headPivot);

  const neckSwivel = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.075, 0.14, 20), brassMat);
  neckSwivel.position.set(0, 0.02, 0);
  headPivot.add(neckSwivel);

  const bellProfile = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.11, -0.03),
    new THREE.Vector2(0.17, -0.1),
    new THREE.Vector2(0.28, -0.24),
    new THREE.Vector2(0.45, -0.52),
    new THREE.Vector2(0.47, -0.56)
  ];
  const outerShade = new THREE.Mesh(
    new THREE.LatheGeometry(bellProfile, 36),
    new THREE.MeshPhysicalMaterial({
      color: 0x1453ba,
      roughness: 0.2,
      metalness: 0.48,
      clearcoat: 0.82,
      clearcoatRoughness: 0.12,
      side: THREE.FrontSide
    })
  );
  outerShade.castShadow = true;
  headPivot.add(outerShade);

  const innerShade = new THREE.Mesh(
    new THREE.LatheGeometry(bellProfile, 36),
    new THREE.MeshStandardMaterial({ color: 0xfef9e7, roughness: 0.4, metalness: 0.1, side: THREE.BackSide })
  );
  innerShade.scale.set(0.96, 0.98, 0.96);
  headPivot.add(innerShade);

  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xffc857,
    emissiveIntensity: 0.2
  });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.125, 20, 20), bulbMat);
  bulb.position.set(0, -0.38, 0);
  headPivot.add(bulb);

  const coneShaderMat = createLampConeMaterial(THREE);
  const volumetricCone = new THREE.Mesh(new THREE.ConeGeometry(1.18, 2.0, 28, 1, true), coneShaderMat);
  volumetricCone.position.set(0, -1.38, 0);
  volumetricCone.visible = false;
  headPivot.add(volumetricCone);

  workbenchGroup.add(lampGroup);

  registerInteractive(lampGroup, {
    title: 'Studio Desk Lamp',
    desc: 'Click to toggle lamp light ON or OFF',
    section: '__LAMP_TOGGLE__'
  });

  const clockGroup = new THREE.Group();
  clockGroup.position.set(2.2, 0.365, -2.3);
  clockGroup.rotation.y = -0.24;
  clockGroup.scale.set(1.25, 1.25, 1.25);

  const clockHead = new THREE.Group();
  clockHead.rotation.x = -0.22;
  clockGroup.add(clockHead);

  const clkShape = createRoundedRectShape(THREE, 1.48, 0.6, 0.06);
  const clkGeo = new THREE.ExtrudeGeometry(clkShape, {
    depth: 0.28,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 3
  });
  const clockBody = new THREE.Mesh(clkGeo, darkMetalMat);
  clockBody.position.z = -0.28;
  clockBody.castShadow = true;
  clockBody.receiveShadow = true;
  clockHead.add(clockBody);

  const clockBezel = new THREE.Mesh(
    new THREE.BoxGeometry(1.34, 0.49, 0.014),
    new THREE.MeshStandardMaterial({ color: 0x050d1a, roughness: 0.3, metalness: 0.5 })
  );
  clockBezel.position.set(0, 0, 0.024);
  clockHead.add(clockBezel);

  const clockStand = new THREE.Mesh(
    new THREE.BoxGeometry(1.14, 0.07, 0.42),
    aluminumMat
  );
  clockStand.position.set(0, -0.26, -0.1);
  clockStand.castShadow = true;
  clockGroup.add(clockStand);

  const topButton = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.035, 0.08),
    brassMat
  );
  topButton.position.set(0, 0.32, -0.14);
  clockHead.add(topButton);

  const clockCanvas = document.createElement('canvas');
  clockCanvas.width = 512;
  clockCanvas.height = 204;
  const clkCtx = clockCanvas.getContext('2d');
  const clockTex = new THREE.CanvasTexture(clockCanvas);
  clockTex.encoding = THREE.sRGBEncoding;

  let activeClockMode = 'afternoon';
  function drawDeskClock() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    const showColon = Math.floor(Date.now() / 500) % 2 === 0;
    const labelMap = { morning: 'MORNING', afternoon: 'MIDDAY', golden: 'GOLDEN HR', night: 'NIGHT LAMP' };

    clkCtx.fillStyle = '#041226';
    clkCtx.fillRect(0, 0, 512, 204);
    clkCtx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
    clkCtx.lineWidth = 4;
    clkCtx.strokeRect(8, 8, 496, 188);

    clkCtx.fillStyle = '#38bdf8';
    clkCtx.font = 'bold 22px monospace';
    clkCtx.fillText(labelMap[activeClockMode] || 'LIVE TIME', 28, 46);
    clkCtx.fillStyle = '#fbbf24';
    clkCtx.fillText(`${ss}s`, 432, 46);

    clkCtx.fillStyle = '#ffffff';
    clkCtx.font = 'bold 104px monospace';
    clkCtx.fillText(hh, 36, 156);
    clkCtx.fillStyle = showColon ? '#38bdf8' : 'rgba(56, 189, 248, 0.12)';
    clkCtx.fillText(':', 192, 154);
    clkCtx.fillStyle = '#ffffff';
    clkCtx.fillText(mm, 266, 156);
    clockTex.needsUpdate = true;
  }
  drawDeskClock();

  const clockFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.28, 0.45),
    new THREE.MeshBasicMaterial({ map: clockTex })
  );
  clockFace.position.set(0, 0, 0.036);
  clockHead.add(clockFace);

  workbenchGroup.add(clockGroup);

  registerInteractive(clockGroup, {
    title: 'Real Time Desk Clock',
    desc: 'Drag across mat or click to toggle desk lamp',
    section: '__LAMP_TOGGLE__',
    draggable: true
  });

  const rulerCanvas = document.createElement('canvas');
  rulerCanvas.width = 768;
  rulerCanvas.height = 144;
  const rCtx = rulerCanvas.getContext('2d');
  const rGrad = rCtx.createLinearGradient(0, 0, 768, 0);
  rGrad.addColorStop(0, '#e2e8f0');
  rGrad.addColorStop(0.5, '#f8fafc');
  rGrad.addColorStop(1, '#cbd5e1');
  rCtx.fillStyle = rGrad;
  rCtx.fillRect(0, 0, 768, 144);
  rCtx.strokeStyle = '#1e293b';
  rCtx.fillStyle = '#0f172a';
  rCtx.font = 'bold 22px monospace';
  for (let i = 0; i <= 20; i++) {
    const x = 24 + i * 36;
    const h = i % 5 === 0 ? 48 : 26;
    rCtx.lineWidth = i % 5 === 0 ? 3 : 2;
    rCtx.beginPath();
    rCtx.moveTo(x, 0);
    rCtx.lineTo(x, h);
    rCtx.stroke();
    if (i < 20) {
      rCtx.lineWidth = 1.2;
      rCtx.beginPath();
      rCtx.moveTo(x + 18, 0);
      rCtx.lineTo(x + 18, 16);
      rCtx.stroke();
    }
    if (i % 2 === 0) {
      rCtx.fillText(String(i), x - (i >= 10 ? 12 : 6), 80);
    }
  }
  rCtx.fillStyle = '#1d6fe8';
  rCtx.font = 'bold 17px monospace';
  rCtx.fillText('CM · PRECISION SCALE', 515, 122);
  const rulerTex = new THREE.CanvasTexture(rulerCanvas);
  rulerTex.encoding = THREE.sRGBEncoding;

  const ruler = new THREE.Mesh(
    new THREE.BoxGeometry(2.55, 0.036, 0.38),
    [
      aluminumMat,
      aluminumMat,
      new THREE.MeshStandardMaterial({ map: rulerTex, metalness: 0.45, roughness: 0.28 }),
      aluminumMat,
      aluminumMat,
      aluminumMat
    ]
  );
  ruler.position.set(-4.18, 0.02, 0.8);
  ruler.rotation.y = 1.48;
  ruler.castShadow = true;
  ruler.receiveShadow = true;
  workbenchGroup.add(ruler);

  registerInteractive(ruler, {
    title: 'Precision Scale Ruler',
    desc: 'Drag freely across the desk mat',
    section: null,
    draggable: true
  });

  const penGroup = new THREE.Group();
  penGroup.position.set(0.78, 0.06, -2.75);
  penGroup.rotation.y = 1.24;

  const penBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.052, 1.18, 6),
    new THREE.MeshPhysicalMaterial({ color: 0x0a2e66, roughness: 0.16, metalness: 0.45, clearcoat: 0.85, clearcoatRoughness: 0.12 })
  );
  penBarrel.rotation.z = Math.PI / 2;
  penBarrel.castShadow = true;
  penGroup.add(penBarrel);

  const penGrip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.054, 0.048, 0.26, 20),
    brassMat
  );
  penGrip.rotation.z = Math.PI / 2;
  penGrip.position.set(0.52, 0, 0);
  penGroup.add(penGrip);

  const penTip = new THREE.Mesh(
    new THREE.ConeGeometry(0.048, 0.22, 20),
    chromeMat
  );
  penTip.rotation.z = -Math.PI / 2;
  penTip.position.set(0.75, 0, 0);
  penTip.castShadow = true;
  penGroup.add(penTip);

  const penClip = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.025, 0.032),
    brassMat
  );
  penClip.position.set(-0.28, 0.06, 0);
  penGroup.add(penClip);

  const penCapBtn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.034, 0.042, 0.14, 16),
    chromeMat
  );
  penCapBtn.rotation.z = Math.PI / 2;
  penCapBtn.position.set(-0.66, 0, 0);
  penGroup.add(penCapBtn);

  workbenchGroup.add(penGroup);

  registerInteractive(penGroup, {
    title: 'Studio Ballpoint Pen',
    desc: 'Drag freely or click to send an email',
    section: '#contact',
    draggable: true
  });

  const mouseGroup = new THREE.Group();
  mouseGroup.position.set(1.25, 0.02, 2.05);
  mouseGroup.rotation.y = -0.18;

  const mouseShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 24, 18),
    new THREE.MeshPhysicalMaterial({ color: 0xdbe6f5, roughness: 0.14, metalness: 0.24, clearcoat: 0.88, clearcoatRoughness: 0.1 })
  );
  mouseShell.scale.set(0.84, 0.42, 1.38);
  mouseShell.position.y = 0.07;
  mouseShell.castShadow = true;
  mouseShell.receiveShadow = true;
  mouseGroup.add(mouseShell);

  const scrollWheel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.05, 18),
    darkMetalMat
  );
  scrollWheel.rotation.z = Math.PI / 2;
  scrollWheel.position.set(0, 0.18, -0.16);
  mouseGroup.add(scrollWheel);

  workbenchGroup.add(mouseGroup);

  registerInteractive(mouseGroup, {
    title: 'Wireless Studio Mouse',
    desc: 'Drag freely or click to Technical Ecosystem',
    section: '#skills',
    draggable: true
  });

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.09);
  const dragOffset = new THREE.Vector3();
  const intersectPoint = new THREE.Vector3();

  let hoveredGroup = null;
  let draggedGroup = null;
  let isOrbiting = false;
  let canvasPointerDown = false;
  let downX = 0;
  let downY = 0;
  let prevX = 0;
  let prevY = 0;
  let orbitTheta = 0;
  let orbitPhi = 0;
  let pointerMoved = false;
  let lampManualOn = null;

  const tooltip = document.getElementById('object-tooltip');

  const sunTarget = new THREE.Vector3(6, 10, 5);
  const timeGroup = new THREE.Group();
  timeGroup.position.set(0.2, 0.06, 3.15);

  function canvasTexture(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'));
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  function slabGeometry(w, h, r, depth, bevel) {
    const geo = new THREE.ExtrudeGeometry(createRoundedRectShape(THREE, w, h, r), {
      depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3
    });
    geo.rotateX(-Math.PI / 2);
    return geo;
  }

  function flatPlane(w, h, material, x, y, z) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    return mesh;
  }

  const haloTex = canvasTexture(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
  const haloMaterial = (color) => new THREE.MeshBasicMaterial({
    map: haloTex, color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending
  });

  const timeBase = new THREE.Mesh(slabGeometry(2.56, 0.56, 0.1, 0.06, 0.022), darkMetalMat);
  timeBase.position.y = -0.045;
  timeBase.castShadow = true;
  timeBase.receiveShadow = true;
  timeGroup.add(timeBase);

  const plateTex = canvasTexture(1024, 224, (ctx) => {
    for (let y = 8; y < 216; y += 3) {
      ctx.fillStyle = y % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.09)';
      ctx.fillRect(14, y, 996, 1);
    }
    [[24, 24], [1000, 24], [24, 200], [1000, 200]].forEach(([x, y]) => {
      ctx.fillStyle = '#8c99ad';
      ctx.beginPath();
      ctx.arc(x, y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#273044';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 6, y - 4);
      ctx.lineTo(x + 6, y + 4);
      ctx.stroke();
    });
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(212, 26, 4, 172);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(216, 26, 2, 172);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 28px "Space Grotesk", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('AUTO', 112, 40);
  });
  timeGroup.add(flatPlane(2.56, 0.56, new THREE.MeshBasicMaterial({ map: plateTex, transparent: true, depthWrite: false }), 0, 0.039, 0));

  function drawTimeIcon(ctx, mode, color) {
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    const rays = (cx, cy, from, to, count, start, sweep) => {
      for (let i = 0; i < count; i += 1) {
        const a = start + (sweep * i) / count;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * from, cy + Math.sin(a) * from);
        ctx.lineTo(cx + Math.cos(a) * to, cy + Math.sin(a) * to);
        ctx.stroke();
      }
    };
    const horizon = (y, half) => {
      ctx.beginPath();
      ctx.moveTo(128 - half, y);
      ctx.lineTo(128 + half, y);
      ctx.stroke();
    };
    ctx.beginPath();
    if (mode === 'afternoon') {
      ctx.arc(128, 76, 28, 0, Math.PI * 2);
      ctx.fill();
      rays(128, 76, 40, 55, 8, 0, Math.PI * 2);
    } else if (mode === 'morning') {
      ctx.arc(128, 104, 34, Math.PI, 0);
      ctx.fill();
      rays(128, 104, 48, 64, 5, Math.PI * 1.1, Math.PI);
      horizon(114, 68);
    } else if (mode === 'golden') {
      ctx.arc(128, 86, 38, Math.PI, 0);
      ctx.fill();
      horizon(98, 68);
      horizon(116, 42);
    } else {
      ctx.arc(120, 76, 44, Math.PI * 0.32, Math.PI * 1.68);
      ctx.quadraticCurveTo(108, 76, 120 + Math.cos(Math.PI * 0.32) * 44, 76 + Math.sin(Math.PI * 0.32) * 44);
      ctx.fill();
      [[170, 48, 7], [186, 88, 5]].forEach(([x, y, r]) => {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }

  function keyFaceTexture(mode, text, color, lit) {
    return canvasTexture(256, 220, (ctx) => {
      ctx.beginPath();
      ctx.moveTo(34, 4);
      ctx.arcTo(252, 4, 252, 216, 30);
      ctx.arcTo(252, 216, 4, 216, 30);
      ctx.arcTo(4, 216, 4, 4, 30);
      ctx.arcTo(4, 4, 252, 4, 30);
      ctx.closePath();
      const g = ctx.createRadialGradient(128, 84, 8, 128, 110, 165);
      g.addColorStop(0, lit ? '#ffffff' : '#46556f');
      g.addColorStop(lit ? 0.62 : 1, lit ? color : '#222d43');
      if (lit) g.addColorStop(1, color);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 4;
      ctx.stroke();
      drawTimeIcon(ctx, mode, lit ? '#0b1628' : color);
      ctx.fillStyle = lit ? '#0b1628' : '#c3cee0';
      ctx.textAlign = 'center';
      ctx.font = 'bold 37px "Space Grotesk", sans-serif';
      ctx.fillText(text, 128, 184);
    });
  }

  const socketMat = new THREE.MeshStandardMaterial({ color: 0x050912, roughness: 0.8, metalness: 0.2 });
  const keyCapGeo = slabGeometry(0.37, 0.32, 0.055, 0.085, 0.018);
  const socketGeo = slabGeometry(0.445, 0.395, 0.07, 0.008, 0.005);

  const timeKeys = [['morning', 'MORNING', '#fbbf24'], ['afternoon', 'NOON', '#7dd3fc'], ['golden', 'SUNSET', '#fb923c'], ['night', 'NIGHT', '#818cf8']]
    .map(([mode, text, color], i) => {
      const x = -0.45 + i * 0.48;
      const socket = new THREE.Mesh(socketGeo, socketMat);
      socket.position.set(x, 0.034, 0);
      const halo = flatPlane(0.66, 0.6, haloMaterial(color), x, 0.052, 0);
      timeGroup.add(socket, halo);

      const offTex = keyFaceTexture(mode, text, color, false);
      const onTex = keyFaceTexture(mode, text, color, true);
      const side = new THREE.MeshStandardMaterial({ color: 0x2b3854, roughness: 0.34, metalness: 0.2, emissive: color, emissiveIntensity: 0.04 });
      const top = new THREE.MeshStandardMaterial({
        map: offTex, emissiveMap: offTex, emissive: 0xffffff, emissiveIntensity: 0.16, roughness: 0.3, transparent: true
      });
      const key = new THREE.Group();
      const cap = new THREE.Mesh(keyCapGeo, side);
      cap.castShadow = true;
      key.add(cap, flatPlane(0.39, 0.34, top, 0, 0.106, 0));
      key.position.set(x, 0.07, 0);
      timeGroup.add(key);
      registerInteractive(key, { title: `${text} mode`, desc: 'Click to change the light. Use reset for automatic.', section: `__TIME__${mode}` });
      return { mode, key, top, side, halo, offTex, onTex, color, targetY: 0.07, glow: 0 };
    });

  const resetKey = new THREE.Group();
  const resetCap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.108, 0.075, 32), aluminumMat);
  resetCap.position.y = 0.04;
  resetCap.castShadow = true;
  const resetFace = canvasTexture(128, 128, (ctx) => {
    ctx.strokeStyle = '#17233a';
    ctx.fillStyle = '#17233a';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(64, 66, 30, -Math.PI * 0.75, Math.PI * 0.95);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(28, 28);
    ctx.lineTo(62, 34);
    ctx.lineTo(38, 62);
    ctx.fill();
  });
  resetKey.add(resetCap, flatPlane(0.15, 0.15, new THREE.MeshBasicMaterial({ map: resetFace, transparent: true }), 0, 0.079, 0));
  resetKey.position.set(-0.99, 0.045, 0.065);
  const resetRing = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.016, 10, 32), chromeMat);
  resetRing.rotation.x = Math.PI / 2;
  resetRing.position.set(-0.99, 0.045, 0.065);
  timeGroup.add(resetKey, resetRing);
  registerInteractive(resetKey, { title: 'Reset to auto', desc: 'Lighting follows your local time again.', section: '__TIME__auto' });

  const autoLedMat = new THREE.MeshStandardMaterial({ color: 0x14532d, emissive: 0x22c566, emissiveIntensity: 0, roughness: 0.15 });
  const autoLed = new THREE.Mesh(new THREE.SphereGeometry(0.034, 16, 12), autoLedMat);
  autoLed.position.set(-1.1, 0.045, -0.17);
  const autoHalo = flatPlane(0.16, 0.16, haloMaterial(0x22ff88), -1.1, 0.044, -0.17);
  timeGroup.add(autoLed, autoHalo);
  let autoOn = false;
  workbenchGroup.add(timeGroup);

  function animateTimeConsole() {
    timeKeys.forEach((k) => {
      k.key.position.y += (k.targetY - k.key.position.y) * 0.25;
      k.halo.material.opacity += (k.glow * 0.8 - k.halo.material.opacity) * 0.14;
    });
    autoHalo.material.opacity += ((autoOn ? 0.22 : 0) - autoHalo.material.opacity) * 0.14;
    autoLedMat.emissiveIntensity += ((autoOn ? 0.45 : 0) - autoLedMat.emissiveIntensity) * 0.14;
    const press = resetKey.userData.press || 0;
    resetKey.position.y = 0.045 - press * 0.03;
    resetKey.userData.press = press * 0.86;
  }

  function applyLampState(mode) {
    const isDarkTheme = document.documentElement.getAttribute('data-brightness') === 'dark';
    const defaultOn = mode === 'golden' || mode === 'night' || isDarkTheme;
    const isOn = lampManualOn !== null ? lampManualOn : defaultOn;

    if (isOn) {
      deskSpot.intensity = mode === 'night' || isDarkTheme ? 3.2 : 1.5;
      bulbMat.emissiveIntensity = mode === 'night' || isDarkTheme ? 2.1 : 1.1;
      coneShaderMat.uniforms.uStrength.value = mode === 'night' || isDarkTheme ? 0.92 : 0.42;
      volumetricCone.visible = true;
    } else {
      deskSpot.intensity = 0;
      bulbMat.emissiveIntensity = 0.08;
      coneShaderMat.uniforms.uStrength.value = 0.0;
      volumetricCone.visible = false;
    }
  }

  function updatePointer(e) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  canvas.addEventListener('pointerdown', (e) => {
    canvasPointerDown = true;
    updatePointer(e);
    pointerMoved = false;
    downX = e.clientX;
    downY = e.clientY;
    prevX = e.clientX;
    prevY = e.clientY;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(interactiveItems, true);
    if (hits.length > 0) {
      const root = hits[0].object.userData.rootGroup;
      hoveredGroup = root;
      if (root && root.userData.meta && root.userData.meta.draggable) {
        draggedGroup = root;
        if (raycaster.ray.intersectPlane(dragPlane, intersectPoint)) {
          dragOffset.copy(root.position).sub(intersectPoint);
        }
        return;
      }
    }
    isOrbiting = true;
  });

  window.addEventListener('pointermove', (e) => {
    if (!draggedGroup && !isOrbiting && e.target !== canvas) {
      hoveredGroup = null;
      if (tooltip) tooltip.classList.remove('visible');
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const inside =
      e.clientX >= rect.left &&
      e.clientX <= rect.right &&
      e.clientY >= rect.top &&
      e.clientY <= rect.bottom;

    if (inside) {
      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const matHit = raycaster.intersectObject(matShaderOverlay, false);
      if (matHit.length > 0 && matHit[0].uv) {
        matShaderMat.uniforms.uPointer.value.copy(matHit[0].uv);
      }
    }

    if (draggedGroup) {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) {
        pointerMoved = true;
      }
      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      if (raycaster.ray.intersectPlane(dragPlane, intersectPoint)) {
        draggedGroup.position.x = THREE.MathUtils.clamp(intersectPoint.x + dragOffset.x, -4.5, 4.5);
        draggedGroup.position.z = THREE.MathUtils.clamp(intersectPoint.z + dragOffset.z, -3.1, 3.1);
      }
      return;
    }

    if (isOrbiting) {
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) pointerMoved = true;
      orbitTheta = THREE.MathUtils.clamp(orbitTheta - dx * 0.004, -0.42, 0.42);
      orbitPhi = THREE.MathUtils.clamp(orbitPhi - dy * 0.003, -0.22, 0.22);
      prevX = e.clientX;
      prevY = e.clientY;
      return;
    }

    if (!inside) {
      if (tooltip) tooltip.classList.remove('visible');
      return;
    }

    const hits = raycaster.intersectObjects(interactiveItems, true);
    if (hits.length > 0) {
      const root = hits[0].object.userData.rootGroup;
      hoveredGroup = root;
      canvas.style.cursor = root.userData.meta.draggable ? 'move' : 'pointer';
      if (tooltip && root.userData.meta) {
        tooltip.querySelector('strong').textContent = root.userData.meta.title;
        tooltip.querySelector('span').textContent = root.userData.meta.desc;
        tooltip.style.left = `${e.clientX + 16}px`;
        tooltip.style.top = `${e.clientY + 16}px`;
        tooltip.classList.add('visible');
      }
    } else {
      hoveredGroup = null;
      canvas.style.cursor = 'grab';
      if (tooltip) tooltip.classList.remove('visible');
    }
  });

  window.addEventListener('pointerup', () => {
    if (canvasPointerDown && !pointerMoved && hoveredGroup && hoveredGroup.userData.meta) {
      const target = hoveredGroup.userData.meta.section;
      if (target === '__LAMP_TOGGLE__') {
        lampManualOn = lampManualOn === null ? !volumetricCone.visible : !lampManualOn;
        applyLampState(activeClockMode);
        if (typeof onLampToggle === 'function') onLampToggle(lampManualOn);
      } else if (target && target.startsWith('__TIME__')) {
        if (target === '__TIME__auto') resetKey.userData.press = 1;
        onTimeSelect?.(target.slice(8));
      } else if (target && typeof onSelectSection === 'function') {
        onSelectSection(target);
      }
    }
    canvasPointerDown = false;
    draggedGroup = null;
    isOrbiting = false;
  });

  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (keycaps.length > 0) {
      const idx = Math.abs(e.key.charCodeAt(0) * 7) % keycaps.length;
      keycaps[idx].userData.pressPulse = 1;
    }
  });

  function applySunProfile(p) {
    sunLight.color.setRGB(p.sun[0] / 255, p.sun[1] / 255, p.sun[2] / 255);
    sunLight.intensity = p.si;
    hemiLight.color.setRGB(p.sky[0] / 255, p.sky[1] / 255, p.sky[2] / 255);
    hemiLight.groundColor.setRGB(p.gnd[0] / 255, p.gnd[1] / 255, p.gnd[2] / 255);
    hemiLight.intensity = p.hi;
    matShaderMat.uniforms.uGlowColor.value.setRGB(p.glow[0] / 255, p.glow[1] / 255, p.glow[2] / 255);
    matShaderMat.uniforms.uIntensity.value = p.gi;
    renderer.toneMappingExposure = p.ex;
    if (envMats.length && Math.abs(p.env - envScaleApplied) > 0.004) {
      envScaleApplied = p.env;
      envMats.forEach((entry) => {
        entry.mat.envMapIntensity = entry.base * p.env;
      });
    }
    writeSunCss(p);
  }

  function updateLightingForMode(mode) {
    activeClockMode = mode;
    drawDeskClock();
    const isDark = document.documentElement.getAttribute('data-brightness') === 'dark';

    const nowLocal = new Date();
    const manualTheme = document.documentElement.hasAttribute('data-time-manual');
    const profileHour = manualTheme || !SUN_HOURS[mode] ? SUN_HOURS[mode] : nowLocal.getHours() + nowLocal.getMinutes() / 60;
    if (isDark) {
      tgtProfile = nightProfile(mode === 'golden');
    } else if (SUN_HOURS[mode]) {
      tgtProfile = sunProfileAt(profileHour);
    } else {
      tgtProfile = nightProfile(false);
    }
    if (!curProfile || scrollProgress >= 0.99) {
      curProfile = cloneProfile(tgtProfile);
      applySunProfile(curProfile);
    }
    applyLampState(mode);

    const now = new Date();
    const manual = document.documentElement.hasAttribute('data-time-manual');
    const hour = manual || !SUN_HOURS[mode] ? SUN_HOURS[mode] : now.getHours() + now.getMinutes() / 60;
    if (isDark || mode === 'night') sunTarget.set(-5, 8, 5);
    else sunTarget.set(...sunPositionAt(hour));
    timeKeys.forEach((k) => {
      const lit = k.mode === mode;
      k.targetY = lit ? 0.04 : 0.07;
      k.glow = lit ? 1 : 0;
      k.top.map = k.top.emissiveMap = lit ? k.onTex : k.offTex;
      k.top.emissiveIntensity = lit ? 0.75 : 0.16;
      k.side.color.set(lit ? k.color : 0x2b3854);
      k.side.emissiveIntensity = lit ? 0.7 : 0.04;
    });
    autoOn = document.documentElement.hasAttribute('data-time-auto');
  }

  function resize() {
    const w = canvas.parentElement.clientWidth;
    const h = canvas.parentElement.clientHeight;
    if (w === 0 || h === 0) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < 768 ? 46 : 37;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  refineObjects(workbenchGroup);

  {
    const seen = new Set();
    workbenchGroup.traverse((o) => {
      const list = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      list.forEach((m) => {
        if (m && typeof m.envMapIntensity === 'number' && !seen.has(m)) {
          seen.add(m);
          envMats.push({ mat: m, base: m.envMapIntensity });
        }
      });
    });
    envScaleApplied = -1;
    if (curProfile) applySunProfile(curProfile);
  }

  const clock = new THREE.Clock();
  const tmpScaleVec = new THREE.Vector3();
  const tmpCamVec = new THREE.Vector3();
  let scrollProgress = 0;
  let frameCount = 0;
  let lastFrameAt = 0;
  let slowTime = 0;
  let lastProfileT = 0;
  let sampled = 0;
  let downgraded = false;

  function animate() {
    requestAnimationFrame(animate);
    if (scrollProgress >= 0.99) { lastFrameAt = 0; return; }
    frameCount += 1;

    const now = performance.now();
    if (!downgraded && lastFrameAt && frameCount > 90 && now - lastFrameAt < 250) {
      slowTime += now - lastFrameAt;
      sampled += 1;
      if (sampled === 90) {
        if (slowTime / sampled > 28) {
          downgraded = true;
          renderer.setPixelRatio(1);
          resize();
        }
        slowTime = 0;
        sampled = 0;
      }
    }
    lastFrameAt = now;
    const t = clock.getElapsedTime();
    if (frameCount % 5 === 0) {
      drawLaptopScreen(t);
    }
    if (frameCount % 15 === 0) {
      drawDeskClock();
    }
    matShaderMat.uniforms.uTime.value = t;

    interactiveItems.forEach((group) => {
      const baseScale = group.userData.baseScale || 1.0;
      const targetScale = baseScale * (group === hoveredGroup ? 1.035 : 1.0);
      tmpScaleVec.set(targetScale, targetScale, targetScale);
      group.scale.lerp(tmpScaleVec, 0.12);
    });

    keycaps.forEach((k, idx) => {
      const hoverWave = hoveredGroup === kbGroup ? Math.max(0, Math.sin(t * 9 + idx * 0.42) * 0.024) : 0;
      k.userData.pressPulse *= 0.85;
      k.position.y = k.userData.baseY - hoverWave - k.userData.pressPulse * 0.032;
    });

    const targetX = baseCamPos.x + Math.sin(orbitTheta) * 2.1;
    const targetY = baseCamPos.y + orbitPhi * 2.1 - scrollProgress * 1.4;
    const targetZ = baseCamPos.z + (Math.cos(orbitTheta) - 1) * 1.6 + scrollProgress * 1.6;
    tmpCamVec.set(targetX, targetY, targetZ);
    camera.position.lerp(tmpCamVec, 0.08);
    camera.lookAt(0.15, 0.15, 0.2);

    sunLight.position.lerp(sunTarget, 0.04);
    if (curProfile && tgtProfile) {
      const step = 1 - Math.exp(-2.4 * Math.min(0.1, Math.max(0.001, t - lastProfileT)));
      if (approachProfile(curProfile, tgtProfile, step)) applySunProfile(curProfile);
    }
    lastProfileT = t;
    animateTimeConsole();
    if (LITE && frameCount % 3 === 1) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
  }
  animate();

  return {
    updateLightingForMode,
    setScrollProgress: (p) => {
      scrollProgress = p;
    },
    setLampForce: (isOn) => {
      lampManualOn = isOn;
      applyLampState(activeClockMode);
    }
  };
}
