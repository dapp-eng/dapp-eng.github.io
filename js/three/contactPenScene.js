import { refineObjects } from './realism.js';
import { softBox, marbleTexture } from './parts.js';
import { dprCap } from '../systems/perf.js';

export function initContactPenScene() {
  const canvas = document.getElementById('contact-pen-canvas');
  if (!canvas || typeof THREE === 'undefined') return null;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(dprCap(2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  const scene = new THREE.Scene();
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.35, '#93c5fd');
  grad.addColorStop(0.55, '#1d4ed8');
  grad.addColorStop(1, '#071529');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);
  const envTex = new THREE.CanvasTexture(c);
  envTex.mapping = THREE.EquirectangularReflectionMapping;
  envTex.encoding = THREE.sRGBEncoding;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(envTex).texture;
  envTex.dispose();
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 40);
  camera.position.set(0, 0.65, 5.45);
  camera.lookAt(0, -0.18, 0);

  const hemi = new THREE.HemisphereLight(0xdbeafe, 0x071529, 0.65);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfffbeb, 1.68);
  key.position.set(3.4, 5.2, 4.2);
  scene.add(key);
  const rim = new THREE.PointLight(0x38bdf8, 1.2, 14);
  rim.position.set(-3, 2, -2);
  scene.add(rim);

  const penGroup = new THREE.Group();
  const resinMap = marbleTexture();
  resinMap.repeat.set(2, 1);
  const barrelMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: resinMap,
    roughness: 0.3,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.05
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xdea01a, roughness: 0.2, metalness: 1 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0b0f17, roughness: 0.4, metalness: 0.1 });

  const bodyCurve = new THREE.SplineCurve([
    new THREE.Vector2(0.0, 1.3),
    new THREE.Vector2(0.075, 1.285),
    new THREE.Vector2(0.115, 1.24),
    new THREE.Vector2(0.128, 1.14),
    new THREE.Vector2(0.135, 0.9),
    new THREE.Vector2(0.136, 0.3),
    new THREE.Vector2(0.124, 0.26),
    new THREE.Vector2(0.124, 0.0),
    new THREE.Vector2(0.126, -0.4),
    new THREE.Vector2(0.121, -0.7),
    new THREE.Vector2(0.106, -0.86),
    new THREE.Vector2(0.088, -0.98),
    new THREE.Vector2(0.07, -1.06)
  ]);
  const bodyProfile = bodyCurve.getPoints(120).map((pt) => new THREE.Vector2(Math.max(0, pt.x), pt.y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(bodyProfile, 72), barrelMat);
  penGroup.add(body);

  const band = (radius, y, height) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 72), goldMat);
    mesh.position.set(0, y, 0);
    penGroup.add(mesh);
  };
  band(0.141, 0.285, 0.034);
  band(0.138, 1.02, 0.014);
  band(0.138, 0.99, 0.008);
  band(0.075, -1.045, 0.024);

  const feed = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.034, 0.3, 32), darkMat);
  feed.position.set(0, -1.17, 0);
  penGroup.add(feed);

  const nibProfile = new THREE.SplineCurve([
    new THREE.Vector2(0.068, -1.04),
    new THREE.Vector2(0.064, -1.16),
    new THREE.Vector2(0.052, -1.3),
    new THREE.Vector2(0.032, -1.45),
    new THREE.Vector2(0.012, -1.54),
    new THREE.Vector2(0.0, -1.57)
  ]).getPoints(40).map((pt) => new THREE.Vector2(Math.max(0, pt.x), pt.y));
  const nibMat = goldMat.clone();
  nibMat.side = THREE.DoubleSide;
  const nib = new THREE.Mesh(new THREE.LatheGeometry(nibProfile, 28, -1.2, 2.4), nibMat);
  penGroup.add(nib);

  const nibSlit = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.46, 0.01), darkMat);
  nibSlit.position.set(0, -1.31, 0.052);
  nibSlit.rotation.x = 0.1;
  penGroup.add(nibSlit);

  const breather = new THREE.Mesh(new THREE.CircleGeometry(0.014, 20), darkMat);
  breather.position.set(0, -1.17, 0.066);
  breather.rotation.x = 0.06;
  penGroup.add(breather);

  const clipGeo = new THREE.BoxGeometry(0.052, 0.92, 0.012, 1, 40, 1);
  const clipPos = clipGeo.attributes.position;
  for (let i = 0; i < clipPos.count; i += 1) {
    const y = clipPos.getY(i);
    const t = (y + 0.46) / 0.92;
    const x = clipPos.getX(i) * (0.72 + 0.28 * t);
    const z = clipPos.getZ(i) + 0.14 + 0.03 * (1 - t) * (1 - t);
    clipPos.setXYZ(i, x, y, z);
  }
  clipGeo.computeVertexNormals();
  clipGeo.type = 'ClipGeometry';
  const clip = new THREE.Mesh(clipGeo, goldMat);
  clip.position.set(0, 0.78, 0);
  penGroup.add(clip);

  const clipBall = new THREE.Mesh(new THREE.SphereGeometry(0.03, 20, 16), goldMat);
  clipBall.position.set(0, 0.32, 0.168);
  penGroup.add(clipBall);

  const clipMount = new THREE.Mesh(softBox(0.08, 0.07, 0.04, 0.014), goldMat);
  clipMount.position.set(0, 1.13, 0.138);
  penGroup.add(clipMount);

  const finialCap = new THREE.Mesh(new THREE.SphereGeometry(0.056, 28, 20), goldMat);
  finialCap.position.set(0, 1.29, 0);
  finialCap.scale.set(1, 0.55, 1);
  penGroup.add(finialCap);

  penGroup.rotation.z = -0.52;
  penGroup.rotation.x = 0.22;
  scene.add(penGroup);
  refineObjects(penGroup);

  let targetRotY = 0;
  let boostSpin = 0;

  window.addEventListener('pointermove', (e) => {
    targetRotY = ((e.clientX / window.innerWidth) - 0.5) * 0.95;
  });

  document.getElementById('contact-form')?.addEventListener('input', () => {
    boostSpin = 0.18;
  });

  function resize() {
    const parent = canvas.parentElement;
    if (!parent) return;
    const w = parent.clientWidth || 140;
    const h = parent.clientHeight || 220;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  const clock = new THREE.Clock();
  let penVisible = true;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      penVisible = entries.some((e) => e.isIntersecting);
    }, { rootMargin: '120px' }).observe(canvas);
  }
  function animate() {
    requestAnimationFrame(animate);
    if (!penVisible) return;
    const t = clock.getElapsedTime();
    boostSpin *= 0.92;
    penGroup.position.y = Math.sin(t * 2.0) * 0.1;
    penGroup.rotation.y += (targetRotY - penGroup.rotation.y) * 0.06 + boostSpin;
    renderer.render(scene, camera);
  }
  animate();
}
