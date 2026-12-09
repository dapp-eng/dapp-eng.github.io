import { loadPortfolioState, savePortfolioState } from './data/defaultState.js?v=91024';
import { initTimeLighting } from './systems/timeLighting.js?v=91024';
import { initIdQuote } from './ui/idQuote.js';
import { initPortfolioPdf } from './ui/portfolioPdf.js';
import { initWorkbenchScene } from './three/workbenchScene.js?v=91024';
import { initContactPenScene } from './three/contactPenScene.js?v=91024';
import { initPullSwitchPhysics } from './systems/pullSwitchPhysics.js?v=91024';
import { initLanyardPhysics } from './systems/lanyardPhysics.js?v=91024';
import { initKnowledgeGraph } from './systems/knowledgeGraph.js?v=91024';
import { loadGitHubOtherProjects, renderGitHubReposList } from './systems/githubLoader.js?v=91024';
import { initMiniGamesHub } from './games/miniGames.js?v=91024';
import { initMotionAndScroll } from './animations/motionController.js?v=91024';
import { initSecretAdmin } from './ui/adminSystem.js?v=91024';
import {
  initExpMilestoneScene,
  initSlateCursorAndParticles,
  initAmbientBackgrounds
} from './three/effectsScene.js?v=91024';
import {
  renderStaticTranslations,
  renderHero,
  renderAboutAndPartners,
  renderSkillsAndMarquee,
  renderProjects,
  renderPhotoClipsDeck,
  renderExperienceTimeline,
  renderCertificatesAndPub,
  renderTestimonials,
  renderContactSection,
  createMediaModalController
} from './ui/renderers.js?v=91024';

import { I18N } from './ui/i18n.js?v=91024';
import { initScrambleText } from './animations/scrambleText.js?v=91024';

import { pauseOffscreenAnimations } from './systems/perf.js';
import { initPageText, setPageText } from './ui/pageText.js?v=91024';

function safe(label, fn, fallback = null) {
  try {
    return fn();
  } catch (err) {
    console.error(`[init:${label}]`, err);
    return fallback;
  }
}

const pendingLazy = new Map();
function whenNearViewport(selector, fn, margin = '400px') {
  const el = document.querySelector(selector);
  if (!el) return;
  if (!('IntersectionObserver' in window)) { safe(selector, fn); return; }
  pendingLazy.get(selector)?.disconnect();
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    pendingLazy.delete(selector);
    safe(selector, fn);
  }, { rootMargin: `${margin} 0px` });
  pendingLazy.set(selector, io);
  io.observe(el);
}

const defaultUi = { ...I18N.en };
let state = loadPortfolioState();
initPageText(state.pageText);
const currentLang = 'en';
let activeFilter = 'all';
let searchQuery = '';
let projectsExpanded = false;

function showToast(msg) {
  const toast = document.getElementById('toast-banner');
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => toast.classList.remove('show'), 2800);
}

const mediaModal = createMediaModalController();

let adminApi = null;
let motionApi = null;
let lightingApi = null;
let pullSwitchApi = null;

function renderProjectsSection() {
  renderProjects(
    state,
    activeFilter,
    searchQuery,
    (item) => mediaModal.open(item),
    (tab, id) => adminApi?.openItemEditor(tab, id),
    currentLang,
    projectsExpanded,
    (val) => {
      projectsExpanded = Boolean(val);
      renderProjectsSection();
    }
  );
  motionApi?.refreshScrollAnimations?.();
}

function renderAll() {
  const step = (label, fn) => safe(`render:${label}`, fn);
  step('pageText', () => setPageText(state.pageText));
  step('i18n', () => Object.assign(I18N.en, defaultUi, state.ui));
  step('static', () => renderStaticTranslations(currentLang));
  step('hero', () => renderHero(state, currentLang));
  step('about', () => renderAboutAndPartners(state, currentLang));
  step('skills', () => renderSkillsAndMarquee(state));
  step('projects', renderProjectsSection);
  step('github', () => renderGitHubReposList(currentLang));
  step('clips', () => renderPhotoClipsDeck(state, (item) => mediaModal.open(item), currentLang));
  step('experience', () => renderExperienceTimeline(
    state,
    (item) => mediaModal.open(item),
    currentLang,
    () => whenNearViewport('#experience-timeline', initExpMilestoneScene)
  ));
  step('certs', () => renderCertificatesAndPub(state, (item) => mediaModal.open(item), currentLang));
  step('testimonials', () => renderTestimonials(
    state,
    (next) => {
      state = next;
    },
    savePortfolioState,
    showToast
  ));
  if (document.body.classList.contains('admin-active')) {
    document.querySelectorAll('.admin-only-btn').forEach((b) => {
      b.style.display = 'inline-flex';
    });
  }
  motionApi?.refreshScrollAnimations?.();
}

if ('scrollRestoration' in history) {
  history.scrollRestoration = 'manual';
}
if (window.location.hash) {
  history.replaceState(null, '', window.location.pathname + window.location.search);
}
window.scrollTo(0, 0);

const workbenchApi = safe('workbench', () => initWorkbenchScene(
  (sec) => motionApi?.scrollToSection(sec),
  (isLampOn) => showToast(isLampOn ? 'Desk lamp switched ON' : 'Desk lamp switched OFF'),
  (mode) => selectTime(mode)
));

function selectTime(mode) {
  workbenchApi?.setLampForce(null);
  if (!lightingApi) return;
  if (mode === 'auto') {
    lightingApi.resetAuto();
    showToast('Automatic lighting is on');
    return;
  }
  lightingApi.setTheme(mode);
  showToast('Light mode changed · press reset for automatic');
}

lightingApi = initTimeLighting((mode) => {
  workbenchApi?.updateLightingForMode(mode);
  pullSwitchApi?.syncVisual();
});

pullSwitchApi = initPullSwitchPhysics(() => {
  const next = lightingApi.toggleBrightness();
  workbenchApi?.setLampForce(next === 'dark');
  workbenchApi?.updateLightingForMode(lightingApi.getState().timeTheme);
  pullSwitchApi?.syncVisual();
  showToast(next === 'dark' ? 'Dark mode · Desk lamp ON' : 'Light mode · Studio daylight');
});

motionApi = safe('motion', () => initMotionAndScroll(workbenchApi));
motionApi?.scrollToTopImmediate?.();

window.addEventListener('beforeunload', () => {
  window.scrollTo(0, 0);
});

window.addEventListener('pageshow', () => {
  requestAnimationFrame(() => motionApi?.scrollToTopImmediate?.());
});

adminApi = initSecretAdmin(
  () => state,
  (next) => {
    state = next;
  },
  renderAll,
  showToast
);

const bootStartedAt = performance.now();
let skeletonDismissed = false;

function dismissPageSkeleton() {
  if (skeletonDismissed) return;
  skeletonDismissed = true;
  clearTimeout(window.__skFailsafe);
  const sk = document.getElementById('page-skeleton');
  if (!sk) return;
  sk.classList.add('is-done');
  safe('hero-entrance', () => motionApi?.playHeroEntrance?.());
  setTimeout(() => sk.remove(), 460);
}

// Konten utama dirender dulu, lalu skeleton ditutup.
safe('renderAll', renderAll);

// Fallback tetap didaftarkan SEBELUM init berat, bukan sesudahnya.
setTimeout(dismissPageSkeleton, 1200);
const fontsPromise = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
Promise.race([fontsPromise, new Promise((r) => setTimeout(r, 500))]).then(() => {
  const remaining = Math.max(0, 250 - (performance.now() - bootStartedAt));
  setTimeout(dismissPageSkeleton, remaining);
});

// Init berat (WebGL, canvas, game) ditunda supaya tidak memblokir first paint.
const idle = window.requestIdleCallback
  ? (fn) => window.requestIdleCallback(fn, { timeout: 1500 })
  : (fn) => setTimeout(fn, 200);

safe('scramble', initScrambleText);
safe('github', () => loadGitHubOtherProjects(state.profile.githubUser, currentLang));
safe('contact', () => renderContactSection(state, showToast));
safe('pause-offscreen', pauseOffscreenAnimations);

idle(() => {
  safe('lanyard', () => initLanyardPhysics(state.profile.portfolioUrl));
  safe('id-quote', initIdQuote);
  safe('portfolio-pdf', () => initPortfolioPdf({ getState: () => state, showToast }));
  whenNearViewport('#contact', initContactPenScene, '300px');
  safe('knowledge-graph', () => initKnowledgeGraph(state));
  idle(() => {
    safe('cursor-particles', initSlateCursorAndParticles);
    safe('ambient-bg', initAmbientBackgrounds);
    safe('mini-games', initMiniGamesHub);
  });
});

document.querySelectorAll('.top-nav .nav-link, .scroll-link').forEach((link) => {
  link.addEventListener('click', (e) => {
    const href = link.getAttribute('href');
    if (href && href.startsWith('#')) {
      e.preventDefault();
      document.getElementById('nav-links')?.classList.remove('open');
      motionApi?.scrollToSection(href);
    }
  });
});

const navLinksEl = document.getElementById('nav-links');
const mobileMenuBtn = document.getElementById('mobile-menu-btn');

mobileMenuBtn?.addEventListener('click', (e) => {
  e.stopPropagation();
  navLinksEl?.classList.toggle('open');
});

document.addEventListener('pointerdown', (e) => {
  if (!navLinksEl || !navLinksEl.classList.contains('open')) return;
  const insideMenu = navLinksEl.contains(e.target);
  const onToggle = mobileMenuBtn && mobileMenuBtn.contains(e.target);
  if (!insideMenu && !onToggle) {
    navLinksEl.classList.remove('open');
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && navLinksEl?.classList.contains('open')) {
    navLinksEl.classList.remove('open');
  }
});

document.getElementById('view-cards-btn')?.addEventListener('click', () => {
  document.getElementById('view-cards-btn').classList.add('active');
  document.getElementById('view-radar-btn').classList.remove('active');
  document.getElementById('skills-grid-cards').classList.remove('hidden');
  document.getElementById('radar-wrap-card').classList.remove('active');
});

document.getElementById('view-radar-btn')?.addEventListener('click', () => {
  document.getElementById('view-radar-btn').classList.add('active');
  document.getElementById('view-cards-btn').classList.remove('active');
  document.getElementById('skills-grid-cards').classList.add('hidden');
  document.getElementById('radar-wrap-card').classList.add('active');
});

document.querySelectorAll('.filter-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    activeFilter = btn.dataset.filter || 'all';
    document.querySelectorAll('.filter-pill').forEach((b) => b.classList.toggle('active', b === btn));
    renderProjectsSection();
  });
});

document.getElementById('project-search-input')?.addEventListener('input', (e) => {
  searchQuery = e.target.value;
  renderProjectsSection();
});
