import {
  createMatGlowMaterial,
  createFresnelLensMaterial,
  createLampConeMaterial
} from '../shaders/workbenchShaders.js';

function createStudioEnvironmentTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');

  const sky = ctx.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, '#eef6ff');
  sky.addColorStop(0.45, '#93c5fd');
  sky.addColorStop(0.52, '#1e3a5f');
  sky.addColorStop(1, '#08182e');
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
  ctx.fillStyle = '#b9834f';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 110; i++) {
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(92, 56, 28, 0.14)' : 'rgba(235, 195, 148, 0.12)';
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
  ctx.fillStyle = '#142235';
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? 'rgba(255,255,255,0.015)' : 'rgba(0,0,0,0.03)';
    ctx.fillRect(0, y, 512, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

export function initWorkbenchScene(onSelectSection, onLampToggle) {
  const canvas = document.getElementById('workbench-canvas');
  if (!canvas || typeof THREE === 'undefined') return null;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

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

  const sunLight = new THREE.DirectionalLight(0xffffff, 1.3);
  sunLight.position.set(6, 10, 5);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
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
  deskSpot.shadow.mapSize.width = 1024;
  deskSpot.shadow.mapSize.height = 1024;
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

  const aluminumMat = new THREE.MeshStandardMaterial({ color: 0xdbe4f0, roughness: 0.24, metalness: 0.86 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.34, metalness: 0.68 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.92, roughness: 0.14 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.86, roughness: 0.22 });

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

  const chicletGeo = new THREE.BoxGeometry(0.135, 0.018, 0.11);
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

  const kbCaseShape = createRoundedRectShape(THREE, 2.34, 0.96, 0.06);
  const kbCaseGeo = new THREE.ExtrudeGeometry(kbCaseShape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.018,
    bevelSegments: 3
  });
  kbCaseGeo.rotateX(Math.PI / 2);
  const kbCaseMat = new THREE.MeshStandardMaterial({ color: 0x162033, roughness: 0.28, metalness: 0.78 });
  const kbFrame = new THREE.Mesh(kbCaseGeo, kbCaseMat);
  kbFrame.position.y = 0.09;
  kbFrame.castShadow = true;
  kbFrame.receiveShadow = true;
  kbGroup.add(kbFrame);

  const kbPlate = new THREE.Mesh(
    new THREE.BoxGeometry(2.14, 0.016, 0.78),
    new THREE.MeshStandardMaterial({ color: 0x09111e, roughness: 0.6, metalness: 0.2 })
  );
  kbPlate.position.y = 0.098;
  kbGroup.add(kbPlate);

  const keycaps = [];
  const sculptedKeyGeo = new THREE.CylinderGeometry(0.068, 0.088, 0.068, 4);
  sculptedKeyGeo.rotateY(Math.PI / 4);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 11; c++) {
      const isEsc = r === 0 && c === 0;
      const isAccent = r === 3 && c >= 3 && c <= 7;
      const isEnter = r === 2 && c === 10;
      const isModifier = c === 0 || c === 10 || r === 3;
      const color = isEsc
        ? 0xdc2626
        : isEnter
          ? 0xf59e0b
          : isAccent
            ? 0x1d6fe8
            : isModifier
              ? 0x334155
              : 0xf8fafc;
      const kMat = new THREE.MeshStandardMaterial({ color, roughness: 0.34, metalness: 0.08 });
      const key = new THREE.Mesh(sculptedKeyGeo, kMat);
      key.position.set(-0.9 + c * 0.18, 0.132, -0.27 + r * 0.18);
      key.castShadow = true;
      key.userData.baseY = 0.132;
      key.userData.pressPulse = 0;
      kbGroup.add(key);
      keycaps.push(key);
    }
  }

  const cablePts = [];
  for (let i = 0; i <= 48; i++) {
    const t = i / 48;
    const x = -0.82 + t * 0.55;
    const y = 0.03 + Math.sin(t * Math.PI * 10) * 0.025;
    const z = -0.58 - Math.cos(t * Math.PI * 10) * 0.025 - t * 0.08;
    cablePts.push(new THREE.Vector3(x, y, z));
  }
  const cableMesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cablePts), 64, 0.018, 8, false),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.38, metalness: 0.25 })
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

  const calcShape = createRoundedRectShape(THREE, 1.1, 1.7, 0.07);
  const calcGeo = new THREE.ExtrudeGeometry(calcShape, {
    depth: 0.085,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.016,
    bevelSegments: 3
  });
  calcGeo.rotateX(Math.PI / 2);
  const calcBody = new THREE.Mesh(calcGeo, darkMetalMat);
  calcBody.position.y = 0.085;
  calcBody.castShadow = true;
  calcBody.receiveShadow = true;
  calcGroup.add(calcBody);

  const calcScreenC = document.createElement('canvas');
  calcScreenC.width = 320;
  calcScreenC.height = 144;
  const cCtx = calcScreenC.getContext('2d');
  cCtx.fillStyle = '#c5dfd0';
  cCtx.fillRect(0, 0, 320, 144);
  cCtx.strokeStyle = 'rgba(15,23,42,0.18)';
  cCtx.lineWidth = 4;
  cCtx.strokeRect(4, 4, 312, 136);
  cCtx.fillStyle = '#0f172a';
  cCtx.font = 'bold 24px monospace';
  cCtx.fillText('sin(pi/12)', 20, 48);
  cCtx.font = '21px monospace';
  cCtx.fillText('R2 = 0.9189', 20, 92);
  cCtx.fillText('DEG · OK', 196, 126);
  const calcTex = new THREE.CanvasTexture(calcScreenC);
  calcTex.encoding = THREE.sRGBEncoding;

  const calcScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.86, 0.4),
    new THREE.MeshStandardMaterial({ map: calcTex, roughness: 0.18, metalness: 0.1 })
  );
  calcScreen.rotation.x = -Math.PI / 2;
  calcScreen.position.set(0, 0.104, -0.44);
  calcGroup.add(calcScreen);

  const solarPanel = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.01, 0.11),
    new THREE.MeshStandardMaterial({ color: 0x0b1628, roughness: 0.15, metalness: 0.85 })
  );
  solarPanel.position.set(0.22, 0.102, -0.71);
  calcGroup.add(solarPanel);

  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const btnColor = r === 3 && c === 3 ? 0x1d6fe8 : r === 0 && c === 3 ? 0xd97706 : 0x475569;
      const btn = new THREE.Mesh(
        new THREE.BoxGeometry(0.145, 0.036, 0.125),
        new THREE.MeshStandardMaterial({ color: btnColor, roughness: 0.36, metalness: 0.18 })
      );
      btn.position.set(-0.3 + c * 0.2, 0.102, -0.02 + r * 0.2);
      btn.castShadow = true;
      calcGroup.add(btn);
    }
  }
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

  const idShape = createRoundedRectShape(THREE, 1.06, 1.52, 0.08);
  const idBaseGeo = new THREE.ExtrudeGeometry(idShape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2
  });
  idBaseGeo.rotateX(Math.PI / 2);
  const idBase = new THREE.Mesh(
    idBaseGeo,
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22, metalness: 0.08 })
  );
  idBase.position.y = 0.028;
  idBase.castShadow = true;
  idBase.receiveShadow = true;
  idCardGroup.add(idBase);

  const idCanvas = document.createElement('canvas');
  idCanvas.width = 390;
  idCanvas.height = 555;
  const idCtx = idCanvas.getContext('2d');
  idCtx.fillStyle = '#f8fbff';
  idCtx.fillRect(0, 0, 390, 555);
  idCtx.fillStyle = '#0c2b57';
  idCtx.fillRect(0, 0, 390, 68);
  idCtx.fillStyle = '#ffffff';
  idCtx.font = 'bold 21px monospace';
  idCtx.fillText('UNESA · LAB BIG DATA', 22, 42);
  idCtx.fillStyle = '#1d6fe8';
  idCtx.fillRect(0, 68, 50, 487);
  idCtx.save();
  idCtx.translate(33, 390);
  idCtx.rotate(-Math.PI / 2);
  idCtx.fillStyle = '#ffffff';
  idCtx.font = 'bold 20px monospace';
  idCtx.fillText('DATA SCIENCE', 0, 0);
  idCtx.restore();
  idCtx.fillStyle = '#0b2239';
  idCtx.font = 'bold 25px sans-serif';
  idCtx.fillText('Daffa Ahmad', 72, 384);
  idCtx.fillText('Pangreksa', 72, 416);
  idCtx.fillStyle = '#475569';
  idCtx.font = '19px sans-serif';
  idCtx.fillText('AI Researcher · 3.94 GPA', 72, 456);
  idCtx.fillStyle = '#1d6fe8';
  idCtx.fillRect(72, 486, 144, 38);
  idCtx.fillStyle = '#ffffff';
  idCtx.font = 'bold 16px monospace';
  idCtx.fillText('OPEN PROFILE', 82, 510);

  const idTex = new THREE.CanvasTexture(idCanvas);
  idTex.encoding = THREE.sRGBEncoding;

  const idFaceMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.0, 1.46),
    new THREE.MeshStandardMaterial({ map: idTex, roughness: 0.24, metalness: 0.05 })
  );
  idFaceMesh.rotation.x = -Math.PI / 2;
  idFaceMesh.position.y = 0.036;
  idCardGroup.add(idFaceMesh);

  const photoImg = new Image();
  photoImg.onload = () => {
    idCtx.drawImage(photoImg, 80, 92, 274, 248);
    idCtx.strokeStyle = '#cbd5e1';
    idCtx.lineWidth = 4;
    idCtx.strokeRect(80, 92, 274, 248);
    idTex.needsUpdate = true;
  };
  photoImg.src = 'assets/images/profile.png';

  const idMetalClip = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.045, 0.14),
    chromeMat
  );
  idMetalClip.position.set(0, 0.038, -0.8);
  idMetalClip.castShadow = true;
  idCardGroup.add(idMetalClip);

  const lanyardCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.032, -0.84),
    new THREE.Vector3(-0.28, 0.022, -1.0),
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

  const lampMat = new THREE.MeshStandardMaterial({ color: 0x1d6fe8, roughness: 0.26, metalness: 0.55 });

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
    new THREE.MeshStandardMaterial({ color: 0x1d6fe8, roughness: 0.25, metalness: 0.45, side: THREE.FrontSide })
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
    new THREE.MeshStandardMaterial({ color: 0x0c2b57, roughness: 0.24, metalness: 0.55 })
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
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.24, metalness: 0.12 })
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

  function updateLightingForMode(mode) {
    activeClockMode = mode;
    drawDeskClock();
    const isDark = document.documentElement.getAttribute('data-brightness') === 'dark';

    if (isDark) {
      sunLight.color.setHex(0x4a8fe7);
      sunLight.intensity = 0.38;
      sunLight.position.set(-5, 8, 5);
      hemiLight.color.setHex(0x1e3a8a);
      hemiLight.groundColor.setHex(0x041022);
      hemiLight.intensity = 0.45;
      matShaderMat.uniforms.uGlowColor.value.setHex(mode === 'golden' ? 0xfbbf24 : 0x38bdf8);
      matShaderMat.uniforms.uIntensity.value = 0.48;
    } else if (mode === 'morning') {
      sunLight.color.setHex(0xfff4e0);
      sunLight.intensity = 1.28;
      sunLight.position.set(6, 8, 5);
      hemiLight.color.setHex(0xdbeafe);
      hemiLight.groundColor.setHex(0x133866);
      hemiLight.intensity = 0.88;
      matShaderMat.uniforms.uGlowColor.value.setHex(0x38bdf8);
      matShaderMat.uniforms.uIntensity.value = 0.3;
    } else if (mode === 'afternoon') {
      sunLight.color.setHex(0xffffff);
      sunLight.intensity = 1.45;
      sunLight.position.set(2, 11, 4);
      hemiLight.color.setHex(0xe0f2fe);
      hemiLight.groundColor.setHex(0x17457d);
      hemiLight.intensity = 0.96;
      matShaderMat.uniforms.uGlowColor.value.setHex(0x60a5fa);
      matShaderMat.uniforms.uIntensity.value = 0.24;
    } else if (mode === 'golden') {
      sunLight.color.setHex(0xffb454);
      sunLight.intensity = 1.42;
      sunLight.position.set(10.5, 4.2, -3.5);
      hemiLight.color.setHex(0xfde68a);
      hemiLight.groundColor.setHex(0x0f2e57);
      hemiLight.intensity = 0.72;
      matShaderMat.uniforms.uGlowColor.value.setHex(0xfbbf24);
      matShaderMat.uniforms.uIntensity.value = 0.36;
    } else {
      sunLight.color.setHex(0x4a8fe7);
      sunLight.intensity = 0.38;
      sunLight.position.set(-5, 8, 5);
      hemiLight.color.setHex(0x1e3a8a);
      hemiLight.groundColor.setHex(0x041022);
      hemiLight.intensity = 0.45;
      matShaderMat.uniforms.uGlowColor.value.setHex(0x38bdf8);
      matShaderMat.uniforms.uIntensity.value = 0.48;
    }
    applyLampState(mode);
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

  const clock = new THREE.Clock();
  const tmpScaleVec = new THREE.Vector3();
  const tmpCamVec = new THREE.Vector3();
  let scrollProgress = 0;
  let frameCount = 0;

  function animate() {
    requestAnimationFrame(animate);
    if (scrollProgress >= 0.99) return;
    frameCount += 1;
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
