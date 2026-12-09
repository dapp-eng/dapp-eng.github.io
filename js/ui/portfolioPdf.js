const CATEGORY_LABELS = {
  ml: 'Machine Learning',
  forecasting: 'Forecasting',
  geo: 'Geospatial',
  nlp: 'NLP',
  vision: 'Computer Vision',
  bi: 'BI & Strategy',
  engineering: 'Data Engineering',
  uiux: 'UI/UX'
};

const TONES = [
  ['#fff6b8', '#fde98a', '#3b2f0b'],
  ['#ffdce8', '#fbb8cf', '#4a1d2f'],
  ['#d9f8e6', '#a9ecc6', '#14402b'],
  ['#dbeeff', '#acd5fb', '#12385c'],
  ['#e9e0ff', '#cfbffb', '#2f2358'],
  ['#ffe3cd', '#fdc59b', '#4a2a10']
];

// Same nodes/links as the interactive knowledge graph section.
const KG_COLORS = { skill: '#1d6fe8', project: '#38bdf8', experience: '#10b981', tool: '#f59e0b' };
const KG_NODES = [
  { id: 's_ml', label: 'Machine Learning', group: 'skill', desc: 'LightGBM, XGBoost, Ensembles & Calibration' },
  { id: 's_gnn', label: 'Graph & GNN', group: 'skill', desc: 'Coauthorship Prediction across 5 Universities' },
  { id: 's_geo', label: 'Geospatial AI', group: 'skill', desc: '514 District Risk & Maritime Radar Routing' },
  { id: 's_nlp', label: 'NLP & Sentiment', group: 'skill', desc: 'IndoBERT, LDA & Financial Tweet LSTM' },
  { id: 's_bi', label: 'BI & Operations', group: 'skill', desc: 'Looker Studio CRM & Acquisition Funnels' },
  { id: 'p_muara', label: 'MUARA Routing', group: 'project', desc: '88.6% stockout cut · IKMS Silver Medal' },
  { id: 'p_geo', label: 'GeoStunting', group: 'project', desc: '514 districts · 1st Place KSE Juara' },
  { id: 'p_radensa', label: 'RADENSA', group: 'project', desc: '44 Jakarta districts · 2nd Place CSSMORA ITS' },
  { id: 'p_trace', label: 'TRACE Privacy', group: 'project', desc: '0.095% reidentification · GEMASTIK XIX Finalist' },
  { id: 'p_tweet', label: 'TweetTrade', group: 'project', desc: 'BBCA LSTM R2 0.9189 · +2.19% Alpha' },
  { id: 'p_talent', label: 'TalentTrack', group: 'project', desc: '124K+ jobs · Airflow + PostgreSQL' },
  { id: 'e_lab', label: 'Lab Big Data UNESA', group: 'experience', desc: 'AI Researcher · Apr 2026 to Present' },
  { id: 'e_jl', label: 'Jalan Langit CRM', group: 'experience', desc: '#1 Best Intern · Score 98.34/100' },
  { id: 'e_ta', label: 'UNESA Teaching Asst', group: 'experience', desc: 'Mentored 230+ students across 4 courses' },
  { id: 't_py', label: 'Python & PyTorch', group: 'tool', desc: 'Core modeling, deep learning & audio DSP' },
  { id: 't_neo', label: 'Neo4j & NetworkX', group: 'tool', desc: 'Graph schema & link prediction folds' },
  { id: 't_sql', label: 'Airflow & SQL', group: 'tool', desc: 'PostgreSQL, MySQL & ETL orchestration' },
  { id: 't_looker', label: 'Looker & Streamlit', group: 'tool', desc: 'Interactive telemetry & executive BI' }
];
const KG_LINKS = [
  ['s_gnn', 'e_lab'], ['s_gnn', 't_neo'], ['s_gnn', 'p_talent'],
  ['s_ml', 'p_radensa'], ['s_ml', 'p_trace'], ['s_ml', 't_py'],
  ['s_geo', 'p_muara'], ['s_geo', 'p_geo'], ['s_geo', 'p_radensa'],
  ['s_nlp', 'p_tweet'], ['s_nlp', 'p_talent'], ['s_nlp', 't_py'],
  ['s_bi', 'e_jl'], ['s_bi', 't_looker'], ['s_bi', 'p_muara'],
  ['e_ta', 't_py'], ['e_ta', 't_sql'], ['p_talent', 't_sql'],
  ['p_tweet', 't_py'], ['p_radensa', 't_looker'], ['e_jl', 't_looker']
];

const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const absUrl = (u) => {
  if (!u) return '';
  try {
    const url = new URL(u, document.baseURI);
    return /^(https?:|mailto:|tel:)$/.test(url.protocol) ? url.href : '';
  } catch (err) {
    return '';
  }
};

const link = (href, label) => {
  const h = absUrl(href);
  return h ? `<a href="${esc(h)}">${esc(label || h)}</a>` : esc(label || '');
};

const list = (v) => (Array.isArray(v) ? v : []);
const chips = (arr) => list(arr).map((t) => `<span class="chip">${esc(t)}</span>`).join('');
const chunk = (arr, n) => {
  const out = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
};
const shortUrl = (u) => String(u || '').replace(/^https?:\/\//, '').replace(/\/$/, '');

function makeQr(url) {
  try {
    if (typeof QRCode === 'undefined' || !url) return '';
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:-9999px;top:0;';
    document.body.appendChild(box);
    new QRCode(box, { text: url, width: 260, height: 260, colorDark: '#0b2239', colorLight: '#ffffff' });
    const canvas = box.querySelector('canvas');
    const out = canvas ? canvas.toDataURL('image/png') : box.querySelector('img')?.src || '';
    box.remove();
    return out;
  } catch (err) {
    return '';
  }
}

function flattenHero(dataUrl) {
  return new Promise((resolve) => {
    if (!dataUrl || dataUrl.length < 2000) return resolve('');
    const img = new Image();
    img.onload = () => {
      try {
        const maxW = 1700;
        const k = Math.min(1, maxW / img.width);
        const w = Math.max(2, Math.round(img.width * k));
        const h = Math.max(2, Math.round(img.height * k));
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        const cs = getComputedStyle(document.documentElement);
        const deep = cs.getPropertyValue('--bg-mat-deep').trim() || '#0b2b54';
        const mat = cs.getPropertyValue('--bg-mat').trim() || '#113e75';
        const g = ctx.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, mat);
        g.addColorStop(1, deep);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(c.toDataURL('image/jpeg', 0.9));
      } catch (err) {
        resolve('');
      }
    };
    img.onerror = () => resolve('');
    img.src = dataUrl;
  });
}

/* ------------------------------------------------------------------ slide shell */

function slide({ kicker = '', title = '', cls = '', body = '', right = '' }) {
  const head = title
    ? `<header class="s-head"><div><div class="kicker">${esc(kicker)}</div><h2>${esc(title)}</h2></div>${right ? `<div class="s-right">${right}</div>` : ''}</header>`
    : `<header class="s-head slim"><div class="kicker">${esc(kicker)}</div></header>`;
  return `<section class="slide ${cls}" style="font-size:4mm">${head}<div class="s-body">${body}</div><footer class="s-foot"><span class="foot-l"></span><span class="foot-r"></span></footer></section>`;
}

/* ------------------------------------------------------------------- slides */

function coverSlide(s, qr, hero) {
  const p = s.profile || {};
  const stats = list(s.highlightStats)
    .slice(0, 4)
    .map((h) => `<div class="hchip"><b>${esc(h.value)}${esc(h.suffix || '')}</b><span>${esc(h.labelEn)}</span></div>`)
    .join('');
  const visual = hero
    ? `<div class="hero-shot"><img src="${hero}" alt="3D workbench"><div class="shot-tag">INTERACTIVE 3D WORKBENCH · LIVE ON THE WEBSITE</div></div>`
    : `<div class="hero-shot photo">${p.photo ? `<img class="solo" src="${esc(p.photo)}" alt="" onerror="this.remove()">` : ''}</div>`;
  return `<section class="slide dark cover" style="font-size:4mm">
    <div class="cv-left">
      <div class="cv-top"><span class="mono-l">DATA SCIENCE PORTFOLIO</span></div>
      <div>
        <h1>${esc(p.name)}</h1>
        <div class="cv-role">${esc(p.roleEn)}</div>
        <div class="cv-uni">${esc(p.degree)} · ${esc(p.university)}</div>
        <div class="hchips">${stats}</div>
      </div>
      <div class="cv-link">
        <div class="grow">
          <div class="mono-l">VIEW THE INTERACTIVE PORTFOLIO</div>
          <a class="cv-url" href="${esc(absUrl(p.portfolioUrl))}">${esc(p.portfolioUrl)}</a>
          <div class="cv-note">3D workbench, live dashboards and the latest updates are on the website. The slides that follow contain the complete portfolio.</div>
        </div>
        ${qr ? `<div class="cv-qr"><img src="${qr}" alt="QR"><span>SCAN TO OPEN</span></div>` : ''}
      </div>
    </div>
    <div class="cv-right">${visual}</div>
  </section>`;
}

function idCards(p, qr) {
  const first = esc((p.name || '').toUpperCase());
  return `<div class="idcards">
    <div class="idc front">
      <div class="idc-top"><span class="idc-stripe"></span>
        <div class="idc-crest"><img src="assets/logos/unesa.webp" alt="" onerror="this.remove()"><div><b>UNESA</b><span>FMIPA · LAB BIG DATA</span></div></div>
        <div class="idc-motto">RESEARCH · ANALYTICS · IMPACT</div>
      </div>
      <div class="idc-photo">${p.photo ? `<img src="${esc(p.photo)}" alt="" onerror="this.remove()">` : ''}</div>
      <div class="idc-body">
        <div class="idc-name">${first}</div>
        <div class="idc-role">B.Sc. Data Science · AI Researcher</div>
        <div class="idc-kv"><span>ID CODE</span><span>: UNESA DS 024</span></div>
        <div class="idc-kv"><span>BATCH</span><span>: 2024 to Present</span></div>
        <div class="idc-kv"><span>DIVISION</span><span>: Big Data Analysis</span></div>
        <div class="idc-kv"><span>ACADEMIC</span><span>: GPA ${esc(p.gpa)} / ${esc(p.gpaMax)}</span></div>
        <div class="idc-sig"><i>Daffa A. P.</i><span>RESEARCHER</span></div>
      </div>
      <div class="idc-corner"><span>DS</span></div>
    </div>
    <div class="idc back">
      <div class="idc-punch"></div>
      <img class="idc-bcrest" src="assets/logos/unesa.webp" alt="" onerror="this.remove()">
      <p>Verified researcher &amp; teaching assistant at Laboratorium Big Data Analysis FMIPA UNESA. 11x National Competition Awardee.</p>
      <div class="idc-contact"><span>${esc(p.phone)}</span><span>STATUS: OPEN TO COLLABORATE</span></div>
      ${qr ? `<div class="idc-qr"><img src="${qr}" alt=""></div>` : ''}
      <div class="idc-band"><span>Surabaya &amp; Gresik, Indonesia</span><span>${esc(shortUrl(p.portfolioUrl))}</span><span>${esc(p.email)}</span></div>
    </div>
  </div>`;
}

function aboutSlide(s, qr) {
  const p = s.profile || {};
  const stats = list(s.highlightStats)
    .map((h) => `<div class="stat"><div class="stat-v">${esc(h.value)}<small>${esc(h.suffix || '')}</small></div><div class="stat-l">${esc(h.labelEn)}</div></div>`)
    .join('');
  const body = `<div class="about">
    ${idCards(p, qr)}
    <div class="about-r">
      <p class="lead">${esc(p.summaryEn)}</p>
      ${p.aboutExtendedEn ? `<p>${esc(p.aboutExtendedEn)}</p>` : ''}
      <div class="card edu"><div><div class="label first">EDUCATION</div><div class="h4">${esc(p.degree)}</div>
        <div>${esc(p.university)}</div><div class="muted">${esc(p.studyPeriod)} · ${esc(p.location)}</div></div>
        <div class="gpa"><span>${esc(p.gpa)}</span> / ${esc(p.gpaMax)}<div class="label first">GPA</div></div></div>
      <div class="label">RELEVANT COURSEWORK</div><div class="chips">${chips(p.courses)}</div>
      <div class="stats">${stats}</div>
    </div>
  </div>`;
  return slide({ kicker: '01 · RESEARCHER PROFILE', title: 'About', body });
}

function partnersSlide(s) {
  const cards = list(s.partners)
    .map(
      (x) => `<div class="card partner">${x.logo ? `<img class="plogo" src="${esc(x.logo)}" alt="" onerror="this.remove()">` : '<span class="plogo"></span>'}
        <div class="grow"><div class="h4">${esc(x.name)}</div><div class="muted small">${esc(x.role)}</div><div class="chips">${chips(x.tags)}</div></div></div>`
    )
    .join('');
  return slide({ kicker: '01 · AFFILIATIONS', title: 'Institutions, Labs & Partners', body: `<div class="grid3">${cards}</div>` });
}

function radarSvg(axes) {
  const n = axes.length;
  if (n < 3) return '';
  const cx = 200;
  const cy = 200;
  const R = 120;
  const clamp = (v) => Math.max(0, Math.min(100, Number(v) || 0)) / 100;
  const pt = (i, r) => {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  };
  const f = (arr) => arr.map((v) => v.toFixed(1)).join(',');
  const rings = [0.25, 0.5, 0.75, 1]
    .map((k) => `<polygon points="${axes.map((_, i) => f(pt(i, R * k))).join(' ')}" fill="none" stroke="#1d6fe8" stroke-opacity="${k === 1 ? 0.35 : 0.16}" stroke-width="1"/>`)
    .join('');
  const spokes = axes.map((_, i) => { const [x, y] = pt(i, R); return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#1d6fe8" stroke-opacity=".16"/>`; }).join('');
  const poly = axes.map((a, i) => f(pt(i, R * clamp(a.value)))).join(' ');
  const dots = axes.map((a, i) => { const [x, y] = pt(i, R * clamp(a.value)); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="#1d6fe8" stroke="#fff" stroke-width="1.5"/>`; }).join('');
  const labels = axes.map((a, i) => {
    const [x, y] = pt(i, R + 22);
    const anchor = x < cx - 8 ? 'end' : x > cx + 8 ? 'start' : 'middle';
    return `<text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="${anchor}" font-size="12" font-weight="600" fill="#0a213b">${esc(a.label)} <tspan fill="#1d6fe8" font-family="JetBrains Mono, monospace">${esc(a.value)}</tspan></text>`;
  }).join('');
  return `<svg viewBox="0 0 400 400" class="radar" xmlns="http://www.w3.org/2000/svg">${rings}${spokes}<polygon points="${poly}" fill="#1d6fe8" fill-opacity=".22" stroke="#1d6fe8" stroke-width="2"/>${dots}${labels}</svg>`;
}

function skillsSlide(s) {
  const skills = list(s.skills)
    .map(
      (k) => `<div class="card skill"><div class="row between"><div class="h4">${esc(k.name)}</div><div class="pct">${esc(k.level)}%</div></div>
        <div class="bar"><i style="width:${Math.max(0, Math.min(100, Number(k.level) || 0))}%"></i></div><div class="muted small">${esc(k.stack)}</div></div>`
    )
    .join('');
  const tools = [...list(s.techMarqueeRow1), ...list(s.techMarqueeRow2)].map((t) => t.name);
  const body = `<div class="skills-wrap">
    <div class="skills-l"><div class="skills">${skills}</div>
      <div class="label">TOOLS &amp; TECHNOLOGIES</div><div class="chips">${chips(tools)}</div></div>
    <div class="skills-r"><div class="label first center">SKILL MATRIX</div>${radarSvg(list(s.radarAxes))}</div>
  </div>`;
  return slide({ kicker: '02 · INSTRUMENTS & CAPABILITIES', title: 'Technical Ecosystem', body });
}

function graphSlide() {
  const W = 760;
  const H = 480;
  const cx = W / 2;
  const cy = H / 2;
  const nodes0 = KG_NODES.map((n) => ({ ...n }));
  const byId = Object.fromEntries(nodes0.map((n) => [n.id, n]));
  const skills = nodes0.filter((n) => n.group === 'skill');
  skills.forEach((n, i) => { n.ang = -Math.PI / 2 + (i / skills.length) * Math.PI * 2; n.r = 0.5; });
  const others = nodes0.filter((n) => n.group !== 'skill');
  others.forEach((n) => {
    const ls = KG_LINKS.filter(([a, b]) => a === n.id || b === n.id).map(([a, b]) => byId[a === n.id ? b : a]).filter((m) => m.group === 'skill');
    let sx = 0;
    let sy = 0;
    ls.forEach((m) => { sx += Math.cos(m.ang); sy += Math.sin(m.ang); });
    n.ang = ls.length ? Math.atan2(sy, sx) : 0;
    n.r = 1;
  });
  const sorted = [...others].sort((a, b) => a.ang - b.ang);
  const minGap = (Math.PI * 2) / (sorted.length + 1.2);
  for (let pass = 0; pass < 60; pass += 1) {
    for (let i = 0; i < sorted.length; i += 1) {
      const a = sorted[i];
      const b = sorted[(i + 1) % sorted.length];
      let d = b.ang - a.ang;
      if (i === sorted.length - 1) d += Math.PI * 2;
      if (d < minGap) {
        const push = (minGap - d) / 2;
        a.ang -= push;
        b.ang += push;
      }
    }
  }
  nodes0.forEach((n) => {
    n.x = cx + Math.cos(n.ang) * n.r * 300;
    n.y = cy + Math.sin(n.ang) * n.r * 185;
  });
  const lines = KG_LINKS.map(([a, b]) => `<line x1="${byId[a].x.toFixed(1)}" y1="${byId[a].y.toFixed(1)}" x2="${byId[b].x.toFixed(1)}" y2="${byId[b].y.toFixed(1)}" stroke="#435c78" stroke-opacity=".3" stroke-width="1.5"/>`).join('');
  const nodes = nodes0.map((n) => {
    const r = n.group === 'skill' ? 15 : 11;
    const below = n.y > cy - 10;
    return `<circle cx="${n.x.toFixed(1)}" cy="${n.y.toFixed(1)}" r="${r}" fill="${KG_COLORS[n.group]}" stroke="#fff" stroke-width="2.5"/>
      <text x="${n.x.toFixed(1)}" y="${(n.y + (below ? r + 14 : -r - 6)).toFixed(1)}" text-anchor="middle" font-size="13" font-weight="600" fill="#0a213b" stroke="#f8fbff" stroke-width="3.5" paint-order="stroke">${esc(n.label)}</text>`;
  }).join('');
  const legend = Object.entries({ skill: 'Skills', project: 'Projects', experience: 'Experience', tool: 'Tools' })
    .map(([k, v]) => `<span class="lg"><i style="background:${KG_COLORS[k]}"></i>${v}</span>`).join('');
  const groups = ['skill', 'project', 'experience', 'tool']
    .map((g) => `<div class="kgcol"><div class="label first" style="color:${KG_COLORS[g]}">${g.toUpperCase()}S</div>${KG_NODES.filter((n) => n.group === g).map((n) => `<div class="kgi"><b>${esc(n.label)}</b><span>${esc(n.desc)}</span></div>`).join('')}</div>`)
    .join('');
  const body = `<div class="kg"><div class="kg-svg"><svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${lines}${nodes}</svg><div class="legend">${legend}</div></div>
    <div class="kg-list">${groups}</div></div>`;
  return slide({ kicker: '02 · SKILL · PROJECT · TOOL NETWORK', title: 'Knowledge Graph', body });
}

function projectTile(p, idx) {
  const m = list(p.metrics)[0];
  return `<div class="card tile"><div class="row between"><span class="cat">${esc(CATEGORY_LABELS[p.category] || p.category || '')}</span><span class="muted mono-s">#${String(idx + 1).padStart(2, '0')}</span></div>
    <div class="h4 tile-t">${esc(p.title)}</div>
    ${m ? `<div class="tile-m"><b>${esc(m.val)}</b><span>${esc(m.label)}</span></div>` : ''}
    <div class="muted small">${esc(p.period || '')}</div>
    <div class="chips">${chips(list(p.stack).slice(0, 3))}</div></div>`;
}

function projectOverviewSlides(s) {
  const items = list(s.projects);
  const pages = chunk(items.map((p, i) => ({ p, i })), 12);
  return pages.map((pg, n) =>
    slide({
      kicker: '03 · APPLIED CASE STUDIES',
      title: `Featured Projects & Models${pages.length > 1 ? ` (${n + 1}/${pages.length})` : ''}`,
      right: `<span class="muted">${items.length} projects</span>`,
      body: `<div class="grid4">${pg.map(({ p, i }) => projectTile(p, i)).join('')}</div>`
    })
  );
}

function projectSlide(p, idx, total) {
  const d = p.details || {};
  const metrics = list(p.metrics)
    .map((m) => `<div class="metric"><div class="m-v">${esc(m.val)}</div><div class="m-l">${esc(m.label)}</div><div class="m-s">${esc(m.sub)}</div></div>`)
    .join('');
  const steps = list(d.workflow)
    .map((w, i) => `<div class="step"><div class="step-n">${i + 1}</div><div><div class="step-t">${esc(w.title)}</div><div class="step-d">${esc(w.desc)}</div></div></div>`)
    .join('');
  const tech = d.techCategories || {};
  const techRows = [['Languages', tech.languages], ['Libraries', tech.libraries], ['Methods', tech.methods]]
    .filter(([, v]) => list(v).length)
    .map(([k, v]) => `<div class="tech-row"><span class="label">${k}</span><span>${esc(list(v).join(' · '))}</span></div>`)
    .join('');
  const links = [['GitHub', p.githubUrl], ['Live', p.liveUrl], ['Report', p.reportUrl], ['Slides', p.pptUrl], ['Infographic', p.infographicUrl]]
    .filter(([, u]) => absUrl(u))
    .map(([k, u]) => `<div class="plink"><span class="label">${k}</span>${link(u)}</div>`)
    .join('');
  const body = `<div class="proj">
    <div class="proj-l">
      ${p.context ? `<div class="label first accent">${esc(p.context)}</div>` : ''}
      <h3>${esc(p.title)}</h3>
      <div class="row gap"><span class="cat">${esc(CATEGORY_LABELS[p.category] || p.category || '')}</span><span class="muted">${esc(p.period || '')}</span></div>
      <p class="desc">${esc(p.desc)}</p>
      ${metrics ? `<div class="metrics">${metrics}</div>` : ''}
      ${links ? `<div class="plinks">${links}</div>` : ''}
    </div>
    <div class="proj-r">
      ${d.overview ? `<div class="label first">OVERVIEW</div><p class="small">${esc(d.overview)}</p>` : ''}
      ${steps ? `<div class="label">WORKFLOW</div><div class="steps">${steps}</div>` : ''}
      ${list(d.skills).length ? `<div class="label">SKILLS APPLIED</div><div class="chips">${chips(d.skills)}</div>` : ''}
      ${techRows ? `<div class="techs">${techRows}</div>` : ''}
      ${list(p.stack).length ? `<div class="label">STACK</div><div class="chips">${chips(p.stack)}</div>` : ''}
    </div>
  </div>`;
  return slide({ kicker: `03 · PROJECT ${String(idx + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`, title: '', body, cls: 'proj-slide' });
}

function timelineSlides(s) {
  const items = list(s.experiences);
  const pages = chunk(items, 4);
  return pages.map((pg, n) => {
    const cols = pg
      .map(
        (e) => `<div class="tl-col">
          <div class="tl-node ${e.current ? 'now' : ''}"><span></span>${e.current ? '<em>★ NOW</em>' : ''}</div>
          <div class="card tl-card">
            <span class="cat">${esc(e.cat)}</span>
            <div class="mono-s accent tl-p">${esc(e.period)}</div>
            <div class="h4">${esc(e.role)}</div>
            <div class="small">${esc(e.org)}${e.location ? ` <span class="muted">· ${esc(e.location)}</span>` : ''}</div>
            <p class="small muted">${esc(e.desc)}</p>
            <div class="chips">${chips(e.tags)}</div>
          </div></div>`
      )
      .join('');
    return slide({
      kicker: '04 · WORK & LAB EXPERIENCE',
      title: `Experience Timeline${pages.length > 1 ? ` (${n + 1}/${pages.length})` : ''}`,
      body: `<div class="tl"><div class="tl-line"></div><div class="tl-cols" style="grid-template-columns:repeat(${pg.length},1fr)">${cols}</div></div>`
    });
  });
}

function highlightsSlides(s) {
  const seen = new Set();
  const all = [...list(s.clips), ...list(s.bts)].filter((c) => {
    const key = `${c.year}|${c.title}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  if (!all.length) return [];
  return chunk(all, 6).map((pg, n, arr) => {
    const cards = pg
      .map(
        (c, i) => `<div class="polaroid" style="transform:rotate(${[-1.2, 0.9, -0.6, 1.1, -0.9, 0.7][i % 6]}deg)">
          <span class="tape"></span>
          <div class="photo"><div class="yr">${esc(c.year)}</div><div class="atype">${esc((c.animType || '').toUpperCase())}</div></div>
          <div class="h4">${esc(c.title)}</div><div class="small muted">${esc(c.subtitle)}</div></div>`
      )
      .join('');
    return slide({
      kicker: '05 · FIELD HIGHLIGHTS',
      title: `Highlights Room${arr.length > 1 ? ` (${n + 1}/${arr.length})` : ''}`,
      body: `<div class="grid3 pol">${cards}</div>`
    });
  });
}

function awardsSlides(s) {
  const ach = list(s.achievements);
  const certs = list(s.certifications);
  const out = chunk(ach, 6).map((pg, n, arr) =>
    slide({
      kicker: '06 · AWARDS & RECOGNITION',
      title: `Achievements${arr.length > 1 ? ` (${n + 1}/${arr.length})` : ''}`,
      body: `<div class="grid3">${pg
        .map(
          (a) => `<div class="card ach"><span class="yearpill">${esc(a.year)}</span>
            <div class="h4">${esc(a.title)}</div><div class="accent-t">${esc(a.issuer)}</div>
            ${a.desc ? `<div class="small muted">${esc(a.desc)}</div>` : ''}</div>`
        )
        .join('')}</div>`
    })
  );
  if (certs.length) {
    out.push(
      slide({
        kicker: '06 · CERTIFICATES',
        title: 'Certifications',
        body: `<div class="grid3">${certs.map((c) => `<div class="card ach"><div class="h4">${esc(c.title)}</div><div class="accent-t">${esc(c.issuer)}</div></div>`).join('')}</div>`
      })
    );
  }
  return out;
}

function publicationSlide(s) {
  const p = s.publication;
  if (!p) return '';
  const body = `<div class="pub"><div class="card pub-card">
    <div class="label first accent">${esc(p.journal)}</div>
    <h3>${esc(p.title)}</h3>
    <div class="small muted">${esc(p.citation)}</div>
    <ul>${list(p.highlights).map((h) => `<li>${esc(h)}</li>`).join('')}</ul>
    ${absUrl(p.url) ? `<div class="plink"><span class="label">Paper</span>${link(p.url)}</div>` : ''}
  </div></div>`;
  return slide({ kicker: '07 · SCIENTIFIC WRITING', title: 'Research Publication', body });
}

function testimonialsSlides(s) {
  const t = list(s.testimonials);
  if (!t.length) return [];
  return chunk(t, 10).map((pg, n, arr) => {
    const notes = pg
      .map((x, i) => {
        const [a, b, ink] = TONES[i % TONES.length];
        return `<blockquote class="note" style="background:linear-gradient(165deg,${a},${b});color:${ink};transform:rotate(${[-1.4, 1, -0.7, 1.3, -1][i % 5]}deg)">
          <span class="tape"></span><p>“${esc(x.text)}”</p><footer><b>${esc(x.name)}</b><br><span>${esc(x.role)}</span></footer></blockquote>`;
      })
      .join('');
    return slide({
      kicker: '08 · COLLABORATOR NOTES',
      title: `Testimonials${arr.length > 1 ? ` (${n + 1}/${arr.length})` : ''}`,
      body: `<div class="grid5">${notes}</div>`
    });
  });
}

function contactSlide(s, qr) {
  const p = s.profile || {};
  const rows = [
    ['Email', p.email, p.email ? `mailto:${p.email}` : ''],
    ['Phone / WhatsApp', p.phone, p.whatsappHref],
    ['LinkedIn', p.linkedin, p.linkedin],
    ['GitHub', p.github, p.github],
    ['Instagram', p.instagramHandle, p.instagram]
  ]
    .filter(([, v]) => v)
    .map(([k, v, h]) => `<div class="ctile"><div class="mono-l">${esc(k.toUpperCase())}</div>${h ? link(h, v) : esc(v)}</div>`)
    .join('');
  return `<section class="slide dark closing" style="font-size:4mm">
    <div class="cl-l">
      <div class="mono-l">GET IN TOUCH</div>
      <div>
        <h2>Let’s build something<br>useful with data.</h2>
        <p class="cl-p">Open to research collaboration, internships and data science projects.</p>
      </div>
      <div class="cl-grid">${rows}</div>
    </div>
    <div class="cl-r">
      ${qr ? `<div class="cv-qr big"><img src="${qr}" alt="QR"><span>SCAN TO OPEN THE LIVE PORTFOLIO</span></div>` : ''}
      <a class="cv-url" href="${esc(absUrl(p.portfolioUrl))}">${esc(p.portfolioUrl)}</a>
    </div>
  </section>`;
}

/* ------------------------------------------------------------------- styling */

const CSS = `
@page { size: 338.67mm 190.5mm; margin: 0; }
* { box-sizing: border-box; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; font-family: 'Space Grotesk', 'Segoe UI', Arial, sans-serif; color: #091d34; background: #fff; }
a { color: #1a66d6; text-decoration: none; word-break: break-all; }
h1, h2, h3, p, ul, blockquote { margin: 0; }
.grow { flex: 1; min-width: 0; }
.row { display: flex; align-items: center; gap: .6em; } .row.gap { gap: .9em; margin: .5em 0; }
.between { justify-content: space-between; }
.center { text-align: center; }
.muted { color: #3e5773; } .small { font-size: .82em; line-height: 1.45; } .accent { color: #1a66d6; }
.mono-s { font-family: 'JetBrains Mono', Consolas, monospace; font-size: .66em; letter-spacing: .06em; }
.mono-l { font-family: 'JetBrains Mono', Consolas, monospace; font-size: .6em; letter-spacing: .16em; color: #38bdf8; }
.label { font-family: 'JetBrains Mono', Consolas, monospace; font-size: .56em; letter-spacing: .12em; text-transform: uppercase; color: #3e5773; margin: .9em 0 .35em; font-weight: 600; }
.label.first { margin-top: 0; } .label.accent { color: #1a66d6; }
.h4 { font-weight: 700; font-size: .98em; color: #091d34; line-height: 1.28; }
.accent-t { color: #1a66d6; font-weight: 600; font-size: .85em; margin: .2em 0; }

.slide { position: relative; width: 338.67mm; height: 190.5mm; overflow: hidden; break-after: page; page-break-after: always; display: flex; flex-direction: column;
  background-color: #f8fbff;
  background-image: linear-gradient(rgba(26,102,214,.055) 1px, transparent 1px), linear-gradient(90deg, rgba(26,102,214,.055) 1px, transparent 1px);
  background-size: 6mm 6mm; }
.slide:last-child { break-after: auto; page-break-after: auto; }
.s-head { padding: 2.4em 3.6em 0; display: flex; justify-content: space-between; align-items: flex-end; flex-shrink: 0; }
.s-head.slim { padding-top: 1.8em; }
.kicker { font-family: 'JetBrains Mono', Consolas, monospace; font-size: .6em; letter-spacing: .16em; color: #1a66d6; }
.s-head h2 { font-family: 'Instrument Serif', Georgia, serif; font-weight: 400; font-size: 2.7em; line-height: 1.05; color: #091d34; }
.s-right { font-size: .85em; }
.s-body { flex: 1; min-height: 0; overflow: hidden; padding: 1.1em 3.6em 0; display: flex; flex-direction: column; }
.s-foot { height: 2.9em; flex-shrink: 0; padding: 0 3.6em; display: flex; justify-content: space-between; align-items: center; font-family: 'JetBrains Mono', Consolas, monospace; font-size: .52em; letter-spacing: .1em; color: #3e5773; }
.s-foot a { color: #3e5773; }

.card { background: #fff; border: .1em solid rgba(9,29,52,.1); border-radius: .9em; padding: .85em 1.05em; box-shadow: 0 .45em 1.1em rgba(9,30,58,.06); }
.chips { display: flex; flex-wrap: wrap; gap: .3em .35em; margin: .3em 0; }
.chip { font-family: 'JetBrains Mono', Consolas, monospace; font-size: .6em; padding: .22em .75em; border-radius: 99em; background: #e8f1ff; border: .08em solid #c6dbfb; color: #14407d; line-height: 1.5; }
.cat { display: inline-block; font-family: 'JetBrains Mono', Consolas, monospace; font-size: .56em; letter-spacing: .05em; padding: .25em .9em; border-radius: 99em; background: #0b2b54; color: #fff; }
.yearpill { display: inline-block; margin-bottom: .4em; font-family: 'JetBrains Mono', Consolas, monospace; font-size: .62em; font-weight: 700; padding: .2em .8em; border-radius: .4em; background: #1a66d6; color: #fff; }
.tape { position: absolute; top: -.55em; left: 50%; width: 5em; height: 1.3em; transform: translateX(-50%) rotate(2deg); background: rgba(255,255,255,.62); border: .06em solid rgba(120,100,40,.15); box-shadow: 0 .05em .2em rgba(0,0,0,.08); }

.grid3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1em; align-content: start; }
.grid4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: .9em; align-content: start; }
.grid5 { display: grid; grid-template-columns: repeat(5, 1fr); gap: 1.1em .9em; align-content: start; padding-top: .5em; }

/* cover + closing */
.slide.dark { color: #f4f8ff; background-color: #0b2b54;
  background-image: radial-gradient(60em 40em at 85% 10%, rgba(56,189,248,.22), transparent 60%), linear-gradient(rgba(186,230,253,.1) 1px, transparent 1px), linear-gradient(90deg, rgba(186,230,253,.1) 1px, transparent 1px), linear-gradient(150deg, #0a2447 0%, #113e75 100%);
  background-size: auto, 6mm 6mm, 6mm 6mm, auto; }
.cover, .closing { flex-direction: row; padding: 3.2em 3.6em; gap: 3em; }
.cv-left, .cl-l { flex: 1.05; display: flex; flex-direction: column; justify-content: space-between; min-width: 0; }
.cv-right, .cl-r { flex: .95; display: flex; align-items: center; justify-content: center; min-width: 0; }
.cover h1 { font-family: 'Instrument Serif', Georgia, serif; font-weight: 400; font-size: 4.6em; line-height: 1; letter-spacing: -.01em; }
.cv-role { font-size: 1.45em; margin-top: .45em; color: #dbeafe; }
.cv-uni { font-size: .95em; margin-top: .3em; color: #a6c1e2; }
.hchips { display: flex; flex-wrap: wrap; gap: .6em; margin-top: 1.4em; }
.hchip { background: rgba(255,255,255,.1); border: .08em solid rgba(255,255,255,.28); border-radius: .8em; padding: .5em .9em; display: flex; flex-direction: column; min-width: 6.5em; }
.hchip b { font-size: 1.25em; color: #fff; line-height: 1.1; } .hchip span { font-size: .6em; color: #a6c1e2; line-height: 1.25; max-width: 11em; }
.cv-link { display: flex; align-items: center; gap: 1.6em; padding: 1.3em 1.5em; border-radius: 1.1em; background: rgba(255,255,255,.1); border: .08em solid rgba(255,255,255,.3); }
.cv-url { display: block; font-family: 'JetBrains Mono', Consolas, monospace; font-weight: 700; font-size: 1.55em; color: #fff; text-decoration: underline; text-underline-offset: .2em; margin-top: .3em; word-break: break-all; }
.cv-note { margin-top: .7em; font-size: .78em; color: #cfe1fb; max-width: 30em; line-height: 1.45; }
.cv-qr { background: #fff; padding: .6em; border-radius: .7em; text-align: center; flex-shrink: 0; }
.cv-qr img { display: block; width: 7.6em; height: 7.6em; } .cv-qr.big img { width: 13em; height: 13em; }
.cv-qr span { display: block; margin-top: .3em; font-family: 'JetBrains Mono', Consolas, monospace; font-size: .5em; letter-spacing: .1em; color: #0b2239; }
.hero-shot { position: relative; width: 100%; border-radius: 1.4em; overflow: hidden; border: .12em solid rgba(255,255,255,.3); box-shadow: 0 1.4em 3em rgba(0,0,0,.35); background: #0b2b54; }
.hero-shot img { display: block; width: 100%; height: auto; }
.hero-shot.photo { aspect-ratio: 1; max-width: 32em; display: flex; align-items: center; justify-content: center; }
.hero-shot img.solo { width: 100%; height: 100%; object-fit: cover; }
.shot-tag { position: absolute; left: 0; right: 0; bottom: 0; padding: .7em 1em; font-family: 'JetBrains Mono', Consolas, monospace; font-size: .5em; letter-spacing: .12em; color: #e0edff; background: linear-gradient(transparent, rgba(4,16,36,.8)); }
.closing h2 { font-family: 'Instrument Serif', Georgia, serif; font-weight: 400; font-size: 3.6em; line-height: 1.05; margin-top: .3em; }
.cl-p { margin-top: .7em; font-size: 1.05em; color: #cfe1fb; }
.cl-grid { display: grid; grid-template-columns: 1fr 1fr; gap: .8em; }
.ctile { background: rgba(255,255,255,.09); border: .08em solid rgba(255,255,255,.25); border-radius: .8em; padding: .7em 1em; font-size: .9em; }
.ctile a { color: #fff; } .ctile .mono-l { display: block; margin-bottom: .25em; }
.cl-r { flex-direction: column; gap: 1.4em; }

/* about */
.about { display: grid; grid-template-columns: 43.6em 1fr; gap: 2.4em; align-items: start; }
.idcards { display: flex; gap: 1.2em; }
.idc { position: relative; width: 20.6em; height: 32em; border-radius: 1.2em; overflow: hidden; background: #fff; border: .1em solid rgba(9,29,52,.12); box-shadow: 0 1.2em 2.4em rgba(9,30,58,.18); }
.idc-top { position: relative; height: 10.5em; background: linear-gradient(150deg, #0a2447, #1a66d6); clip-path: polygon(0 0, 100% 0, 100% 78%, 0 100%); color: #fff; padding: 1.1em 1.2em; }
.idc-stripe { position: absolute; right: 2em; top: 0; width: .5em; height: 100%; background: rgba(255,255,255,.14); transform: skewX(-22deg); }
.idc-crest { display: flex; gap: .6em; align-items: center; } .idc-crest img { width: 2.3em; height: 2.3em; object-fit: contain; background: #fff; border-radius: 50%; padding: .15em; }
.idc-crest b { display: block; font-size: 1em; } .idc-crest span { font-family: 'JetBrains Mono', monospace; font-size: .5em; letter-spacing: .08em; color: #cfe1fb; }
.idc-motto { margin-top: .9em; font-family: 'JetBrains Mono', monospace; font-size: .48em; letter-spacing: .14em; color: #a6c1e2; }
.idc-photo { position: absolute; left: 50%; top: 7em; width: 7.6em; height: 7.6em; transform: translateX(-50%); border-radius: 50%; border: .3em solid #fff; background: #dbeafe; overflow: hidden; box-shadow: 0 .4em 1em rgba(9,30,58,.25); }
.idc-photo img { width: 100%; height: 100%; object-fit: cover; display: block; }
.idc-body { position: absolute; left: 1.3em; right: 1.3em; top: 15.4em; }
.idc-name { font-weight: 700; font-size: .98em; text-align: center; letter-spacing: .03em; color: #0a2447; }
.idc-role { font-family: 'JetBrains Mono', monospace; font-size: .56em; text-align: center; color: #3e5773; margin: .35em 0 .9em; }
.idc-kv { display: flex; gap: .4em; font-family: 'JetBrains Mono', monospace; font-size: .56em; line-height: 1.9; } .idc-kv span:first-child { width: 6em; font-weight: 700; color: #091d34; } .idc-kv span:last-child { color: #3e5773; }
.idc-sig { margin-top: 1.1em; } .idc-sig i { font-family: 'Instrument Serif', Georgia, serif; font-size: 1.5em; border-bottom: .06em solid #1a66d6; display: inline-block; padding-right: 1.2em; } .idc-sig span { display: block; font-family: 'JetBrains Mono', monospace; font-size: .48em; color: #3e5773; margin-top: .2em; }
.idc-corner { position: absolute; right: 0; bottom: 0; width: 5.4em; height: 5.4em; background: #0a2447; clip-path: polygon(100% 0, 100% 100%, 0 100%); }
.idc-corner span { position: absolute; right: .5em; bottom: .4em; font-family: 'Instrument Serif', Georgia, serif; font-size: 1.3em; color: #38bdf8; }
.idc.back { background: linear-gradient(170deg, #0a2447, #123a73); color: #fff; padding: 2.6em 1.4em 0; text-align: center; }
.idc-punch { position: absolute; top: 1em; left: 50%; width: 3em; height: .7em; border-radius: 99em; background: rgba(255,255,255,.2); transform: translateX(-50%); }
.idc-bcrest { width: 4.4em; height: 4.4em; object-fit: contain; background: #fff; border-radius: 50%; padding: .3em; }
.idc.back p { font-size: .72em; line-height: 1.5; margin: 1em 0; color: #dbeafe; }
.idc-contact { font-family: 'JetBrains Mono', monospace; font-size: .5em; display: flex; flex-direction: column; gap: .5em; color: #a6c1e2; }
.idc-qr { margin: 1.2em auto 0; width: 8em; background: #fff; border-radius: .6em; padding: .5em; } .idc-qr img { width: 100%; display: block; }
.idc-band { position: absolute; left: 0; right: 0; bottom: 0; padding: .8em; background: rgba(0,0,0,.28); font-family: 'JetBrains Mono', monospace; font-size: .46em; display: flex; flex-direction: column; gap: .3em; color: #cfe1fb; }
.about-r { min-width: 0; } .about-r p { font-size: .9em; line-height: 1.5; margin-bottom: .6em; color: #3e5773; }
.about-r .lead { font-size: 1.02em; color: #091d34; }
.edu { display: flex; justify-content: space-between; align-items: center; gap: 1em; background: #f1f7ff; margin: .5em 0; }
.gpa { text-align: right; color: #3e5773; font-size: .85em; } .gpa span { font-size: 2.6em; font-weight: 700; color: #1a66d6; line-height: 1; }
.stats { display: grid; grid-template-columns: repeat(5, 1fr); gap: .6em; margin-top: .9em; }
.stat { background: #fff; border: .1em solid rgba(9,29,52,.1); border-radius: .8em; padding: .7em .5em; text-align: center; }
.stat-v { font-weight: 700; font-size: 1.5em; color: #1a66d6; line-height: 1.1; } .stat-v small { font-size: .45em; color: #3e5773; margin-left: .15em; } .stat-l { font-size: .62em; color: #3e5773; margin-top: .25em; line-height: 1.3; }

.partner { display: flex; gap: .9em; align-items: center; } .plogo { width: 3.2em; height: 3.2em; object-fit: contain; flex-shrink: 0; }

/* skills */
.skills-wrap { display: grid; grid-template-columns: 1fr 31em; gap: 2.4em; align-items: start; }
.skills { display: grid; grid-template-columns: 1fr 1fr; gap: .8em; margin-bottom: .6em; }
.pct { font-family: 'JetBrains Mono', Consolas, monospace; font-weight: 700; color: #1a66d6; font-size: .95em; }
.bar { height: .5em; border-radius: 99em; background: #e0eaf7; margin: .45em 0 .55em; overflow: hidden; } .bar i { display: block; height: 100%; background: linear-gradient(90deg, #1d6fe8, #0ea5e9); border-radius: 99em; }
.radar { width: 100%; height: auto; display: block; }
.skills-r { background: #fff; border: .1em solid rgba(9,29,52,.1); border-radius: 1em; padding: 1em 1.2em; box-shadow: 0 .45em 1.1em rgba(9,30,58,.06); }

/* graph */
.kg { display: grid; grid-template-columns: 1.5fr 1fr; gap: 1.6em; align-items: start; }
.kg-svg { background: #fff; border: .1em solid rgba(9,29,52,.1); border-radius: 1em; padding: .5em; box-shadow: 0 .45em 1.1em rgba(9,30,58,.06); } .kg-svg svg { width: 100%; height: auto; display: block; }
.legend { display: flex; gap: 1.2em; justify-content: center; padding: .3em 0 .2em; font-family: 'JetBrains Mono', monospace; font-size: .6em; } .lg i { display: inline-block; width: .9em; height: .9em; border-radius: 50%; margin-right: .4em; vertical-align: -.1em; }
.kg-list { display: grid; grid-template-columns: 1fr 1fr; gap: 0 1.2em; } .kgi { margin-bottom: .5em; } .kgi b { display: block; font-size: .8em; } .kgi span { display: block; font-size: .66em; color: #3e5773; line-height: 1.3; }

/* projects */
.tile { display: flex; flex-direction: column; gap: .35em; min-height: 11.6em; } .tile-t { font-size: 1.02em; }
.tile-m { display: flex; flex-direction: column; } .tile-m b { font-size: 1.5em; color: #1a66d6; line-height: 1.1; } .tile-m span { font-family: 'JetBrains Mono', monospace; font-size: .5em; letter-spacing: .06em; text-transform: uppercase; color: #091d34; }
.proj { display: grid; grid-template-columns: 34em 1fr; gap: 2.2em; align-items: start; }
.proj-l { background: #fff; border: .1em solid rgba(9,29,52,.1); border-radius: 1.1em; padding: 1.3em 1.5em; box-shadow: 0 .45em 1.1em rgba(9,30,58,.06); }
.proj h3 { font-family: 'Instrument Serif', Georgia, serif; font-weight: 400; font-size: 2.3em; line-height: 1.08; color: #091d34; margin: .1em 0 .1em; }
.desc { font-size: .92em; line-height: 1.5; color: #3e5773; margin-top: .4em; }
.metrics { display: grid; grid-template-columns: 1fr 1fr; gap: .6em; margin-top: .9em; }
.metric { background: #f1f7ff; border-radius: .7em; padding: .6em .8em; } .m-v { font-weight: 700; font-size: 1.55em; color: #1a66d6; line-height: 1.1; word-break: break-word; }
.m-l { font-family: 'JetBrains Mono', monospace; font-size: .5em; letter-spacing: .05em; text-transform: uppercase; color: #091d34; margin-top: .25em; line-height: 1.3; } .m-s { font-size: .66em; color: #3e5773; margin-top: .15em; line-height: 1.3; }
.plinks { margin-top: .9em; border-top: .06em dashed rgba(9,29,52,.2); padding-top: .6em; font-size: .72em; } .plink { display: flex; gap: .8em; align-items: baseline; } .plink .label { flex: 0 0 6.5em; margin: .2em 0; }
.proj-r p { color: #3e5773; margin-bottom: .2em; }
.steps { display: grid; grid-template-columns: 1fr 1fr; gap: .55em; }
.step { display: flex; gap: .6em; background: #fff; border: .1em solid rgba(9,29,52,.1); border-radius: .8em; padding: .55em .7em; }
.step-n { flex: 0 0 1.7em; height: 1.7em; border-radius: 50%; background: #1a66d6; color: #fff; font-size: .8em; font-weight: 700; text-align: center; line-height: 1.7em; }
.step-t { font-weight: 700; font-size: .84em; color: #091d34; line-height: 1.25; } .step-d { font-size: .7em; color: #3e5773; line-height: 1.35; }
.techs { margin-top: .5em; font-size: .78em; } .tech-row { display: flex; gap: .8em; } .tech-row .label { flex: 0 0 6em; margin: .25em 0; }

/* timeline */
.tl { position: relative; padding-top: .6em; } .tl-line { position: absolute; left: 0; right: 0; top: 1.85em; height: .18em; background: linear-gradient(90deg, #1a66d6, #38bdf8); border-radius: 99em; }
.tl-cols { position: relative; display: grid; gap: 1.1em; }
.tl-node { position: relative; height: 2.2em; display: flex; align-items: center; } .tl-node span { width: 1.3em; height: 1.3em; border-radius: 50%; background: #fff; border: .25em solid #1a66d6; margin-left: .6em; box-shadow: 0 0 0 .3em rgba(26,102,214,.15); }
.tl-node.now span { background: #f59e0b; border-color: #fff; box-shadow: 0 0 0 .3em rgba(245,158,11,.35); } .tl-node em { margin-left: .8em; font-style: normal; font-family: 'JetBrains Mono', monospace; font-size: .56em; font-weight: 700; color: #b45309; background: #fef3c7; border-radius: 99em; padding: .2em .8em; }
.tl-card { margin-top: .4em; } .tl-card .h4 { margin: .25em 0 .15em; } .tl-card p { margin: .4em 0; } .tl-p { margin-top: .5em; }

/* highlights, awards, publication, testimonials */
.pol { gap: 1.6em 1.4em; padding-top: .6em; }
.polaroid { position: relative; background: #fff; padding: .8em .8em 1em; border-radius: .3em; box-shadow: 0 .6em 1.4em rgba(9,30,58,.16); border: .06em solid rgba(9,29,52,.08); }
.polaroid .photo { height: 8em; border-radius: .2em; margin-bottom: .7em; background: linear-gradient(140deg, #0a2447, #1a66d6 70%, #38bdf8); color: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.polaroid .yr { font-family: 'Instrument Serif', Georgia, serif; font-size: 3em; line-height: 1; } .polaroid .atype { font-family: 'JetBrains Mono', monospace; font-size: .5em; letter-spacing: .2em; color: #bfe0ff; margin-top: .4em; }
.ach { min-height: 7.4em; }
.pub { display: flex; align-items: flex-start; }
.pub-card { width: 100%; padding: 1.8em 2.2em; } .pub-card h3 { font-family: 'Instrument Serif', Georgia, serif; font-weight: 400; font-size: 2.4em; line-height: 1.12; margin: .3em 0 .5em; color: #091d34; }
.pub-card ul { margin: .9em 0; padding-left: 1.3em; font-size: .98em; line-height: 1.55; color: #091d34; } .pub-card li { margin-bottom: .3em; }
.note { position: relative; margin: 0; padding: 1.2em 1em .9em; border-radius: .2em .2em .8em .2em; box-shadow: 0 .6em 1.2em rgba(60,40,0,.18); }
.note p { font-family: 'Instrument Serif', Georgia, serif; font-style: italic; font-size: 1.12em; line-height: 1.25; margin-bottom: .6em; } .note footer { font-size: .66em; line-height: 1.35; } .note footer span { opacity: .75; }
`;

export function buildDocument(state, qr, heroImg) {
  const projects = list(state.projects);
  const slides = [
    coverSlide(state, qr, heroImg),
    aboutSlide(state, qr),
    partnersSlide(state),
    skillsSlide(state),
    graphSlide(),
    ...projectOverviewSlides(state),
    ...projects.map((p, i) => projectSlide(p, i, projects.length)),
    ...timelineSlides(state),
    ...highlightsSlides(state),
    ...awardsSlides(state),
    publicationSlide(state),
    ...testimonialsSlides(state),
    contactSlide(state, qr)
  ].filter(Boolean);

  const total = slides.length;
  const url = state.profile?.portfolioUrl || '';
  const footL = `<a href="${esc(absUrl(url))}">${esc(shortUrl(url))}</a> · ${esc(state.profile?.name || '')}`;
  let n = 0;
  const numbered = slides.map((html) => {
    n += 1;
    return html.replace('<span class="foot-l"></span><span class="foot-r"></span>', `<span class="foot-l">${footL}</span><span class="foot-r">${String(n).padStart(2, '0')} / ${String(total).padStart(2, '0')}</span>`);
  });

  const title = `${state.profile?.name || 'Portfolio'} - Portfolio`.replace(/\s+/g, '-');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<title>${esc(title)}</title>
<base href="${esc(document.baseURI)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>${CSS}</style></head><body>
${numbered.join('\n')}
</body></html>`;
}

export function fitSlides(doc) {
  const report = [];
  doc.querySelectorAll('.slide').forEach((sl, i) => {
    const body = sl.querySelector('.s-body');
    if (!body) return;
    let size = 4;
    const over = () => body.scrollHeight > body.clientHeight + 1 || body.scrollWidth > body.clientWidth + 1;
    let guard = 0;
    while (over() && size > 2.4 && guard < 40) {
      size = Math.round((size - 0.08) * 100) / 100;
      sl.style.fontSize = `${size}mm`;
      guard += 1;
    }
    report.push({ slide: i + 1, size, overflow: over() });
  });
  return report;
}

/* ------------------------------------------------------------------ printing */

function waitForAssets(doc, win) {
  const imgs = Array.from(doc.images).map(
    (img) => (img.complete ? Promise.resolve() : new Promise((r) => { img.onload = r; img.onerror = r; }))
  );
  const fonts = doc.fonts?.ready ? doc.fonts.ready.catch(() => {}) : Promise.resolve();
  const cap = new Promise((r) => win.setTimeout(r, 7000));
  return Promise.race([Promise.all([...imgs, fonts]), cap]);
}

export function initPortfolioPdf({ getState, showToast, captureHero }) {
  let busy = false;
  const toast = (m) => { if (typeof showToast === 'function') showToast(m); };

  function printWindow(win, cleanup, fileTitle) {
    const prevTitle = document.title;
    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      document.title = prevTitle;
      busy = false;
      cleanup();
    };
    document.title = fileTitle;
    win.addEventListener('afterprint', done);
    window.setTimeout(done, 240000);
    waitForAssets(win.document, win).then(() => {
      try { fitSlides(win.document); } catch (err) { /* keep default sizes */ }
      win.setTimeout(() => {
        try {
          win.focus();
          win.print();
        } catch (err) {
          toast('Could not open the print dialog. Please try again.');
          done();
        }
      }, 300);
    });
  }

  async function generate() {
    if (busy) return;
    const state = getState?.();
    if (!state) return;
    busy = true;
    toast('Preparing PDF… choose “Save as PDF” (landscape) in the print dialog');

    let hero = '';
    try {
      hero = await flattenHero(typeof captureHero === 'function' ? captureHero() : '');
    } catch (err) {
      hero = '';
    }
    const qr = makeQr(state.profile?.portfolioUrl);
    const html = buildDocument(state, qr, hero);
    const fileTitle = `${(state.profile?.name || 'Portfolio').replace(/\s+/g, '-')}-Portfolio`;
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

    if (isIOS) {
      const w = window.open('', '_blank');
      if (w) {
        w.document.open();
        w.document.write(html);
        w.document.close();
        let started = false;
        const start = () => { if (started) return; started = true; printWindow(w, () => {}, fileTitle); };
        w.addEventListener('load', start);
        window.setTimeout(() => { if (w.document.readyState === 'complete') start(); }, 1200);
        return;
      }
    }

    const frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText = 'position:fixed;left:-10000px;top:0;width:1280px;height:720px;border:0;opacity:0;pointer-events:none;';
    frame.onload = () => {
      if (!frame.contentWindow || frame.dataset.printed) return;
      frame.dataset.printed = '1';
      printWindow(frame.contentWindow, () => frame.remove(), fileTitle);
    };
    frame.srcdoc = html;
    document.body.appendChild(frame);
  }

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest?.('[data-pdf-download]');
    if (!trigger) return;
    e.preventDefault();
    generate();
  });

  return { generate };
}
