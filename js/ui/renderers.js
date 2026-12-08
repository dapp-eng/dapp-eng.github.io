import { createFlatAnimationSVG } from '../systems/flatIllustrations.js';
import { I18N } from './i18n.js?v=13';

let radarInstance = null;
let clipIndex = 0;
let autoTourTimer = null;
let autoTourActive = true;
let testiPage = 0;
let testiSynced = false;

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
      <p>${esc(mainSum)}</p>
      <p>${esc(extSum)}</p>
      <div class="course-pills">
        ${p.courses.map((c) => `<span class="course-pill">${esc(c)}</span>`).join('')}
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
          <div class="stat-big-num">${esc(s.value)}<span class="stat-accent">${esc(s.suffix)}</span></div>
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
  if (radarCanvas && typeof Chart !== 'undefined') {
    if (radarInstance) radarInstance.destroy();
    radarInstance = new Chart(radarCanvas, {
      type: 'radar',
      data: {
        labels: state.radarAxes.map((a) => a.label),
        datasets: [
          {
            label: 'Proficiency',
            data: state.radarAxes.map((a) => a.value),
            backgroundColor: 'rgba(29, 111, 232, 0.18)',
            borderColor: '#1d6fe8',
            pointBackgroundColor: '#0ea5e9',
            borderWidth: 2.5
          }
        ]
      },
      options: {
        scales: {
          r: {
            min: 50,
            max: 100,
            ticks: { display: false },
            grid: { color: 'rgba(148, 163, 184, 0.25)' }
          }
        },
        plugins: { legend: { display: false } }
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

  grid.innerHTML = visibleList
    .map(
      (p) => `
    <article class="proj-kpi-card" data-proj-id="${p.id}" data-category="${esc(p.category)}">
      <div class="proj-kpi-top">
        <div>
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
          <button class="proj-expand-btn" type="button" aria-label="Expand Project Details">
            <i class="fa-solid fa-chevron-down"></i>
          </button>
        </div>
      </div>

      <div class="proj-metrics-grid">
        ${(p.metrics || [])
          .map(
            (m) => `
          <div class="proj-metric-box">
            <div class="proj-metric-val">${esc(m.val)}</div>
            <div class="proj-metric-lbl">${esc(m.label)}</div>
            <div class="proj-metric-sub">${esc(m.sub)}</div>
          </div>
        `
          )
          .join('')}
      </div>

      <div class="proj-detail-drawer">
        <p style="color:#cbdcf2;font-size:14.5px;line-height:1.6;">${esc(p.desc)}</p>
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
      </div>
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

  grid.querySelectorAll('.proj-expand-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      btn.closest('.proj-kpi-card')?.classList.toggle('expanded');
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
  const titleEl = document.getElementById('clips-tour-title');
  const toggleBtn = document.getElementById('clips-autotour-btn');
  if (!stage || !state.clips || state.clips.length === 0) return;

  const clips = state.clips;

  function layoutCards() {
    const cards = stage.querySelectorAll('.clip-3d-card');
    cards.forEach((card, idx) => {
      const offset = (idx - clipIndex + clips.length) % clips.length;
      if (offset === 0) {
        card.style.transform = 'translate3d(0px, 0px, 0px) rotate(0deg) scale(1)';
        card.style.opacity = '1';
        card.style.zIndex = '10';
        card.style.filter = 'none';
      } else if (offset === 1) {
        card.style.transform = 'translate3d(240px, -18px, -140px) rotate(4deg) scale(0.84)';
        card.style.opacity = '0.88';
        card.style.zIndex = '7';
        card.style.filter = 'brightness(0.95)';
      } else if (offset === clips.length - 1) {
        card.style.transform = 'translate3d(-240px, -18px, -140px) rotate(-4deg) scale(0.84)';
        card.style.opacity = '0.88';
        card.style.zIndex = '7';
        card.style.filter = 'brightness(0.95)';
      } else {
        card.style.transform = 'translate3d(0px, -42px, -320px) scale(0.68)';
        card.style.opacity = '0.35';
        card.style.zIndex = '2';
        card.style.filter = 'blur(1px)';
      }
    });
    if (titleEl && clips[clipIndex]) {
      titleEl.textContent = clips[clipIndex].title;
    }
  }

  stage.innerHTML =
    `<div class="clips-wireframe-box"></div>` +
    clips
      .map(
        (c, idx) => `
      <div class="clip-3d-card" data-clip-idx="${idx}">
        <div class="clip-pin-dot"></div>
        <div class="clip-photo-frame">
          ${renderMediaThumb(c, 'award')}
          <span class="clip-year-pill">${esc(c.year)}</span>
        </div>
        <div class="clip-card-body">
          <h3>${esc(c.title)}</h3>
          <p>${esc(c.subtitle)}</p>
          <button class="btn btn-dark btn-sm" type="button" data-clip-detail="${c.id}">${esc(dict.seeDetailsBtn)} <i class="fa-solid fa-arrow-right"></i></button>
        </div>
      </div>
    `
      )
      .join('');

  layoutCards();

  stage.querySelectorAll('[data-clip-detail]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const item = clips.find((x) => x.id === btn.dataset.clipDetail);
      if (item && onOpenMedia) {
        onOpenMedia({
          title: item.title,
          desc: item.subtitle,
          docImage: item.docImage,
          animType: item.animType
        });
      }
    });
  });

  stage.querySelectorAll('.clip-3d-card').forEach((card) => {
    card.addEventListener('click', () => {
      clipIndex = Number(card.dataset.clipIdx);
      layoutCards();
    });
  });

  const prevBtn = document.getElementById('clips-prev-btn');
  const nextBtn = document.getElementById('clips-next-btn');
  if (prevBtn) {
    prevBtn.onclick = () => {
      clipIndex = (clipIndex - 1 + clips.length) % clips.length;
      layoutCards();
    };
  }
  if (nextBtn) {
    nextBtn.onclick = () => {
      clipIndex = (clipIndex + 1) % clips.length;
      layoutCards();
    };
  }

  function startTour() {
    clearInterval(autoTourTimer);
    if (autoTourActive) {
      autoTourTimer = setInterval(() => {
        clipIndex = (clipIndex + 1) % clips.length;
        layoutCards();
      }, 3600);
    }
    if (toggleBtn) {
      toggleBtn.innerHTML = autoTourActive
        ? `<i class="fa-solid fa-pause"></i> ${esc(dict.autoTourLabel)}`
        : `<i class="fa-solid fa-play"></i> ${esc(dict.autoTourLabel)}`;
    }
  }

  if (toggleBtn) {
    toggleBtn.onclick = () => {
      autoTourActive = !autoTourActive;
      startTour();
    };
  }
  startTour();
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
  const gridEl = document.getElementById('certs-4col-grid');
  const pubEl = document.getElementById('publication-card');

  const combined = [
    ...state.achievements.map((a) => ({
      id: a.id,
      title: a.title,
      issuer: `${a.issuer} · ${a.year}`,
      desc: a.desc,
      docImage: a.docImage,
      animType: a.animType
    })),
    ...state.certifications.map((c) => ({
      id: c.id,
      title: c.title,
      issuer: c.issuer,
      desc: `Verified credential issued by ${c.issuer}.`,
      docImage: c.docImage,
      animType: c.animType
    }))
  ];

  if (spotEl && combined.length >= 3) {
    const [mainAch, leftAch, rightAch] = [combined[0], combined[1], combined[2]];
    spotEl.innerHTML = `
      <div class="spotlight-side-card" data-cert-idx="1">
        ${renderMediaThumb(leftAch, 'vision')}
      </div>
      <div class="spotlight-center-card" data-cert-idx="0">
        <div class="spotlight-center-frame">
          ${renderMediaThumb(mainAch, 'award')}
        </div>
        <div class="spotlight-caption"><i class="fa-solid fa-trophy" style="color:var(--accent-amber);"></i> ${esc(mainAch.title)}</div>
      </div>
      <div class="spotlight-side-card right" data-cert-idx="2">
        ${renderMediaThumb(rightAch, 'ml')}
      </div>
    `;
    spotEl.querySelectorAll('[data-cert-idx]').forEach((el) => {
      el.addEventListener('click', () => {
        const item = combined[Number(el.dataset.certIdx)];
        if (item && onOpenMedia) onOpenMedia(item);
      });
    });
  }

  if (gridEl) {
    gridEl.innerHTML = combined
      .slice(1)
      .map(
        (c, idx) => `
      <div class="cert-thumb-card" data-grid-cert="${idx + 1}">
        <div class="cert-thumb-media">
          ${renderMediaThumb(c, 'award')}
        </div>
        <div class="cert-thumb-title">${esc(c.title)}</div>
        <div class="cert-thumb-issuer">${esc(c.issuer)}</div>
      </div>
    `
      )
      .join('');
    gridEl.querySelectorAll('[data-grid-cert]').forEach((el) => {
      el.addEventListener('click', () => {
        const item = combined[Number(el.dataset.gridCert)];
        if (item && onOpenMedia) onOpenMedia(item);
      });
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
            <div class="pub-mini-stat"><strong>4,424</strong><span>${esc(dict.pubStatRecords)}</span></div>
            <div class="pub-mini-stat"><strong>69.81%</strong><span>${esc(dict.pubStatLogistic)}</span></div>
            <div class="pub-mini-stat"><strong>55.67%</strong><span>${esc(dict.pubStatDiscrim)}</span></div>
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
