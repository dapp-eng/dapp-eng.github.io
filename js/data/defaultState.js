import { CV_DATA } from './cvData.js?v=17';

const STORAGE_KEY = 'daffa_workbench_portfolio_v3';

function cloneData(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function mergeById(defaultList, savedList) {
  if (!Array.isArray(savedList) || savedList.length === 0) return cloneData(defaultList);
  const savedMap = new Map(savedList.map((item) => [item.id, item]));
  const merged = defaultList.map((item) => {
    const prev = savedMap.get(item.id);
    if (!prev) return cloneData(item);
    return {
      ...cloneData(item),
      docImage: prev.docImage || item.docImage || '',
      infographicUrl: prev.infographicUrl || item.infographicUrl || '',
      pptUrl: prev.pptUrl || item.pptUrl || '',
      reportUrl: prev.reportUrl || item.reportUrl || ''
    };
  });
  savedList.forEach((item) => {
    if (item.id && !defaultList.some((d) => d.id === item.id)) {
      merged.push(item);
    }
  });
  return merged;
}

function mergeTestimonials(defaultList, savedList) {
  if (!Array.isArray(savedList) || savedList.length === 0) return cloneData(defaultList);
  const savedNames = new Set(savedList.map((item) => String(item.name || '').toLowerCase()));
  const merged = cloneData(savedList);
  defaultList.forEach((item) => {
    if (!savedNames.has(String(item.name || '').toLowerCase())) {
      merged.push(cloneData(item));
    }
  });
  return merged;
}

export function loadPortfolioState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneData(CV_DATA);
    const parsed = JSON.parse(raw);
    const base = cloneData(CV_DATA);
    return {
      ...base,
      profile: { ...base.profile, ...(parsed.profile || {}) },
      projects: mergeById(base.projects, parsed.projects),
      experiences: mergeById(base.experiences, parsed.experiences),
      achievements: mergeById(base.achievements, parsed.achievements),
      clips: mergeById(base.clips, parsed.clips),
      certifications: mergeById(base.certifications, parsed.certifications),
      testimonials: mergeTestimonials(base.testimonials, parsed.testimonials)
    };
  } catch {
    return cloneData(CV_DATA);
  }
}

export function savePortfolioState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function resetPortfolioState() {
  localStorage.removeItem(STORAGE_KEY);
  return cloneData(CV_DATA);
}
