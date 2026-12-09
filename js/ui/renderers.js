import { createFlatAnimationSVG } from '../systems/flatIllustrations.js';
import { I18N } from './i18n.js?v=91024';
import { resolveProjectDetails } from '../data/projectDetails.js?v=91024';

import { mountPolaroidLine } from './polaroidLine.js?v=91024';
import { mountHighlights } from './highlightsRoom.js?v=91024';

let radarInstance = null;
let spotIndex = 0;
let testiPage = 0;
let testiSynced = false;
let openProjectId;
let lastProjectFilterKey = '';

function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderMediaThumb(item, fallbackType) {
  if (item.docImage) {
    return `<img src="${item.docImage}" alt="${esc(item.title || item.role)}" loading="lazy">`;
  }
  return createFlatAnimationSVG(item.animType || fallbackType);
}

function renderStackIcon(name) {
  const n = name.toLowerCase();
  if (n.includes('python')) return '<i class="fa-brands fa-python"></i>';
  if (n.includes('docker')) return '<i class="fa-brands fa-docker"></i>';
  if (n.includes('figma')) return '<i class="fa-brands fa-figma"></i>';
  if (n.includes('github')) return '<i class="fa-brands fa-github"></i>';
  if (n.includes('postgres') || n.includes('sql')) return '<i class="fa-solid fa-database"></i>';
  if (n.includes('streamlit') || n.includes('dashboard') || n.includes('vercel') || n.includes('netlify')) {
    return '<i class="fa-solid fa-display"></i>';
  }
  if (n.includes('lstm') || n.includes('lightgbm') || n.includes('xgb') || n.includes('torch')) {
    return '<i class="fa-solid fa-microchip"></i>';
  }
  return '<i class="fa-solid fa-layer-group"></i>';
}

export function renderStaticTranslations(lang) {
  const dict = I18N[lang] || I18N.en;
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    if (dict[key]) el.textContent = dict[key];
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.dataset.i18nPlaceholder;
    if (dict[key]) el.placeholder = dict[key];
  });
}

export function renderHero(state, lang) {
  const p = state.profile;
  const chipsWrap = document.getElementById('hero-chips-container');
  const rolesWrap = document.getElementById('hero-role-stack');
  const sublineEl = document.getElementById('hero-subline');

  if (sublineEl) {
    sublineEl.textContent = lang === 'id' ? p.roleId : p.roleEn;
  }

  if (chipsWrap && Array.isArray(p.heroChips)) {
    chipsWrap.innerHTML = p.heroChips
      .map(
        (c, idx) => `
      <div class="hero-float-chip chip-pos-${idx + 1}">
        <div class="chip-ico" style="background:${c.bg};"><i class="${c.icon}"></i></div>
        <div>
          <span class="chip-kicker">${esc(c.kicker)}</span>
          <span class="chip-label">${esc(c.label)}</span>
        </div>
      </div>
    `
      )
      .join('');
  }

  if (rolesWrap && Array.isArray(p.heroRoles)) {
    rolesWrap.innerHTML = p.heroRoles
      .map((r) => `<div class="hero-role-item">${esc(r)}</div>`)
      .join('');
  }
}

export function renderAboutAndPartners(state, lang) {
  const p = state.profile;
  const dict = I18N[lang] || I18N.en;
  const narrativeEl = document.getElementById('about-narrative');
  const statsGrid = document.getElementById('stats-highlight-grid');
  const partnersGrid = document.getElementById('partners-grid');
  const badgePhoto = document.getElementById('lanyard-front-photo');
  const partnerPhoto = document.getElementById('partner-side-photo');

  if (badgePhoto && p.photo) badgePhoto.src = p.photo;
  if (partnerPhoto && p.photoAlt) partnerPhoto.src = p.photoAlt;

  if (narrativeEl) {
    const mainSum = lang === 'id' ? p.summaryId : p.summaryEn;
    const extSum = lang === 'id' ? p.aboutExtendedId : p.aboutExtendedEn;
    narrativeEl.innerHTML = `
      <div class="bio-head">
        <span class="bio-kicker"><i class="fa-solid fa-feather-pointed"></i> ${esc(dict.aboutCardKicker)}</span>
        <span class="bio-stamp">UNESA · DATA SCIENCE</span>
      </div>
      <p class="bio-lead">${esc(mainSum)}</p>
      <p class="bio-body">${esc(extSum)}</p>
      <div class="bio-focus">
        <span class="bio-focus-label">${esc(dict.aboutFocusLabel)}</span>
        <div class="course-pills">
          ${p.courses.map((c) => `<span class="course-pill">${esc(c)}</span>`).join('')}
        </div>
      </div>
    `;
  }

  if (statsGrid) {
    statsGrid.innerHTML = state.highlightStats
      .map(
        (s) => `
      <div class="stat-hero-card stat-span-${s.span}">
        <div>
          <div class="stat-icon-box"><i class="${s.icon}"></i></div>
          <div class="stat-big-num" data-count-val="${esc(s.value)}">${esc(s.value)}<span class="stat-accent">${esc(s.suffix)}</span></div>
          <div class="stat-label-text">${esc(lang === 'id' ? s.labelId : s.labelEn)}</div>
        </div>
        ${
          s.progress
            ? `<div class="stat-progress-track"><div class="stat-progress-fill" style="width:${s.progress}%"></div></div>`
            : ''
        }
        <i class="${s.icon} stat-watermark"></i>
      </div>
    `
      )
      .join('');
  }

  if (partnersGrid) {
    partnersGrid.innerHTML = state.partners
      .map(
        (pt) => `
      <a class="partner-card ${pt.wide ? 'partner-card-wide' : ''} ${pt.wideFull ? 'partner-card-full' : ''}" href="${pt.url}" target="_blank" rel="noopener">
        <i class="fa-solid fa-arrow-up-right-from-square partner-arrow"></i>
        <div class="partner-logo-box ${pt.darkLogo ? 'dark-logo' : ''}">
          <img src="${pt.logo}" alt="${esc(pt.name)}">
        </div>
        <div class="partner-card-body">
          <div class="partner-title">${esc(pt.name)}</div>
          <div class="partner-sub">${esc(pt.role)}</div>
          <div class="partner-tags">
            ${pt.tags.map((t) => `<span class="partner-pill">${esc(t)}</span>`).join('')}
          </div>
        </div>
      </a>
    `
      )
      .join('');
  }
}

export function renderSkillsAndMarquee(state) {
  const row1 = document.getElementById('marquee-row-1');
  const row2 = document.getElementById('marquee-row-2');
  const skillsGrid = document.getElementById('skills-grid-cards');

  function makePillHTML(item) {
    return `
      <div class="tech-pill-card">
        <img src="${item.icon}" alt="${esc(item.name)}" onerror="this.style.display='none'">
        <span>${esc(item.name)}</span>
      </div>
    `;
  }

  if (row1) {
    const items = [...state.techMarqueeRow1, ...state.techMarqueeRow1];
    row1.innerHTML = items.map(makePillHTML).join('');
  }
  if (row2) {
    const items = [...state.techMarqueeRow2, ...state.techMarqueeRow2];
    row2.innerHTML = items.map(makePillHTML).join('');
  }

  if (skillsGrid) {
    skillsGrid.innerHTML = state.skills
      .map(
        (s) => `
      <div class="skill-card">
        <div class="skill-card-head">
          <div style="display:flex;align-items:center;gap:12px;">
            <div class="skill-ico-badge"><i class="${s.icon}"></i></div>
            <strong style="font-size:15px;">${esc(s.name)}</strong>
          </div>
          <span class="skill-pct">${s.level}%</span>
        </div>
        <p style="font-size:13px;color:var(--text-secondary);line-height:1.45;">${esc(s.stack)}</p>
        <div class="skill-bar-track">
          <div class="skill-bar-fill" style="width:${s.level}%"></div>
        </div>
      </div>
    `
      )
      .join('');
  }

  const radarCanvas = document.getElementById('skills-radar-canvas');
  const radarSide = document.getElementById('radar-side');
  const axes = state.radarAxes || [];
  if (radarSide) {
    const avg = axes.length ? axes.reduce((sum, a) => sum + Number(a.value || 0), 0) / axes.length : 0;
    radarSide.innerHTML = `
      <div class="radar-avg">
        <span>${esc((state.ui && state.ui.radarAvg) || I18N.en.radarAvg)}</span>
        <strong>${avg.toFixed(1)}<small>/ 100</small></strong>
      </div>
      ${axes
        .map(
          (a) => `
        <div class="radar-row">
          <span class="radar-name">${esc(a.label)}</span>
          <span class="radar-val">${esc(a.value)}</span>
          <div class="radar-bar"><i style="width:${Math.max(0, Math.min(100, Number(a.value) || 0))}%"></i></div>
        </div>`
        )
        .join('')}
    `;
  }
  if (radarCanvas && typeof Chart !== 'undefined') {
    if (radarInstance) radarInstance.destroy();
    radarInstance = new Chart(radarCanvas, {
      type: 'radar',
      data: {
        labels: axes.map((a) => a.label),
        datasets: [
          {
            label: 'Proficiency',
            data: axes.map((a) => a.value),
            backgroundColor: (ctx) => {
              const r = ctx.chart.scales && ctx.chart.scales.r;
              if (!r || ![r.xCenter, r.yCenter, r.drawingArea].every(Number.isFinite) || r.drawingArea <= 0) {
                return 'rgba(29, 111, 232, 0.18)';
              }
              const g = ctx.chart.ctx.createRadialGradient(r.xCenter, r.yCenter, 0, r.xCenter, r.yCenter, r.drawingArea);
              g.addColorStop(0, 'rgba(14, 165, 233, 0.34)');
              g.addColorStop(1, 'rgba(29, 111, 232, 0.12)');
              return g;
            },
            borderColor: '#1d6fe8',
            borderWidth: 2,
            borderJoinStyle: 'round',
            pointBackgroundColor: '#ffffff',
            pointBorderColor: '#1d6fe8',
            pointBorderWidth: 2,
            pointRadius: 4,
            pointHoverRadius: 6
          }
        ]
      },
      options: {
        layout: { padding: 4 },
        scales: {
          r: {
            min: 50,
            max: 100,
            ticks: { display: false, stepSize: 10 },
            grid: { color: 'rgba(100, 130, 170, 0.26)', lineWidth: 1 },
            angleLines: { color: 'rgba(100, 130, 170, 0.26)', borderDash: [3, 4] },
            pointLabels: {
              color: '#64748b',
              padding: 7,
              font: { family: "'JetBrains Mono', monospace", size: 10.5, weight: '600' }
            }
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            displayColors: false,
            backgroundColor: '#0b192e',
            padding: 10,
            cornerRadius: 10,
            titleFont: { family: "'JetBrains Mono', monospace", size: 11 },
            bodyFont: { family: "'JetBrains Mono', monospace", size: 12, weight: '700' },
            callbacks: { label: (c) => `${c.raw} / 100` }
          }
        }
      }
    });
  }
}

export function renderProjects(
  state,
  filter,
  query,
  onOpenMedia,
  onOpenAdminItem,
  lang = 'en',
  showAllProjects = false,
  onToggleShowAll = null
) {
  const dict = I18N[lang] || I18N.en;
  const grid = document.getElementById('projects-kpi-grid');
  const moreBar = document.getElementById('proj-show-more-bar');
  const allFilterBtn = document.querySelector('.filter-pill[data-filter="all"]');
  if (allFilterBtn) {
    allFilterBtn.textContent = `All (${(state.projects || []).length})`;
  }
  if (!grid) return;

  const q = (query || '').trim().toLowerCase();
  const filtered = state.projects.filter((p) => {
    const matchCat = filter === 'all' || p.category === filter;
    const textPool = `${p.title} ${p.context} ${p.desc} ${(p.stack || []).join(' ')}`.toLowerCase();
    const matchSearch = !q || textPool.includes(q);
    return matchCat && matchSearch;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="proj-kpi-card"><p style="color:#9cb7d9;">No matching projects found for "${esc(query)}".</p></div>`;
    if (moreBar) moreBar.innerHTML = '';
    return;
  }

  const isCollapsedAll = filter === 'all' && !q && !showAllProjects && filtered.length > 3;
  const visibleList = isCollapsedAll ? filtered.slice(0, 3) : filtered;

  const filterKey = `${filter}|${q}`;
  if (filterKey !== lastProjectFilterKey) {
    lastProjectFilterKey = filterKey;
    openProjectId = undefined;
  }
  if (openProjectId === undefined || (openProjectId !== null && !visibleList.some((p) => p.id === openProjectId))) {
    openProjectId = visibleList[0]?.id ?? null;
  }

  grid.innerHTML = visibleList
    .map(
      (p) => `
    <article class="proj-kpi-card${p.id === openProjectId ? ' expanded' : ''}" data-proj-id="${p.id}" data-category="${esc(p.category)}" style="--proj-i:${visibleList.indexOf(p)};">
      <div class="proj-kpi-top">
        <div class="proj-kpi-head" role="button" tabindex="0" aria-label="Toggle project details">
          <div class="proj-kicker">${esc(p.context)} · ${esc(p.period)}</div>
          <h3 class="proj-title">${esc(p.title)}</h3>
          <div class="proj-stack-row">
            <span class="proj-stack-label">STACK:</span>
            ${(p.stack || [])
              .map((st) => `<span class="stack-badge">${renderStackIcon(st)} ${esc(st)}</span>`)
              .join('')}
          </div>
        </div>
        <div class="proj-right-media">
          <div class="proj-thumb-box" data-open-media="${p.id}">
            ${renderMediaThumb(p, 'ml')}
          </div>
          <button class="proj-expand-btn" type="button" aria-label="Expand Project Details" aria-expanded="${p.id === openProjectId ? 'true' : 'false'}">
            <i class="fa-solid fa-chevron-down"></i>
          </button>
        </div>
      </div>

      <div class="proj-metrics-grid">
        ${(p.metrics || [])
          .filter((m) => m.val || m.label)
          .map(
            (m) => `
          <div class="proj-metric-box">
            <div class="proj-metric-val" data-count-val="${esc(m.val)}">${esc(m.val)}</div>
            <div class="proj-metric-lbl">${esc(m.label)}</div>
            <div class="proj-metric-sub">${esc(m.sub)}</div>
          </div>
        `
          )
          .join('')}
      </div>

      <div class="proj-drawer-wrap"><div class="proj-drawer-clip"><div class="proj-detail-drawer">
        ${(() => {
          const det = resolveProjectDetails(p);
          const steps = det.workflow || [];
          const centeredCls = steps.length < 6 ? 'is-centered' : '';
          const wfHtml = steps
            .map(
              (st, idx) => `
            ${idx > 0 ? '<span class="wf-step-arrow" aria-hidden="true"></span>' : ''}
            <div class="wf-step-item" style="--step-idx:${idx};">
              <span class="wf-step-node">${idx + 1}</span>
              <div>
                <div class="wf-step-title">${esc(st.title)}</div>
                <div class="wf-step-desc">${esc(st.desc)}</div>
              </div>
            </div>
          `
            )
            .join('');
          const skillsHtml = (det.skills || [])
            .map((sk) => `<span class="wf-skill-chip">${esc(sk)}</span>`)
            .join('');
          const tc = det.techCategories || {};
          return `
            <div class="proj-overview-block">
              <span class="proj-drawer-kicker"><i class="fa-solid fa-layer-group"></i> PROJECT OVERVIEW</span>
              <p class="proj-overview-text">${esc(det.overview)}</p>
            </div>
            <div class="proj-workflow-card">
              <span class="proj-drawer-kicker"><i class="fa-solid fa-diagram-next"></i> WORKFLOW</span>
              <div class="proj-workflow-track ${centeredCls}">${wfHtml}</div>
            </div>
            <div class="proj-skills-band">
              <span class="proj-drawer-kicker"><i class="fa-solid fa-sparkles"></i> SKILLS DEMONSTRATED</span>
              <div class="proj-skills-chips">${skillsHtml}</div>
            </div>
            <div class="proj-drawer-kicker"><i class="fa-solid fa-cubes"></i> FULL TECH STACK</div>
            <div class="proj-stack-matrix">
              <div class="proj-stack-col">
                <div class="proj-stack-col-head">Languages</div>
                <div class="proj-stack-col-tags">${(tc.languages || []).map((t) => `<span class="stack-badge">${esc(t)}</span>`).join('')}</div>
              </div>
              <div class="proj-stack-col">
                <div class="proj-stack-col-head">Libraries &amp; Frameworks</div>
                <div class="proj-stack-col-tags">${(tc.libraries || []).map((t) => `<span class="stack-badge">${esc(t)}</span>`).join('')}</div>
              </div>
              <div class="proj-stack-col">
                <div class="proj-stack-col-head">Algorithms &amp; Methods</div>
                <div class="proj-stack-col-tags">${(tc.methods || []).map((t) => `<span class="stack-badge">${esc(t)}</span>`).join('')}</div>
              </div>
            </div>
          `;
        })()}
        <div class="proj-action-row">
          ${
            p.liveUrl
              ? `<a class="btn btn-primary btn-sm" href="${p.liveUrl}" target="_blank" rel="noopener"><i class="fa-solid fa-arrow-up-right-from-square"></i> ${esc(dict.liveDashBtn)}</a>`
              : ''
          }
          ${
            p.githubUrl
              ? `<a class="btn btn-dark btn-sm" href="${p.githubUrl}" target="_blank" rel="noopener"><i class="fa-brands fa-github"></i> ${esc(dict.ghRepoBtn)}</a>`
              : ''
          }
          <button class="btn btn-secondary btn-sm" data-open-media="${p.id}" type="button">
            <i class="fa-solid fa-photo-film"></i> ${esc(dict.docMediaBtn)}
          </button>
          <button class="btn btn-amber btn-sm admin-only-btn" data-admin-edit="projects:${p.id}" type="button" style="display:none;">
            <i class="fa-solid fa-pen"></i> ${esc(dict.editImgBtn)}
          </button>
        </div>
      </div></div></div>
    </article>
  `
    )
    .join('');

  if (moreBar) {
    if (filter === 'all' && !q && filtered.length > 3) {
      const rem = filtered.length - 3;
      const label = isCollapsedAll
        ? `${dict.showMoreProj} (+${rem})`
        : dict.showLessProj;
      const icon = isCollapsedAll ? 'fa-chevron-down' : 'fa-chevron-up';
      moreBar.innerHTML = `<button class="btn btn-dark" id="proj-show-more-btn" type="button">${esc(label)} <i class="fa-solid ${icon}"></i></button>`;
      document.getElementById('proj-show-more-btn')?.addEventListener('click', () => {
        if (typeof onToggleShowAll === 'function') onToggleShowAll(!showAllProjects);
      });
    } else {
      moreBar.innerHTML = '';
    }
  }

  function setProjectExpanded(card, open) {
    card.classList.toggle('expanded', open);
    card.querySelector('.proj-expand-btn')?.setAttribute('aria-expanded', open ? 'true' : 'false');
    const drawer = card.querySelector('.proj-drawer-wrap');
    if (drawer) {
      if (open) drawer.removeAttribute('inert');
      else drawer.setAttribute('inert', '');
    }
  }

  function anchorCardDuringTransition(card) {
    const topBefore = card.getBoundingClientRect().top;
    const startedAt = performance.now();
    function step() {
      const delta = card.getBoundingClientRect().top - topBefore;
      if (Math.abs(delta) > 0.5) {
        window.dispatchEvent(new CustomEvent('portfolio:scroll-by', { detail: { dy: delta } }));
      }
      if (performance.now() - startedAt < 760) requestAnimationFrame(step);
      else if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
    }
    requestAnimationFrame(step);
  }

  function toggleProject(card) {
    const willOpen = !card.classList.contains('expanded');
    if (willOpen) anchorCardDuringTransition(card);
    grid.querySelectorAll('.proj-kpi-card.expanded').forEach((other) => {
      if (other !== card) setProjectExpanded(other, false);
    });
    setProjectExpanded(card, willOpen);
    openProjectId = willOpen ? card.dataset.projId : null;
  }

  grid.querySelectorAll('.proj-kpi-card').forEach((card) => {
    setProjectExpanded(card, card.classList.contains('expanded'));
    card.querySelector('.proj-expand-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleProject(card);
    });
    const head = card.querySelector('.proj-kpi-head');
    head?.addEventListener('click', () => toggleProject(card));
    head?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleProject(card);
      }
    });
  });

  grid.querySelectorAll('[data-open-media]').forEach((el) => {
    el.addEventListener('click', () => {
      const item = state.projects.find((x) => x.id === el.dataset.openMedia);
      if (item && onOpenMedia) onOpenMedia(item);
    });
  });

  grid.querySelectorAll('[data-admin-edit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [tab, id] = btn.dataset.adminEdit.split(':');
      if (onOpenAdminItem) onOpenAdminItem(tab, id);
    });
  });
}

export function renderPhotoClipsDeck(state, onOpenMedia, lang = 'en') {
  const dict = I18N[lang] || I18N.en;
  const stage = document.getElementById('clips-room-stage');
  if (!stage || !state.clips?.length) return;
  mountHighlights({
    clips: state.clips,
    stage,
    thumb: (c) => renderMediaThumb(c, 'award'),
    esc,
    seeLabel: dict.seeDetailsBtn,
    autoLabel: dict.autoTourLabel,
    onOpen: (c) => onOpenMedia?.({ title: c.title, desc: c.subtitle, docImage: c.docImage, animType: c.animType })
  });
}

export function renderExperienceTimeline(state, onOpenMedia, lang = 'en', onInitMilestone = null) {
  const dict = I18N[lang] || I18N.en;
  const container = document.getElementById('experience-timeline');
  if (!container) return;

  const cardsHtml = (state.experiences || [])
    .map(
      (exp, idx) => `
    <div class="timeline-item-row ${idx % 2 === 1 ? 'right' : ''}">
      <span class="timeline-node-dot"></span>
      <div class="timeline-card">
        <span class="timeline-star-dock" aria-hidden="true"></span>
        <div class="timeline-meta-top">
          <span class="timeline-cat-pill"><i class="fa-solid fa-bolt"></i> ${esc(exp.cat)}</span>
          <span class="timeline-date"><i class="fa-regular fa-calendar"></i> ${esc(exp.period)}</span>
        </div>
        <h3>${esc(exp.role)}</h3>
        <div class="timeline-org">${esc(exp.org)} · ${esc(exp.location)}</div>
        <div class="timeline-btn-row">
          <button class="btn btn-secondary btn-sm" type="button" data-exp-proof="${exp.id}">
            <i class="fa-solid fa-arrow-up-right-from-square"></i> ${esc(dict.viewProofBtn)}
          </button>
          <button class="btn btn-dark btn-sm exp-detail-toggle" type="button">
            ${esc(dict.viewDetailsBtn)} <i class="fa-solid fa-chevron-down"></i>
          </button>
        </div>
        <div class="timeline-extra">
          <p>${esc(exp.desc)}</p>
          <div class="proj-stack-row" style="margin-top:10px;">
            ${(exp.tags || []).map((t) => `<span class="stack-badge">${esc(t)}</span>`).join('')}
          </div>
        </div>
      </div>
    </div>
  `
    )
    .join('');

  container.innerHTML = `
    <span class="timeline-progress-beam" id="timeline-progress-beam" aria-hidden="true"></span>
    <canvas class="exp-trail-canvas" id="exp-trail-canvas" aria-hidden="true"></canvas>
    <div class="exp-shooting-star" id="exp-shooting-star" aria-hidden="true">
      <canvas id="exp-milestone-canvas" width="96" height="96"></canvas>
    </div>
    ${cardsHtml}
  `;

  container.querySelectorAll('.exp-detail-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      btn.closest('.timeline-card')?.classList.toggle('open');
    });
  });

  container.querySelectorAll('[data-exp-proof]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = state.experiences.find((x) => x.id === btn.dataset.expProof);
      if (item && onOpenMedia) {
        onOpenMedia({
          title: `${item.role} · ${item.org}`,
          desc: item.desc,
          docImage: item.docImage,
          animType: item.animType
        });
      }
    });
  });

  if (typeof onInitMilestone === 'function') {
    onInitMilestone();
  }
}

export function renderCertificatesAndPub(state, onOpenMedia, lang = 'en') {
  const dict = I18N[lang] || I18N.en;
  const spotEl = document.getElementById('cert-spotlight-row');
  const spotPrevBtn = document.getElementById('cert-spot-prev');
  const spotNextBtn = document.getElementById('cert-spot-next');
  const wallWrap = document.getElementById('cert-wall-wrap');
  const topRowEl = document.getElementById('cert-stream-top');
  const bottomRowEl = document.getElementById('cert-stream-bottom');
  const inspectorEl = document.getElementById('cert-inspector-panel');
  const btsGridEl = document.getElementById('bts-photo-grid');
  const pubEl = document.getElementById('publication-card');

  const combined = [
    ...state.achievements.map((a) => ({
      id: a.id,
      title: a.title,
      issuer: `${a.issuer} · ${a.year}`,
      year: a.year,
      category: 'National Honor',
      desc: a.desc,
      docImage: a.docImage,
      animType: a.animType
    })),
    ...state.certifications.map((c) => ({
      id: c.id,
      title: c.title,
      issuer: c.issuer,
      year: 'Verified',
      category: 'Industry Certification',
      desc: `Verified technical credential issued by ${c.issuer}.`,
      docImage: c.docImage,
      animType: c.animType
    }))
  ];

  function renderSpotlightTriple() {
    if (!spotEl || combined.length < 3) return;
    const len = combined.length;
    spotIndex = ((spotIndex % len) + len) % len;
    const leftIdx = (spotIndex - 1 + len) % len;
    const rightIdx = (spotIndex + 1) % len;
    const mainAch = combined[spotIndex];
    const leftAch = combined[leftIdx];
    const rightAch = combined[rightIdx];

    spotEl.innerHTML = `
      <div class="spotlight-side-card" data-spot-action="prev">
        ${renderMediaThumb(leftAch, 'vision')}
      </div>
      <div class="spotlight-center-card" data-spot-action="open">
        <div class="spotlight-center-frame">
          ${renderMediaThumb(mainAch, 'award')}
        </div>
        <div class="spotlight-caption"><i class="fa-solid fa-trophy" style="color:var(--accent-amber);"></i> ${esc(mainAch.title)}</div>
      </div>
      <div class="spotlight-side-card right" data-spot-action="next">
        ${renderMediaThumb(rightAch, 'ml')}
      </div>
    `;

    spotEl.querySelectorAll('[data-spot-action]').forEach((el) => {
      el.addEventListener('click', () => {
        const act = el.dataset.spotAction;
        if (act === 'prev') {
          spotIndex = leftIdx;
          renderSpotlightTriple();
        } else if (act === 'next') {
          spotIndex = rightIdx;
          renderSpotlightTriple();
        } else if (act === 'open' && onOpenMedia) {
          onOpenMedia(mainAch);
        }
      });
    });
  }

  if (spotEl && combined.length >= 3) {
    renderSpotlightTriple();
    if (spotPrevBtn) {
      spotPrevBtn.onclick = () => {
        spotIndex = (spotIndex - 1 + combined.length) % combined.length;
        renderSpotlightTriple();
      };
    }
    if (spotNextBtn) {
      spotNextBtn.onclick = () => {
        spotIndex = (spotIndex + 1) % combined.length;
        renderSpotlightTriple();
      };
    }
    let swipeStartX = null;
    spotEl.onpointerdown = (e) => {
      swipeStartX = e.clientX;
    };
    spotEl.onpointerup = (e) => {
      if (swipeStartX === null) return;
      const dx = e.clientX - swipeStartX;
      swipeStartX = null;
      if (Math.abs(dx) > 36) {
        spotIndex = dx > 0 ? (spotIndex - 1 + combined.length) % combined.length : (spotIndex + 1) % combined.length;
        renderSpotlightTriple();
      }
    };
  }

  function buildCertStreamHTML(items) {
    const doubled = [...items, ...items];
    return doubled
      .map(
        (c) => `
      <div class="cert-wall-card" data-cert-id="${esc(c.id)}">
        <div class="cert-wall-media">
          ${renderMediaThumb(c, 'award')}
        </div>
        <div class="cert-wall-title">${esc(c.title)}</div>
        <div class="cert-wall-issuer">${esc(c.issuer)}</div>
      </div>
    `
      )
      .join('');
  }

  if (topRowEl && bottomRowEl && combined.length > 0) {
    const mid = Math.ceil(combined.length / 2);
    const rowA = combined.slice(0, mid);
    const rowB = combined.slice(mid).length ? combined.slice(mid) : combined;
    topRowEl.innerHTML = buildCertStreamHTML(rowA);
    bottomRowEl.innerHTML = buildCertStreamHTML(rowB);

    const openInspector = (item) => {
      if (!wallWrap || !inspectorEl) return;
      wallWrap.classList.add('is-paused');
      wallWrap.querySelectorAll('.cert-wall-card').forEach((el) => {
        el.classList.toggle('is-selected', el.dataset.certId === item.id);
      });
      inspectorEl.classList.add('open');
      inspectorEl.innerHTML = `
        <div class="cert-insp-thumb">${renderMediaThumb(item, 'award')}</div>
        <div>
          <span class="mono" style="font-size:11px;color:var(--accent-primary);letter-spacing:0.08em;">${esc(item.category)} · ${esc(item.year)}</span>
          <h4 style="font-size:19px;font-weight:700;margin:4px 0 6px;">${esc(item.title)}</h4>
          <div class="mono" style="font-size:12px;color:var(--text-secondary);margin-bottom:10px;">${esc(item.issuer)}</div>
          <p style="font-size:14px;line-height:1.6;color:var(--text-primary);margin-bottom:14px;">${esc(item.desc)}</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button class="btn btn-primary btn-sm" id="cert-insp-zoom" type="button"><i class="fa-solid fa-expand"></i> Full Preview</button>
            <button class="btn btn-secondary btn-sm" id="cert-insp-resume" type="button"><i class="fa-solid fa-play"></i> Resume Motion</button>
          </div>
        </div>
      `;
      document.getElementById('cert-insp-zoom')?.addEventListener('click', () => {
        if (onOpenMedia) onOpenMedia(item);
      });
      document.getElementById('cert-insp-resume')?.addEventListener('click', () => {
        wallWrap.classList.remove('is-paused');
        wallWrap.querySelectorAll('.cert-wall-card').forEach((el) => el.classList.remove('is-selected'));
        inspectorEl.classList.remove('open');
        inspectorEl.innerHTML = '';
      });
    };

    wallWrap?.querySelectorAll('.cert-wall-card').forEach((card) => {
      card.addEventListener('click', () => {
        const item = combined.find((x) => x.id === card.dataset.certId);
        if (!item) return;
        if (card.classList.contains('is-selected') && wallWrap.classList.contains('is-paused')) {
          wallWrap.classList.remove('is-paused');
          wallWrap.querySelectorAll('.cert-wall-card').forEach((el) => el.classList.remove('is-selected'));
          inspectorEl?.classList.remove('open');
          if (inspectorEl) inspectorEl.innerHTML = '';
        } else {
          openInspector(item);
        }
      });
    });
  }

  if (btsGridEl) {
    mountPolaroidLine({
      items: Array.isArray(state.bts) ? state.bts : (state.clips || []).slice(0, 4),
      wall: btsGridEl,
      thumb: (c) => renderMediaThumb(c, 'award'),
      onOpen: (item) => onOpenMedia?.({
        title: `Behind the Scenes · ${item.title}`,
        desc: item.subtitle,
        docImage: item.docImage,
        animType: item.animType
      })
    });
  }

  if (pubEl) {
    const pub = state.publication;
    pubEl.innerHTML = `
      <div class="pub-3d-showcase">
        <div class="pub-book-stage">
          <div class="pub-book-3d">
            <div class="pub-book-back"></div>
            <div class="pub-book-spine">RAPIDS JOURNAL · 2026</div>
            <div class="pub-book-pages"></div>
            <div class="pub-book-cover">
              <span class="pub-book-badge">PEER REVIEWED PAPER</span>
              <div>
                <div class="mono" style="font-size:10px;color:#93c5fd;margin-bottom:8px;">VOL. 1(1) · PP. 133 TO 156</div>
                <h3 class="pub-book-title">${esc(pub.title)}</h3>
              </div>
              <div class="pub-book-foot">
                <span>D. A. PANGREKSA ET AL.</span>
              </div>
            </div>
          </div>
        </div>

        <div class="pub-details-col">
          <span class="section-kicker" style="margin-bottom:0;width:fit-content;"><i class="fa-solid fa-book-open"></i> ${esc(pub.journal)}</span>
          <h3 style="font-size:22px;font-weight:700;line-height:1.25;">${esc(pub.title)}</h3>
          <p class="mono" style="font-size:12px;color:var(--text-secondary);">${esc(pub.citation)}</p>
          <div class="pub-metrics-strip">
            <div class="pub-mini-stat"><strong data-count-val="4,424">4,424</strong><span>${esc(dict.pubStatRecords)}</span></div>
            <div class="pub-mini-stat"><strong data-count-val="69.81%">69.81%</strong><span>${esc(dict.pubStatLogistic)}</span></div>
            <div class="pub-mini-stat"><strong data-count-val="55.67%">55.67%</strong><span>${esc(dict.pubStatDiscrim)}</span></div>
          </div>
          <ul style="padding-left:18px;font-size:14px;color:var(--text-secondary);display:grid;gap:6px;">
            ${pub.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}
          </ul>
          <div class="pub-action-bar">
            <a class="btn btn-primary" href="${pub.url}" target="_blank" rel="noopener">${esc(dict.readFullPaper)} <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
            <button class="btn btn-secondary" id="copy-citation-btn" type="button"><i class="fa-regular fa-copy"></i> ${esc(dict.copyCitation)}</button>
          </div>
        </div>
      </div>
    `;
    document.getElementById('copy-citation-btn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(`${pub.citation} ${pub.title}. ${pub.journal}.`);
      const btn = document.getElementById('copy-citation-btn');
      if (btn) btn.innerHTML = `<i class="fa-solid fa-check"></i> ${esc(dict.copiedCitation)}`;
    });
  }
}

export function renderTestimonials(state, setState, saveStateFn, showToast) {
  const boardGrid = document.getElementById('sticky-notes-grid');
  const pagerBar = document.getElementById('sticky-pagination-bar');
  const form = document.getElementById('testi-submit-form');
  const noteColors = ['note-yellow', 'note-sky', 'note-mint', 'note-peach'];
  const pinColors = ['', 'pin-blue', 'pin-green', 'pin-amber'];
  const tilts = [-1.8, 1.5, 1.2, -1.4];
  const PAGE_SIZE = 4;

  function buildPageButtons(totalPages) {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i);
    }
    const set = new Set([0, 1, totalPages - 2, totalPages - 1, testiPage - 1, testiPage, testiPage + 1]);
    return Array.from(set)
      .filter((p) => p >= 0 && p < totalPages)
      .sort((a, b) => a - b);
  }

  function drawStickyBoard() {
    const list = state.testimonials || [];
    if (!boardGrid || list.length === 0) return;

    const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    testiPage = Math.max(0, Math.min(testiPage, totalPages - 1));
    const startIdx = testiPage * PAGE_SIZE;
    const pageItems = list.slice(startIdx, startIdx + PAGE_SIZE);

    boardGrid.innerHTML = pageItems
      .map((item, localIdx) => {
        const idx = startIdx + localIdx;
        const noteCls = noteColors[idx % noteColors.length];
        const pinCls = pinColors[idx % pinColors.length];
        const angle = tilts[localIdx % tilts.length];
        return `
          <article class="sticky-note-card ${noteCls}" style="transform: rotate(${angle}deg);">
            <span class="sticky-pin ${pinCls}"></span>
            <p class="sticky-note-quote">"${esc(item.text)}"</p>
            <div class="sticky-note-footer">
              <div class="sticky-avatar">${esc(item.initials || 'DA')}</div>
              <div>
                <strong style="display:block;font-size:13.5px;color:#0f172a;">${esc(item.name)}</strong>
                <span class="mono" style="font-size:10.5px;color:#475569;">${esc(item.role)}</span>
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    if (pagerBar) {
      if (totalPages <= 1) {
        pagerBar.classList.remove('visible');
        pagerBar.innerHTML = '';
      } else {
        pagerBar.classList.add('visible');
        const pages = buildPageButtons(totalPages);
        let pageHtml = '';
        let prev = -1;
        pages.forEach((p) => {
          if (prev !== -1 && p - prev > 1) {
            pageHtml += `<span class="sticky-page-meta">...</span>`;
          }
          pageHtml += `<button class="sticky-page-btn ${p === testiPage ? 'active' : ''}" data-testi-page="${p}" type="button">${p + 1}</button>`;
          prev = p;
        });

        const endIdx = Math.min(startIdx + PAGE_SIZE, list.length);
        const countLabel = `Showing ${startIdx + 1} to ${endIdx} of ${list.length} notes`;

        pagerBar.innerHTML = `
          <span class="sticky-page-meta">${countLabel}</span>
          <div class="sticky-page-controls">
            <button class="sticky-page-btn" id="testi-page-prev" type="button" ${testiPage === 0 ? 'disabled' : ''} aria-label="Previous Page">
              <i class="fa-solid fa-chevron-left"></i>
            </button>
            ${pageHtml}
            <button class="sticky-page-btn" id="testi-page-next" type="button" ${testiPage >= totalPages - 1 ? 'disabled' : ''} aria-label="Next Page">
              <i class="fa-solid fa-chevron-right"></i>
            </button>
          </div>
        `;

        const prevBtn = document.getElementById('testi-page-prev');
        const nextBtn = document.getElementById('testi-page-next');
        if (prevBtn) {
          prevBtn.onclick = () => {
            if (testiPage > 0) {
              testiPage -= 1;
              drawStickyBoard();
            }
          };
        }
        if (nextBtn) {
          nextBtn.onclick = () => {
            if (testiPage < totalPages - 1) {
              testiPage += 1;
              drawStickyBoard();
            }
          };
        }
        pagerBar.querySelectorAll('[data-testi-page]').forEach((btn) => {
          btn.onclick = () => {
            testiPage = Number(btn.dataset.testiPage);
            drawStickyBoard();
          };
        });
      }
    }
  }

  async function syncFirebaseApproved() {
    try {
      const res = await fetch(`${state.profile.firebaseBase}/testimonials/approved.json`);
      if (!res.ok) return;
      const data = await res.json();
      if (data && typeof data === 'object') {
        const remote = Object.values(data).filter((x) => x && x.text && x.name);
        if (remote.length > 0) {
          const existingNames = new Set(state.testimonials.map((t) => t.name.toLowerCase()));
          const merged = [
            ...state.testimonials,
            ...remote
              .filter((r) => !existingNames.has(r.name.toLowerCase()))
              .map((r) => ({
                name: r.name,
                role: r.role || 'Collaborator',
                text: r.text,
                initials: r.name.slice(0, 2).toUpperCase()
              }))
          ];
          state.testimonials = merged;
          saveStateFn(state);
          drawStickyBoard();
        }
      }
    } catch {
      drawStickyBoard();
    }
  }

  drawStickyBoard();
  if (!testiSynced) {
    testiSynced = true;
    syncFirebaseApproved();
  }

  if (form) {
    form.onsubmit = async (e) => {
      e.preventDefault();
      const name = document.getElementById('ts-name').value.trim();
      const role = document.getElementById('ts-role').value.trim();
      const text = document.getElementById('ts-text').value.trim();
      if (!name || !text) return;

      const payload = {
        name,
        role: role || 'Collaborator',
        text,
        createdAt: new Date().toISOString()
      };

      try {
        const res = await fetch(`${state.profile.firebaseBase}/testimonials/pending.json`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error('firebase_write_failed');
      } catch {
        const next = { ...state };
        next.testimonials = [...next.testimonials, { ...payload, initials: name.slice(0, 2).toUpperCase() }];
        setState(next);
        saveStateFn(next);
        testiPage = Math.max(0, Math.ceil(next.testimonials.length / PAGE_SIZE) - 1);
        drawStickyBoard();
      }
      form.reset();
      if (showToast) {
        showToast('Sticky note submitted for moderation.');
      }
    };
  }
}

export function renderContactSection(state, showToast) {
  const qrBox = document.getElementById('contact-qr-box');
  if (qrBox && typeof QRCode !== 'undefined') {
    qrBox.innerHTML = '';
    new QRCode(qrBox, {
      text: state.profile.portfolioUrl,
      width: 78,
      height: 78,
      colorDark: '#0b2239',
      colorLight: '#ffffff'
    });
  }

  const form = document.getElementById('contact-form');
  if (form) {
    form.onsubmit = async (e) => {
      e.preventDefault();
      const statusEl = document.getElementById('contact-form-status');
      const name = document.getElementById('cf-name').value.trim();
      const email = document.getElementById('cf-email').value.trim();
      const msg = document.getElementById('cf-msg').value.trim();
      try {
        const res = await fetch(`https://formspree.io/f/${state.profile.formspreeId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ name, email, message: msg, _replyto: email })
        });
        if (res.ok) {
          if (statusEl) statusEl.textContent = 'Message sent successfully. Thank you!';
          form.reset();
          if (showToast) showToast('Message sent to Daffa.');
        } else {
          throw new Error('send error');
        }
      } catch {
        if (statusEl) statusEl.textContent = 'Opening email fallback...';
        window.location.href = `mailto:${state.profile.email}?subject=Collaboration from ${encodeURIComponent(name)}&body=${encodeURIComponent(msg)}`;
      }
    };
  }
}

export function createMediaModalController() {
  const modal = document.getElementById('media-viewer-modal');
  const titleEl = document.getElementById('media-viewer-title');
  const bodyEl = document.getElementById('media-viewer-body');
  const closeBtn = document.getElementById('media-viewer-close');

  function close() {
    modal?.classList.remove('open');
  }
  closeBtn?.addEventListener('click', close);
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });

  function open(item) {
    if (!modal || !titleEl || !bodyEl) return;
    titleEl.textContent = item.title || 'Documentation Preview';

    const mediaBlock = item.docImage
      ? `<img src="${item.docImage}" alt="${esc(item.title)}" style="width:100%;max-height:420px;object-fit:contain;border-radius:14px;background:#081830;">`
      : `<div style="height:260px;border-radius:14px;overflow:hidden;">${createFlatAnimationSVG(item.animType || 'ml')}</div>`;

    const linksHtml = [
      item.liveUrl ? `<a class="btn btn-primary btn-sm" href="${item.liveUrl}" target="_blank" rel="noopener">Open Live Dashboard</a>` : '',
      item.githubUrl ? `<a class="btn btn-dark btn-sm" href="${item.githubUrl}" target="_blank" rel="noopener">Open GitHub Repository</a>` : '',
      item.infographicUrl ? `<a class="btn btn-secondary btn-sm" href="${item.infographicUrl}" target="_blank" rel="noopener">Open Infographic</a>` : '',
      item.pptUrl ? `<a class="btn btn-secondary btn-sm" href="${item.pptUrl}" target="_blank" rel="noopener">Open Presentation</a>` : '',
      item.reportUrl ? `<a class="btn btn-secondary btn-sm" href="${item.reportUrl}" target="_blank" rel="noopener">Open Report</a>` : ''
    ]
      .filter(Boolean)
      .join('');

    bodyEl.innerHTML = `
      ${mediaBlock}
      <p style="margin-top:16px;font-size:14.5px;color:var(--text-secondary);line-height:1.6;">${esc(item.desc || '')}</p>
      ${linksHtml ? `<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px;">${linksHtml}</div>` : ''}
    `;
    modal.classList.add('open');
  }

  return { open, close };
}
