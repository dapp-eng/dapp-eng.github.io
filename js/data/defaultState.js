import { CV_DATA } from './cvData.js?v=91024';
import { PROJECT_DETAILS } from './projectDetails.js?v=91024';

const KEY = 'daffa_workbench_portfolio_v4';
const OLD_KEY = 'daffa_workbench_portfolio_v3';
const clone = (o) => JSON.parse(JSON.stringify(o));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const hasIds = (a) => Array.isArray(a) && a.every((x) => x && x.id);

function buildBase() {
  const base = clone(CV_DATA);
  base.ui = base.ui || {};
  base.pageText = base.pageText || {};
  base.projects.forEach((p) => {
    if (!p.details && PROJECT_DETAILS[p.id]) p.details = clone(PROJECT_DETAILS[p.id]);
  });
  return base;
}

function diff(base, cur) {
  if (same(base, cur)) return undefined;
  if (hasIds(base) && hasIds(cur)) {
    const map = new Map(base.map((x) => [x.id, x]));
    const ids = new Set(cur.map((x) => x.id));
    const out = { $list: cur.map((x) => x.id), p: {}, a: {}, d: base.filter((x) => !ids.has(x.id)).map((x) => x.id) };
    cur.forEach((x) => {
      if (!map.has(x.id)) out.a[x.id] = x;
      else if (!same(map.get(x.id), x)) out.p[x.id] = diff(map.get(x.id), x);
    });
    return out;
  }
  if (isObj(base) && isObj(cur)) {
    const out = { $obj: {} };
    Object.keys(cur).forEach((k) => {
      const d = diff(base[k], cur[k]);
      if (d !== undefined) out.$obj[k] = d;
    });
    return out;
  }
  return { $val: cur };
}

function apply(base, patch) {
  if (!patch) return base;
  if ('$val' in patch) return patch.$val;
  if (patch.$obj) {
    const out = { ...(base || {}) };
    Object.entries(patch.$obj).forEach(([k, v]) => { out[k] = apply(out[k], v); });
    return out;
  }
  const map = new Map((base || []).map((x) => [x.id, x]));
  const out = patch.$list
    .map((id) => patch.a[id] || (map.has(id) ? apply(map.get(id), patch.p[id]) : null))
    .filter(Boolean);
  (base || []).forEach((x, i) => {
    if (!patch.$list.includes(x.id) && !patch.d.includes(x.id)) out.splice(i, 0, x);
  });
  return out;
}

function migrate(base, old) {
  ['projects', 'experiences', 'achievements', 'clips', 'certifications'].forEach((k) => {
    (old[k] || []).forEach((item) => {
      const target = base[k].find((x) => x.id === item.id);
      if (!target) { if (item.id) base[k].push(item); return; }
      ['docImage', 'infographicUrl', 'pptUrl', 'reportUrl'].forEach((f) => { if (item[f]) target[f] = item[f]; });
    });
  });
  ['summaryEn', 'summaryId', 'email'].forEach((f) => { if (old.profile?.[f]) base.profile[f] = old.profile[f]; });
  const names = new Set(base.testimonials.map((t) => t.name.toLowerCase()));
  base.testimonials.push(...(old.testimonials || []).filter((t) => t.name && !names.has(t.name.toLowerCase())));
  return base;
}

export function loadPortfolioState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if ((CV_DATA.publishedAt || 0) > (saved?.at || 0)) return buildBase();
      return apply(buildBase(), saved && 'at' in saved ? saved.patch : saved);
    }
    if (CV_DATA.publishedAt) return buildBase();
    const old = localStorage.getItem(OLD_KEY);
    return old ? migrate(buildBase(), JSON.parse(old)) : buildBase();
  } catch {
    return buildBase();
  }
}

export function savePortfolioState(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ at: CV_DATA.publishedAt || 0, patch: diff(buildBase(), state) || null }));
    return true;
  } catch {
    return false;
  }
}

export function resetPortfolioState() {
  localStorage.removeItem(KEY);
  localStorage.removeItem(OLD_KEY);
  return buildBase();
}
