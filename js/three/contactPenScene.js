export function initContactPenScene() {
  const canvas = document.getElementById('contact-pen-canvas');
  if (!canvas || typeof THREE === 'undefined') return null;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.5, '#60a5fa');
  grad.addColorStop(1, '#0c2b57');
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

  const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x0b2239, 1.0);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffffff, 1.4);
  key.position.set(3, 5, 4);
  scene.add(key);

  const penGroup = new THREE.Group();
  const barrelMat = new THREE.MeshStandardMaterial({ color: 0x0c2b57, roughness: 0.22, metalness: 0.55 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.18, metalness: 0.9 });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.16, metalness: 0.92 });

  const bodyProfile = [
    new THREE.Vector2(0.0, 1.24),
    new THREE.Vector2(0.085, 1.22),
    new THREE.Vector2(0.115, 1.08),
    new THREE.Vector2(0.132, 0.2),
    new THREE.Vector2(0.125, -0.78),
    new THREE.Vector2(0.095, -0.92),
    new THREE.Vector2(0.082, -1.26)
  ];
  const body = new THREE.Mesh(new THREE.LatheGeometry(bodyProfile, 32), barrelMat);
  penGroup.add(body);

  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.138, 0.138, 0.1, 28), goldMat);
  ring.position.set(0, 0.22, 0);
  penGroup.add(ring);

  const gripRing = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.045, 28), goldMat);
  gripRing.position.set(0, -0.86, 0);
  penGroup.add(gripRing);

  const nibBase = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.42, 24), goldMat);
  nibBase.rotation.x = Math.PI;
  nibBase.position.set(0, -1.46, 0);
  penGroup.add(nibBase);

  const nibSlit = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, 0.26, 0.09),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 })
  );
  nibSlit.position.set(0, -1.44, 0.015);
  penGroup.add(nibSlit);

  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.82, 0.036), goldMat);
  clip.position.set(0, 0.68, 0.145);
  penGroup.add(clip);

  const clipTip = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 16), goldMat);
  clipTip.position.set(0, 0.28, 0.148);
  penGroup.add(clipTip);

  const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.115, 0.14, 24), goldMat);
  finial.position.set(0, 1.24, 0);
  penGroup.add(finial);

  penGroup.rotation.z = -0.52;
  penGroup.rotation.x = 0.22;
  scene.add(penGroup);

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
  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    boostSpin *= 0.92;
    penGroup.position.y = Math.sin(t * 2.0) * 0.1;
    penGroup.rotation.y += (targetRotY - penGroup.rotation.y) * 0.06 + boostSpin;
    renderer.render(scene, camera);
  }
  animate();
}
