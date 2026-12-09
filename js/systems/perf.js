export const LITE = Boolean(
  (navigator.deviceMemory && navigator.deviceMemory <= 4) ||
  (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
  navigator.connection?.saveData
);

export const dprCap = (max = 2) => Math.min(window.devicePixelRatio || 1, LITE ? Math.min(max, 1.25) : max);

export function pauseOffscreenAnimations() {
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => e.target.classList.toggle('is-offscreen', !e.isIntersecting));
  }, { rootMargin: '250px 0px' });
  document.querySelectorAll('main > section, footer').forEach((el) => io.observe(el));
}
