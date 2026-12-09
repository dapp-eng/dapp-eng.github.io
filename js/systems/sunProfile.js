// Continuous daylight profile shared by the 3D workbench and the CSS sunlight overlays.
// Every value is interpolated by hour so the light drifts smoothly instead of jumping
// between "morning / afternoon / golden" presets.

const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];

// hour, then lighting values.
// sun/sky/gnd/glow: RGB 0-255 · si/hi/gi: light intensities · ex: tone-mapping exposure
// env: environment-map strength · warm/hot: overlay colours · k: overlay strength 0-1
// x: sun glow position (% of width) · deg: gradient angle · shift: shaft offset (%) · ang: shaft angle
const KEYS = [
  { h: 5.0,  sun: hex(0xff9f5a), si: 1.2,  sky: hex(0xf5c88f), gnd: hex(0x0b2244), hi: 0.44, glow: hex(0xf59e0b), gi: 0.3,  ex: 1.04, env: 0.84, warm: [255, 170, 90],  hot: [240, 110, 60], k: 0.62, x: 6,  deg: 118, shift: 0,  ang: -9 },
  { h: 7.5,  sun: hex(0xffb44c), si: 1.5,  sky: hex(0xfde68a), gnd: hex(0x0b2244), hi: 0.5,  glow: hex(0xf59e0b), gi: 0.34, ex: 1.08, env: 0.88, warm: [255, 196, 92],  hot: [249, 140, 40], k: 0.95, x: 12, deg: 124, shift: 0,  ang: -8 },
  { h: 10.0, sun: hex(0xffcb80), si: 1.56, sky: hex(0xf1dfae), gnd: hex(0x0b2547), hi: 0.5,  glow: hex(0xeaa23b), gi: 0.32, ex: 1.04, env: 0.84, warm: [255, 204, 108], hot: [250, 158, 60], k: 0.8,  x: 28, deg: 150, shift: 14, ang: -5 },
  { h: 12.5, sun: hex(0xffdca0), si: 1.52, sky: hex(0xb2d0f2), gnd: hex(0x0c284e), hi: 0.48, glow: hex(0x4f8ff0), gi: 0.3,  ex: 0.97, env: 0.76, warm: [255, 214, 138], hot: [255, 178, 84], k: 0.6,  x: 50, deg: 180, shift: 26, ang: 0 },
  { h: 15.0, sun: hex(0xffd096), si: 1.6,  sky: hex(0xe6d8b0), gnd: hex(0x0a2142), hi: 0.48, glow: hex(0xeea040), gi: 0.35, ex: 1.02, env: 0.82, warm: [255, 190, 100], hot: [250, 140, 50], k: 0.74, x: 72, deg: 212, shift: 40, ang: 5 },
  { h: 17.0, sun: hex(0xff8a24), si: 1.68, sky: hex(0xfbbf24), gnd: hex(0x091d3b), hi: 0.46, glow: hex(0xf97316), gi: 0.42, ex: 1.1,  env: 0.88, warm: [255, 160, 70],  hot: [244, 98, 22],  k: 1,    x: 88, deg: 236, shift: 52, ang: 8 },
  { h: 18.5, sun: hex(0xff7a1f), si: 1.5,  sky: hex(0xf59e5b), gnd: hex(0x091d3b), hi: 0.44, glow: hex(0xf97316), gi: 0.44, ex: 1.1,  env: 0.88, warm: [250, 130, 60],  hot: [225, 80, 30],  k: 0.9,  x: 92, deg: 240, shift: 56, ang: 9 }
];

const smooth = (t) => t * t * (3 - 2 * t);
const mix = (a, b, f) => a + (b - a) * f;

function mixValue(a, b, f) {
  if (Array.isArray(a)) return a.map((v, i) => mix(v, b[i], f));
  return mix(a, b, f);
}

function mixProfiles(a, b, f) {
  const out = {};
  Object.keys(a).forEach((key) => {
    if (key === 'h') return;
    out[key] = mixValue(a[key], b[key], f);
  });
  return out;
}

export function cloneProfile(p) {
  const out = {};
  Object.keys(p).forEach((key) => {
    out[key] = Array.isArray(p[key]) ? p[key].slice() : p[key];
  });
  return out;
}

export function sunProfileAt(hour) {
  const h = Math.max(KEYS[0].h, Math.min(KEYS[KEYS.length - 1].h, Number.isFinite(hour) ? hour : 12.5));
  let i = KEYS.findIndex((k) => k.h >= h);
  if (i <= 0) return mixProfiles(KEYS[0], KEYS[0], 0);
  const a = KEYS[i - 1];
  const b = KEYS[i];
  return mixProfiles(a, b, smooth((h - a.h) / (b.h - a.h)));
}

// Dark mode and night keep the original moonlit look.
export function nightProfile(amberGlow = false) {
  return {
    sun: hex(0x4a8fe7), si: 0.38,
    sky: hex(0x1e3a8a), gnd: hex(0x041022), hi: 0.45,
    glow: amberGlow ? hex(0xfbbf24) : hex(0x38bdf8), gi: 0.48,
    ex: 1.12, env: 1,
    warm: [255, 196, 92], hot: [249, 140, 40], k: 0, x: 12, deg: 124, shift: 0, ang: -8
  };
}

// Moves `cur` toward `tgt` in place. Returns true while still changing.
export function approachProfile(cur, tgt, f) {
  let moving = false;
  Object.keys(tgt).forEach((key) => {
    if (Array.isArray(tgt[key])) {
      for (let i = 0; i < tgt[key].length; i += 1) {
        const d = tgt[key][i] - cur[key][i];
        if (Math.abs(d) > 0.02) moving = true;
        cur[key][i] += d * f;
      }
    } else {
      const d = tgt[key] - cur[key];
      if (Math.abs(d) > 0.0005) moving = true;
      cur[key] += d * f;
    }
  });
  return moving;
}

let lastCssKey = '';

export function writeSunCss(p, root = document.documentElement) {
  const r = (v) => Math.round(v);
  const warm = `${r(p.warm[0])}, ${r(p.warm[1])}, ${r(p.warm[2])}`;
  const hot = `${r(p.hot[0])}, ${r(p.hot[1])}, ${r(p.hot[2])}`;
  const k = Math.max(0, Math.min(1, p.k)).toFixed(3);
  const x = `${p.x.toFixed(1)}%`;
  const deg = `${p.deg.toFixed(1)}deg`;
  const shift = p.shift.toFixed(1);
  const ang = `${p.ang.toFixed(1)}deg`;
  const key = [warm, hot, k, x, deg, shift, ang].join('|');
  if (key === lastCssKey) return;
  lastCssKey = key;
  const s = root.style;
  s.setProperty('--sun-warm', warm);
  s.setProperty('--sun-hot', hot);
  s.setProperty('--sun-k', k);
  s.setProperty('--sun-x', x);
  s.setProperty('--sun-deg', deg);
  s.setProperty('--sun-shift', shift);
  s.setProperty('--sun-angle', ang);
}
