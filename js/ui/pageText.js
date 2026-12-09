let map = {};
const seen = new Map();
const SKIP = 'script,style,#admin-panel-modal,#admin-login-modal,#page-skeleton,#sticky-notes-grid,#other-gh-grid,.sc-word,[data-i18n],[data-count-val]';
const DATA_ZONES = '#hero-chips-container,#hero-role-stack,#hero-subline,#about-narrative,#stats-highlight-grid,#partners-grid,#marquee-row-1,#marquee-row-2,#skills-grid-cards,#projects-kpi-grid,#clips-room-stage,#clips-tour-title,#experience-timeline,#cert-spotlight-row,#cert-stream-top,#cert-stream-bottom,#cert-inspector-panel,#bts-photo-grid,#publication-card';
const hasLetters = (s) => /\p{L}{2}|\d{3}/u.test(s);

function record(key, original, data) {
  if (!seen.has(key)) seen.set(key, { key, original, data });
}

function applyText(node) {
  const el = node.parentElement;
  if (!el || el.closest(SKIP)) return;
  if (node.__o === undefined) node.__o = node.nodeValue;
  const original = node.__o.trim();
  if (!hasLetters(original)) return;
  const scope = el.closest('section[id]')?.id || el.closest('header,footer,.modal-backdrop')?.id || el.closest('header,footer')?.tagName.toLowerCase() || 'lainnya';
  const key = `${scope}::${original}`;
  record(key, original, Boolean(el.closest(DATA_ZONES)));
  const next = map[key] ? node.__o.replace(original, () => map[key]) : node.__o;
  if (node.nodeValue !== next) node.nodeValue = next;
}

function applyLink(a) {
  if (a.closest('#admin-panel-modal,#partners-grid,#projects-kpi-grid,#other-gh-grid,#publication-card')) return;
  const original = a.dataset.href0 || a.getAttribute('href');
  if (!/^(https?:|mailto:|tel:)/.test(original)) return;
  a.dataset.href0 = original;
  record(`link::${original}`, original);
  a.setAttribute('href', map[`link::${original}`] || original);
}

function walk(root) {
  if (root.nodeType === 3) return applyText(root);
  if (root.nodeType !== 1) return;
  if (root.matches('a[href]')) applyLink(root);
  root.querySelectorAll('a[href]').forEach(applyLink);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) applyText(w.currentNode);
}

export const translate = (text) => {
  const s = String(text);
  if (!hasLetters(s)) return s;
  record(`canvas::${s}`, s);
  return map[`canvas::${s}`] || s;
};

export function setPageText(overrides) {
  map = overrides || {};
  walk(document.body);
}

export function initPageText(overrides) {
  const proto = CanvasRenderingContext2D.prototype;
  ['fillText', 'measureText', 'strokeText'].forEach((name) => {
    const native = proto[name];
    proto[name] = function patched(text, ...rest) { return native.call(this, translate(text), ...rest); };
  });
  window.__tr = translate;
  setPageText(overrides);
  new MutationObserver((list) => list.forEach((m) => m.addedNodes.forEach(walk)))
    .observe(document.body, { childList: true, subtree: true });
}

export function listPageText(state) {
  const data = new Set();
  (function collect(v) {
    if (typeof v === 'string') data.add(v.trim());
    else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => k !== 'pageText' && collect(x));
  })(state);
  return [...seen.values()].filter((e) => !(e.data && data.has(e.original)));
}
