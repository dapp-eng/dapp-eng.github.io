import { loadPortfolioState, savePortfolioState } from './data/defaultState.js?v=17';
import { initTimeLighting } from './systems/timeLighting.js?v=10';
import { initWorkbenchScene } from './three/workbenchScene.js?v=7';
import { initContactPenScene } from './three/contactPenScene.js?v=6';
import { initPullSwitchPhysics } from './systems/pullSwitchPhysics.js?v=3';
import { initLanyardPhysics } from './systems/lanyardPhysics.js';
import { initKnowledgeGraph } from './systems/knowledgeGraph.js';
import { loadGitHubOtherProjects, renderGitHubReposList } from './systems/githubLoader.js?v=19';
import { initMiniGamesHub } from './games/miniGames.js?v=6';
import { initMotionAndScroll } from './animations/motionController.js?v=18';
import { initSecretAdmin } from './ui/adminSystem.js?v=20';
import { initExpMilestoneScene, initSlateCursorAndParticles } from './three/effectsScene.js?v=19';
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
} from './ui/renderers.js?v=20';

let state = loadPortfolioState();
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
  renderStaticTranslations(currentLang);
  renderHero(state, currentLang);
  renderAboutAndPartners(state, currentLang);
  renderSkillsAndMarquee(state);
  renderProjectsSection();
  renderGitHubReposList(currentLang);
  renderPhotoClipsDeck(state, (item) => mediaModal.open(item), currentLang);
  renderExperienceTimeline(state, (item) => mediaModal.open(item), currentLang, initExpMilestoneScene);
  renderCertificatesAndPub(state, (item) => mediaModal.open(item), currentLang);
  renderTestimonials(
    state,
    (next) => {
      state = next;
    },
    savePortfolioState,
    showToast
  );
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

const workbenchApi = initWorkbenchScene(
  (sec) => motionApi?.scrollToSection(sec),
  (isLampOn) => showToast(isLampOn ? 'Desk lamp switched ON' : 'Desk lamp switched OFF')
);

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

motionApi = initMotionAndScroll(workbenchApi);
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
  const sk = document.getElementById('page-skeleton');
  if (!sk) return;
  sk.classList.add('is-done');
  setTimeout(() => sk.remove(), 460);
}

renderAll();
initLanyardPhysics(state.profile.portfolioUrl);
initContactPenScene();
initKnowledgeGraph(state);
initSlateCursorAndParticles();
loadGitHubOtherProjects(state.profile.githubUser, currentLang);
initMiniGamesHub();
renderContactSection(state, showToast);

const fontsPromise = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
Promise.race([fontsPromise, new Promise((r) => setTimeout(r, 900))]).then(() => {
  const elapsed = performance.now() - bootStartedAt;
  const remaining = Math.max(0, 420 - elapsed);
  setTimeout(dismissPageSkeleton, remaining);
});
setTimeout(dismissPageSkeleton, 1800);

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
    projectsExpanded = true;
    document.querySelectorAll('.filter-pill').forEach((b) => b.classList.toggle('active', b === btn));
    renderProjectsSection();
  });
});

document.getElementById('project-search-input')?.addEventListener('input', (e) => {
  searchQuery = e.target.value;
  if (searchQuery.trim().length > 0) {
    projectsExpanded = true;
  }
  renderProjectsSection();
});
