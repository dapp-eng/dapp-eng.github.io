const GLYPHS = 'abcdefghijklmnopqrstuvwxyz';
const seen = new WeakSet();

function play(el) {
  if (el.querySelector('.sc-word')) return;
  const text = el.textContent;
  const chars = [];
  const words = text.split(/(\s+)/).map((part) => {
    if (!part.trim()) return document.createTextNode(part);
    const word = document.createElement('span');
    word.className = 'sc-word';
    [...part].forEach((c) => {
      const s = word.appendChild(document.createElement('span'));
      s.className = 'sc-ch';
      s.textContent = c;
      chars.push({ s, c, end: 380 + chars.length * 55 + Math.random() * 180 });
    });
    return word;
  });
  el.style.setProperty('--sc-color', getComputedStyle(el).color);
  el.setAttribute('aria-label', text);
  el.replaceChildren(...words);
  const first = el.firstChild;
  const start = performance.now();
  let swap = 0;
  (function frame(now) {
    if (el.firstChild !== first) return;
    const t = now - start;
    const change = now - swap > 55;
    if (change) swap = now;
    chars.forEach(({ s, c, end }) => {
      if (t >= end) s.classList.add('done');
      else if (change) {
        const g = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        s.dataset.g = c === c.toUpperCase() ? g.toUpperCase() : g;
      }
    });
    if (chars.some((x) => t < x.end)) requestAnimationFrame(frame);
    else { el.textContent = text; el.removeAttribute('aria-label'); }
  })(start);
}

export function initScrambleText() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting, intersectionRatio }) => {
      if (intersectionRatio >= 0.6 && !seen.has(target)) { seen.add(target); play(target); }
      else if (!isIntersecting) seen.delete(target);
    });
  }, { threshold: [0, 0.6] });
  document.querySelectorAll('.editorial-italic').forEach((el) => io.observe(el));
}
