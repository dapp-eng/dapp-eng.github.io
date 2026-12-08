export function createMatGlowMaterial(THREE) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uPointer: { value: new THREE.Vector2(0.5, 0.5) },
      uTime: { value: 0 },
      uGlowColor: { value: new THREE.Color(0x38bdf8) },
      uIntensity: { value: 0.25 }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform vec2 uPointer;
      uniform float uTime;
      uniform vec3 uGlowColor;
      uniform float uIntensity;
      void main() {
        float dist = distance(vUv, uPointer);
        float halo = smoothstep(0.32, 0.0, dist);
        float pulse = 0.88 + 0.12 * sin(uTime * 2.2);
        vec2 grid = abs(fract(vUv * vec2(24.0, 18.0) - 0.5) - 0.5) / fwidth(vUv * vec2(24.0, 18.0));
        float line = 1.0 - min(min(grid.x, grid.y), 1.0);
        float alpha = (halo * 0.36 + line * halo * 0.45) * uIntensity * pulse;
        gl_FragColor = vec4(uGlowColor, alpha);
      }
    `
  });
}

export function createFresnelLensMaterial(THREE) {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uColor: { value: new THREE.Color(0xbae6fd) },
      uRimColor: { value: new THREE.Color(0xffffff) }
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      uniform vec3 uColor;
      uniform vec3 uRimColor;
      void main() {
        float fresnel = pow(1.0 - abs(dot(vNormal, vViewDir)), 2.2);
        vec3 col = mix(uColor, uRimColor, fresnel);
        float alpha = 0.22 + fresnel * 0.55;
        gl_FragColor = vec4(col, alpha);
      }
    `
  });
}

export function createLampConeMaterial(THREE) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(0xffcf7d) },
      uStrength: { value: 0.0 }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform vec3 uColor;
      uniform float uStrength;
      void main() {
        float verticalFade = smoothstep(0.0, 0.95, vUv.y);
        float alpha = verticalFade * 0.24 * uStrength;
        gl_FragColor = vec4(uColor, alpha);
      }
    `
  });
}
