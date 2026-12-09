// Sticky note under the ID card (desktop panel).
// Fixed in place. Swiping the mouse horizontally across it (or clicking it) tears the sheet off; a fresh sheet with
// the next quote and colour drops in. Touch/pen use a tap, keyboard uses Enter/Space.

const QUOTES = [
  { q: 'All models are wrong, but some are useful.', a: 'George E. P. Box' },
  { q: 'The best way to predict the future is to invent it.', a: 'Alan Kay' },
  { q: 'Imagination is more important than knowledge.', a: 'Albert Einstein' },
  { q: 'If I have seen further, it is by standing on the shoulders of giants.', a: 'Isaac Newton' },
  { q: 'The only way to do great work is to love what you do.', a: 'Steve Jobs' },
  { q: 'Machines take me by surprise with great frequency.', a: 'Alan Turing' }
];

const TONES = ['yellow', 'pink', 'mint', 'sky', 'lavender', 'peach'];
const SWIPE_DISTANCE = 46; // px of net horizontal mouse travel needed to tear

export function initIdQuote() {
  const panel = document.getElementById('id-extra-panel');
  const note = panel?.querySelector('.id-quote-note');
  if (!panel || !note) return null;

  const textEl = note.querySelector('blockquote');
  const authorEl = note.querySelector('.id-quote-author');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let quoteIdx = 0;
  let tone = note.dataset.tone || TONES[0];
  let busy = false;

  function paint(idx, nextTone) {
    const item = QUOTES[idx];
    textEl.textContent = `\u201C${item.q}\u201D`;
    authorEl.textContent = item.a;
    note.classList.toggle('is-long', item.q.length > 46);
    tone = nextTone;
    note.dataset.tone = nextTone;
  }
  paint(0, tone);

  function tear(dir = 1) {
    if (busy) return;
    busy = true;

    if (!reduceMotion && note.animate) {
      const clone = note.cloneNode(true);
      clone.removeAttribute('tabindex');
      clone.removeAttribute('role');
      clone.setAttribute('aria-hidden', 'true');
      clone.classList.add('is-torn-clone');
      clone.style.position = 'absolute';
      clone.style.left = `${note.offsetLeft}px`;
      clone.style.top = `${note.offsetTop}px`;
      clone.style.width = `${note.offsetWidth}px`;
      clone.style.height = `${note.offsetHeight}px`;
      clone.style.margin = '0';
      clone.style.pointerEvents = 'none';
      clone.style.zIndex = '5';
      panel.appendChild(clone);

      const fly = clone.animate(
        [
          { translate: '0 0', rotate: '0deg', opacity: 1 },
          { translate: `${-dir * 6}px 4px`, rotate: `${-dir * 5}deg`, opacity: 1, offset: 0.22 },
          { translate: `${dir * 320}px -110px`, rotate: `${dir * 34}deg`, opacity: 0 }
        ],
        { duration: 640, easing: 'cubic-bezier(0.45, 0, 0.75, 0.55)', fill: 'forwards' }
      );
      fly.onfinish = () => clone.remove();
      fly.oncancel = () => clone.remove();
    }

    quoteIdx = (quoteIdx + 1) % QUOTES.length;
    paint(quoteIdx, TONES[(TONES.indexOf(tone) + 1) % TONES.length]);

    if (!reduceMotion && note.animate) {
      note.animate(
        [
          { opacity: 0, translate: '0 -14px', scale: 0.92 },
          { opacity: 1, translate: '0 0', scale: 1 }
        ],
        { duration: 420, delay: 160, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' }
      );
    }
    setTimeout(() => { busy = false; }, reduceMotion ? 50 : 640);
  }

  // A horizontal swipe of the mouse across the note tears it off.
  // Vertical or tiny movements do nothing; back-and-forth wiggles cancel out.
  let lastX = null;
  let lastY = null;
  let travelX = 0;

  note.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    if (lastX === null) {
      lastX = e.clientX;
      lastY = e.clientY;
      return;
    }
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    if (busy) {
      travelX = 0;
      return;
    }
    if (Math.abs(dy) > Math.abs(dx)) {
      travelX *= 0.5;
      return;
    }
    travelX += dx;
    if (Math.abs(travelX) >= SWIPE_DISTANCE) {
      const dir = travelX > 0 ? 1 : -1;
      travelX = 0;
      tear(dir);
    }
  });

  note.addEventListener('pointerleave', () => {
    lastX = null;
    lastY = null;
    travelX = 0;
  });

  // Click / tap (any pointer) also tears the note.
  note.addEventListener('click', (e) => {
    if (e.detail === 0) return; // keyboard-synthesised click is handled by keydown
    const r = note.getBoundingClientRect();
    tear(e.clientX < r.left + r.width / 2 ? 1 : -1);
  });

  note.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      tear(1);
    }
  });


  // Keep the note optically centred in the gap between the ID card and the CV button.
  const card = document.getElementById('lanyard-card-wrap');
  const stage = document.getElementById('lanyard-badge-stage');
  const cv = document.getElementById('cv-download-box');
  const OPTICAL_NUDGE = -6; // the drop shadow makes the bottom look heavier

  function centerNote() {
    if (!card || !stage || !cv || !panel.offsetParent) return;
    note.style.top = '0px';
    const cardRect = card.getBoundingClientRect();
    const stageBottom = cardRect.top + card.clientTop + stage.offsetTop + stage.offsetHeight;
    const cvTop = cv.getBoundingClientRect().top;
    const nr = note.getBoundingClientRect();
    const delta = (stageBottom + cvTop) / 2 - (nr.top + nr.height / 2) + OPTICAL_NUDGE;
    note.style.top = `${Math.round(Math.max(-70, Math.min(70, delta)))}px`;
  }

  requestAnimationFrame(centerNote);
  window.addEventListener('load', centerNote);
  window.addEventListener('resize', centerNote);
  if (document.fonts?.ready) document.fonts.ready.then(centerNote);
  if ('ResizeObserver' in window && card) new ResizeObserver(centerNote).observe(card);

  return { tear };
}
