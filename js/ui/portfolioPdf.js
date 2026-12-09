// Portfolio PDF export.
// Builds a print-optimised A4 document from the live portfolio data (page 1 = cover with
// the website link + QR code, then every section) and opens the browser print dialog,
// where "Save as PDF" produces the file. Text stays selectable and links stay clickable.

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

/* ------------------------------------------------------------------ sections */

function sectionHead(num, kicker, title) {
  return `<header class="sec-head"><div class="kicker">${esc(num)} · ${esc(kicker)}</div><h2>${esc(title)}</h2></header>`;
}

function profileSection(s) {
  const p = s.profile || {};
  const stats = list(s.highlightStats)
    .map(
      (h) => `<div class="stat"><div class="stat-v">${esc(h.value)}<small>${esc(h.suffix || '')}</small></div><div class="stat-l">${esc(h.labelEn)}</div></div>`
    )
    .join('');
  const partners = list(s.partners)
    .map(
      (x) => `<div class="card partner">
        ${x.logo ? `<img class="plogo" src="${esc(x.logo)}" alt="" onerror="this.remove()">` : ''}
        <div class="grow">
          <div class="h4">${esc(x.name)}</div>
          <div class="muted">${esc(x.role)}</div>
          <div class="chips">${chips(x.tags)}</div>
        </div>
      </div>`
    )
    .join('');
  return `<section class="sec">
    ${sectionHead('01', 'Researcher Profile', 'About')}
    <p class="lead">${esc(p.summaryEn)}</p>
    ${p.aboutExtendedEn ? `<p>${esc(p.aboutExtendedEn)}</p>` : ''}
    <div class="card edu">
      <div><div class="label">EDUCATION</div><div class="h4">${esc(p.degree)}</div>
      <div>${esc(p.university)}</div><div class="muted">${esc(p.studyPeriod)}</div></div>
      <div class="gpa"><span>${esc(p.gpa)}</span> / ${esc(p.gpaMax)}<div class="label">GPA</div></div>
    </div>
    ${list(p.courses).length ? `<div class="label mt">RELEVANT COURSEWORK</div><div class="chips">${chips(p.courses)}</div>` : ''}
    ${stats ? `<div class="label mt">HIGHLIGHTS</div><div class="stats">${stats}</div>` : ''}
    ${partners ? `<div class="label mt">INSTITUTIONS, LABS &amp; PARTNERS</div><div class="partners">${partners}</div>` : ''}
  </section>`;
}

function skillsSection(s) {
  const skills = list(s.skills)
    .map(
      (k) => `<div class="card skill">
        <div class="row between"><div class="h4">${esc(k.name)}</div><div class="pct">${esc(k.level)}%</div></div>
        <div class="bar"><i style="width:${Math.max(0, Math.min(100, Number(k.level) || 0))}%"></i></div>
        <div class="muted">${esc(k.stack)}</div>
      </div>`
    )
    .join('');
  const axes = list(s.radarAxes)
    .map(
      (a) => `<div class="axis"><div class="row between"><span>${esc(a.label)}</span><b>${esc(a.value)}</b></div>
        <div class="bar thin"><i style="width:${Math.max(0, Math.min(100, Number(a.value) || 0))}%"></i></div></div>`
    )
    .join('');
  const tools = [...list(s.techMarqueeRow1), ...list(s.techMarqueeRow2)].map((t) => t.name);
  return `<section class="sec">
    ${sectionHead('02', 'Instruments & Capabilities', 'Technical Ecosystem')}
    <div class="skills">${skills}</div>
    ${axes ? `<div class="label mt">SKILL MATRIX</div><div class="axes">${axes}</div>` : ''}
    ${tools.length ? `<div class="label mt">TOOLS &amp; TECHNOLOGIES</div><div class="chips">${chips(tools)}</div>` : ''}
  </section>`;
}

function projectCard(p) {
  const d = p.details || {};
  const metrics = list(p.metrics)
    .map(
      (m) => `<div class="metric"><div class="m-v">${esc(m.val)}</div><div class="m-l">${esc(m.label)}</div><div class="m-s">${esc(m.sub)}</div></div>`
    )
    .join('');
  const workflow = list(d.workflow)
    .map(
      (w, i) => `<div class="step"><div class="step-n">${i + 1}</div><div><div class="step-t">${esc(w.title)}</div><div class="step-d">${esc(w.desc)}</div></div></div>`
    )
    .join('');
  const tech = d.techCategories || {};
  const techRows = [
    ['Languages', tech.languages],
    ['Libraries', tech.libraries],
    ['Methods', tech.methods]
  ]
    .filter(([, v]) => list(v).length)
    .map(([k, v]) => `<div class="tech-row"><span class="label">${k}</span><span>${esc(list(v).join(' · '))}</span></div>`)
    .join('');
  const links = [
    ['GitHub', p.githubUrl],
    ['Live', p.liveUrl],
    ['Report', p.reportUrl],
    ['Slides', p.pptUrl],
    ['Infographic', p.infographicUrl]
  ]
    .filter(([, u]) => absUrl(u))
    .map(([k, u]) => `<div class="plink"><span class="label">${k}</span>${link(u)}</div>`)
    .join('');
  return `<article class="card proj">
    <div class="proj-top">
      <div class="grow">
        ${p.context ? `<div class="label accent">${esc(p.context)}</div>` : ''}
        <h3>${esc(p.title)}</h3>
      </div>
      <div class="proj-meta"><span class="cat">${esc(CATEGORY_LABELS[p.category] || p.category || '')}</span>
      ${p.period ? `<div class="muted">${esc(p.period)}</div>` : ''}</div>
    </div>
    <p>${esc(p.desc)}</p>
    ${metrics ? `<div class="metrics">${metrics}</div>` : ''}
    ${d.overview ? `<div class="label mt-s">OVERVIEW</div><p class="small">${esc(d.overview)}</p>` : ''}
    ${workflow ? `<div class="label mt-s">WORKFLOW</div><div class="steps">${workflow}</div>` : ''}
    ${list(d.skills).length ? `<div class="label mt-s">SKILLS APPLIED</div><div class="chips">${chips(d.skills)}</div>` : ''}
    ${techRows ? `<div class="techs">${techRows}</div>` : ''}
    ${list(p.stack).length ? `<div class="label mt-s">STACK</div><div class="chips">${chips(p.stack)}</div>` : ''}
    ${links ? `<div class="plinks">${links}</div>` : ''}
  </article>`;
}

function projectsSection(s) {
  const items = list(s.projects);
  return `<section class="sec break">
    ${sectionHead('03', 'Applied Case Studies', 'Featured Projects & Models')}
    <p class="small muted">${items.length} projects covering forecasting, graph learning, NLP, computer vision, geospatial modelling and analytics.</p>
    ${items.map(projectCard).join('')}
  </section>`;
}

function experienceSection(s) {
  const items = list(s.experiences)
    .map(
      (e) => `<article class="card exp">
        <div class="proj-top">
          <div class="grow">
            <div class="label accent">${esc(e.cat)}${e.current ? ' · CURRENT' : ''}</div>
            <h3>${esc(e.role)}</h3>
            <div>${esc(e.org)}${e.location ? ` <span class="muted">· ${esc(e.location)}</span>` : ''}</div>
          </div>
          <div class="proj-meta"><div class="muted">${esc(e.period)}</div></div>
        </div>
        <p class="small">${esc(e.desc)}</p>
        ${list(e.tags).length ? `<div class="chips">${chips(e.tags)}</div>` : ''}
      </article>`
    )
    .join('');
  return `<section class="sec">${sectionHead('04', 'Work & Lab Experience', 'Experience')}${items}</section>`;
}

function highlightsSection(s) {
  const seen = new Set();
  const all = [...list(s.clips), ...list(s.bts)].filter((c) => {
    const key = `${c.year}|${c.title}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  if (!all.length) return '';
  const rows = all
    .map(
      (c) => `<div class="card hl"><div class="hl-y">${esc(c.year)}</div><div><div class="h4">${esc(c.title)}</div><div class="small muted">${esc(c.subtitle)}</div></div></div>`
    )
    .join('');
  return `<section class="sec">${sectionHead('05', 'Field Highlights', 'Highlights')}<div class="hls">${rows}</div></section>`;
}

function awardsSection(s) {
  const ach = list(s.achievements)
    .map(
      (a) => `<div class="card ach"><div class="row between"><div class="h4">${esc(a.title)}</div><div class="muted nowrap">${esc(a.year)}</div></div>
        <div class="accent-t">${esc(a.issuer)}</div>
        ${a.desc ? `<div class="small muted">${esc(a.desc)}</div>` : ''}</div>`
    )
    .join('');
  const certs = list(s.certifications)
    .map((c) => `<div class="card ach"><div class="h4">${esc(c.title)}</div><div class="accent-t">${esc(c.issuer)}</div></div>`)
    .join('');
  return `<section class="sec">${sectionHead('06', 'Awards & Certificates', 'Achievements')}
    <div class="label">NATIONAL &amp; INTERNATIONAL RECOGNITION</div><div class="two">${ach}</div>
    ${certs ? `<div class="label mt">CERTIFICATIONS</div><div class="two">${certs}</div>` : ''}
  </section>`;
}

function publicationSection(s) {
  const p = s.publication;
  if (!p) return '';
  return `<section class="sec keep">${sectionHead('07', 'Scientific Writing', 'Research Publication')}
    <article class="card pub">
      <div class="label accent">${esc(p.journal)}</div>
      <h3>${esc(p.title)}</h3>
      <div class="small muted">${esc(p.citation)}</div>
      <ul>${list(p.highlights).map((h) => `<li>${esc(h)}</li>`).join('')}</ul>
      ${absUrl(p.url) ? `<div class="plink"><span class="label">Paper</span>${link(p.url)}</div>` : ''}
    </article>
  </section>`;
}

function testimonialsSection(s) {
  const t = list(s.testimonials);
  if (!t.length) return '';
  const rows = t
    .map(
      (x) => `<blockquote class="card quote"><p>“${esc(x.text)}”</p><footer><b>${esc(x.name)}</b>${x.role ? ` · <span class="muted">${esc(x.role)}</span>` : ''}</footer></blockquote>`
    )
    .join('');
  return `<section class="sec">${sectionHead('08', 'Collaborator Notes', 'Testimonials')}<div class="two">${rows}</div></section>`;
}

function contactSection(s) {
  const p = s.profile || {};
  const rows = [
    ['Email', p.email, p.email ? `mailto:${p.email}` : ''],
    ['Phone / WhatsApp', p.phone, p.whatsappHref],
    ['LinkedIn', p.linkedin, p.linkedin],
    ['GitHub', p.github, p.github],
    ['Instagram', p.instagramHandle, p.instagram],
    ['Portfolio', p.portfolioUrl, p.portfolioUrl]
  ]
    .filter(([, v]) => v)
    .map(([k, v, h]) => `<div class="card contact"><div class="label">${esc(k.toUpperCase())}</div>${h ? link(h, v) : esc(v)}</div>`)
    .join('');
  return `<section class="sec keep">${sectionHead('09', 'Get in Touch', 'Contact')}<div class="two">${rows}</div>
    <p class="closing">The interactive version of this portfolio is available at ${link(p.portfolioUrl)}.</p>
  </section>`;
}

/* --------------------------------------------------------------------- cover */

function coverPage(s, qr) {
  const p = s.profile || {};
  return `<div class="cover">
    <div class="cover-top"><span>PORTFOLIO</span><span>${esc((p.portfolioUrl || '').replace(/^https?:\/\//, '').replace(/\/$/, ''))}</span></div>
    <div class="cover-mid">
      ${p.photo ? `<img class="cover-photo" src="${esc(p.photo)}" alt="" onerror="this.remove()">` : ''}
      <h1>${esc(p.name)}</h1>
      <div class="cover-role">${esc(p.roleEn)}</div>
      <div class="cover-uni">${esc(p.degree)} · ${esc(p.university)}</div>
      <div class="cover-facts">
        <span><b>${esc(p.gpa)}</b> / ${esc(p.gpaMax)} GPA</span>
        <span>${esc(p.studyPeriod)}</span>
        <span>${esc(p.location)}</span>
      </div>
    </div>
    <div class="cover-link">
      <div class="grow">
        <div class="cover-label">VIEW THE INTERACTIVE PORTFOLIO</div>
        <a class="cover-url" href="${esc(absUrl(p.portfolioUrl))}">${esc(p.portfolioUrl)}</a>
        <div class="cover-note">3D workbench, live project dashboards and the latest updates are on the website. The pages that follow contain the complete portfolio content.</div>
      </div>
      ${qr ? `<div class="cover-qr"><img src="${qr}" alt="QR code to portfolio"><span>SCAN TO OPEN</span></div>` : ''}
    </div>
    <div class="cover-bottom">
      <a href="mailto:${esc(p.email)}">${esc(p.email)}</a>
      <a href="${esc(absUrl(p.linkedin))}">LinkedIn</a>
      <a href="${esc(absUrl(p.github))}">GitHub</a>
    </div>
  </div>`;
}

/* ------------------------------------------------------------------- styling */

const CSS = `
@page { size: A4; margin: 0; }
* { box-sizing: border-box; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; font-family: 'Space Grotesk', 'Segoe UI', Arial, sans-serif; font-size: 9.6pt; line-height: 1.5; color: #1b2b40; background: #fff; }
a { color: #1558c0; text-decoration: none; word-break: break-all; }
h1, h2, h3, p, ul, blockquote { margin: 0; }
p { margin-bottom: 6px; }
ul { padding-left: 16px; margin: 6px 0; }
li { margin-bottom: 2px; }
.grow { flex: 1; min-width: 0; }
.row { display: flex; align-items: center; gap: 8px; }
.between { justify-content: space-between; align-items: baseline; }
.nowrap { white-space: nowrap; }
.muted { color: #5b6b80; }
.small { font-size: 8.8pt; }
.mt { margin-top: 12px; } .mt-s { margin-top: 8px; }
.label { font-family: 'JetBrains Mono', Consolas, monospace; font-size: 6.8pt; letter-spacing: .08em; text-transform: uppercase; color: #5b6b80; margin-bottom: 4px; }
.accent { color: #1558c0; } .accent-t { color: #1558c0; font-weight: 600; font-size: 9pt; }
.h4 { font-weight: 700; font-size: 10.2pt; color: #0b2239; line-height: 1.3; }

/* cover */
.cover { width: 210mm; height: 297mm; overflow: hidden; break-after: page; page-break-after: always; padding: 18mm 17mm; display: flex; flex-direction: column; justify-content: space-between; color: #fff; background: radial-gradient(900px 600px at 85% 8%, rgba(56,189,248,.28), transparent 60%), linear-gradient(160deg, #0b2239 0%, #123a73 62%, #1558c0 100%); }
.cover-top { display: flex; justify-content: space-between; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 8pt; letter-spacing: .16em; color: #9cc3f5; }
.cover-photo { width: 38mm; height: 38mm; border-radius: 50%; object-fit: cover; border: 1.2mm solid rgba(255,255,255,.85); margin-bottom: 8mm; background: #fff; }
.cover h1 { font-family: 'Instrument Serif', Georgia, serif; font-weight: 400; font-size: 44pt; line-height: 1.02; letter-spacing: -.01em; }
.cover-role { font-size: 15pt; margin-top: 4mm; color: #dbeafe; }
.cover-uni { font-size: 10.5pt; margin-top: 2mm; color: #9cc3f5; }
.cover-facts { display: flex; flex-wrap: wrap; gap: 3mm 6mm; margin-top: 8mm; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 8.5pt; color: #e0edff; }
.cover-facts b { font-size: 13pt; color: #fff; }
.cover-link { display: flex; align-items: center; gap: 8mm; padding: 8mm; border-radius: 5mm; background: rgba(255,255,255,.1); border: .3mm solid rgba(255,255,255,.3); }
.cover-label { font-family: 'JetBrains Mono', Consolas, monospace; font-size: 7.5pt; letter-spacing: .14em; color: #9cc3f5; margin-bottom: 3mm; }
.cover-url { display: block; font-family: 'JetBrains Mono', Consolas, monospace; font-weight: 700; font-size: 17pt; color: #fff; text-decoration: underline; text-underline-offset: 1.2mm; word-break: break-all; }
.cover-note { margin-top: 4mm; font-size: 8.8pt; color: #cfe1fb; max-width: 105mm; }
.cover-qr { background: #fff; padding: 3mm; border-radius: 3mm; text-align: center; }
.cover-qr img { display: block; width: 34mm; height: 34mm; }
.cover-qr span { display: block; margin-top: 1.5mm; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 6.5pt; letter-spacing: .12em; color: #0b2239; }
.cover-bottom { display: flex; gap: 8mm; font-size: 9pt; }
.cover-bottom a { color: #dbeafe; word-break: normal; }

/* body frame: spacer rows repeat on every printed page, giving real page margins */
table.frame { width: 100%; border-collapse: collapse; }
table.frame td { padding: 0; vertical-align: top; }
.sp { height: 15mm; }
td.body { padding: 0 16mm !important; }

.sec { margin-bottom: 14px; }
.sec.break { break-before: page; page-break-before: always; }
.sec-head { break-inside: avoid; page-break-inside: avoid; break-after: avoid; page-break-after: avoid; margin: 4px 0 10px; padding-bottom: 6px; border-bottom: 1.6px solid #1558c0; }
.kicker { font-family: 'JetBrains Mono', Consolas, monospace; font-size: 7pt; letter-spacing: .14em; color: #1558c0; text-transform: uppercase; }
.sec-head h2 { font-family: 'Instrument Serif', Georgia, serif; font-weight: 400; font-size: 23pt; line-height: 1.1; color: #0b2239; }
.lead { font-size: 10.6pt; color: #0b2239; }

.card { border: .6pt solid #cfdbec; border-radius: 6px; padding: 8px 10px; background: #fff; break-inside: avoid; page-break-inside: avoid; margin-bottom: 7px; }
.chips { display: flex; flex-wrap: wrap; gap: 3px 4px; margin: 3px 0; }
.chip { font-family: 'JetBrains Mono', Consolas, monospace; font-size: 7pt; padding: 1.5px 6px; border-radius: 999px; background: #eaf2ff; border: .5pt solid #c6dbfb; color: #14407d; }

.edu { display: flex; justify-content: space-between; align-items: center; gap: 10px; background: #f3f8ff; }
.gpa { text-align: right; font-size: 9pt; color: #5b6b80; }
.gpa span { font-size: 24pt; font-weight: 700; color: #1558c0; line-height: 1; }
.stats { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; }
.stat { border: .6pt solid #cfdbec; border-radius: 6px; padding: 7px 6px; text-align: center; break-inside: avoid; }
.stat-v { font-weight: 700; font-size: 14pt; color: #1558c0; line-height: 1.1; }
.stat-v small { font-size: 7pt; color: #5b6b80; font-weight: 500; margin-left: 2px; }
.stat-l { font-size: 7.4pt; color: #5b6b80; margin-top: 2px; line-height: 1.25; }
.partners { display: block; }
.partner { display: flex; gap: 10px; align-items: center; }
.plogo { width: 28px; height: 28px; object-fit: contain; flex-shrink: 0; }

.skills { display: grid; grid-template-columns: 1fr 1fr; gap: 0 8px; }
.pct { font-family: 'JetBrains Mono', Consolas, monospace; font-weight: 700; color: #1558c0; font-size: 9pt; }
.bar { height: 5px; border-radius: 99px; background: #e3ecf8; margin: 4px 0 5px; overflow: hidden; }
.bar i { display: block; height: 100%; background: linear-gradient(90deg, #1d6fe8, #0ea5e9); border-radius: 99px; }
.bar.thin { height: 4px; margin: 2px 0 0; }
.axes { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 14px; font-size: 8.8pt; }
.axis { break-inside: avoid; }

.proj-top { display: flex; gap: 10px; align-items: flex-start; }
.proj-meta { text-align: right; flex-shrink: 0; font-size: 8.4pt; }
.cat { display: inline-block; font-family: 'JetBrains Mono', Consolas, monospace; font-size: 6.8pt; padding: 1.5px 7px; border-radius: 999px; background: #0b2239; color: #fff; margin-bottom: 2px; }
.proj h3, .exp h3, .pub h3 { font-size: 11.6pt; line-height: 1.28; color: #0b2239; margin: 1px 0 4px; }
.proj { padding: 10px 12px; break-inside: auto; page-break-inside: auto; }
.exp, .pub { break-inside: auto; page-break-inside: auto; }
.proj-top, .label { break-after: avoid; page-break-after: avoid; }
.sec.keep { break-inside: avoid; page-break-inside: avoid; }
.metrics, .steps, .techs, .plinks, .chips, .metric { break-inside: avoid; page-break-inside: avoid; }
p, li { orphans: 3; widows: 3; }
.metrics { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin: 6px 0; }
.metric { background: #f3f8ff; border-radius: 5px; padding: 6px 7px; }
.m-v { font-weight: 700; font-size: 12.5pt; color: #1558c0; line-height: 1.1; word-break: break-word; }
.m-l { font-family: 'JetBrains Mono', Consolas, monospace; font-size: 6pt; letter-spacing: .05em; text-transform: uppercase; color: #0b2239; margin-top: 2px; line-height: 1.25; }
.m-s { font-size: 7.2pt; color: #5b6b80; margin-top: 1px; line-height: 1.25; }
.steps { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 5px; }
.step { display: flex; gap: 5px; border: .5pt solid #dbe6f4; border-radius: 5px; padding: 5px; break-inside: avoid; }
.step-n { flex: 0 0 15px; height: 15px; border-radius: 50%; background: #1558c0; color: #fff; font-size: 7pt; font-weight: 700; text-align: center; line-height: 15px; }
.step-t { font-weight: 700; font-size: 8pt; color: #0b2239; line-height: 1.25; }
.step-d { font-size: 7.4pt; color: #5b6b80; line-height: 1.3; }
.techs { margin-top: 5px; font-size: 8.4pt; }
.tech-row { display: flex; gap: 8px; } .tech-row .label { flex: 0 0 52px; margin: 2px 0 0; }
.plinks { margin-top: 6px; border-top: .5pt dashed #cfdbec; padding-top: 5px; font-size: 8pt; }
.plink { display: flex; gap: 8px; } .plink .label { flex: 0 0 52px; margin: 2px 0 0; }

.hls, .two { display: grid; grid-template-columns: 1fr 1fr; gap: 0 8px; }
.hl { display: flex; gap: 8px; align-items: flex-start; }
.hl-y { font-family: 'JetBrains Mono', Consolas, monospace; font-weight: 700; color: #fff; background: #1558c0; border-radius: 4px; padding: 1px 6px; font-size: 8pt; }
.pub ul { font-size: 9pt; }
.quote p { font-style: italic; font-size: 9pt; margin-bottom: 4px; }
.quote footer { font-size: 8.4pt; }
.contact { font-size: 9pt; }
.closing { margin-top: 10px; font-size: 9pt; color: #5b6b80; }
`;

export function buildDocument(state, qr) {
  const body = [
    profileSection(state),
    skillsSection(state),
    projectsSection(state),
    experienceSection(state),
    highlightsSection(state),
    awardsSection(state),
    publicationSection(state),
    testimonialsSection(state),
    contactSection(state)
  ].join('');
  const title = `${state.profile?.name || 'Portfolio'} - Portfolio`.replace(/\s+/g, '-');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<title>${esc(title)}</title>
<base href="${esc(document.baseURI)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>${CSS}</style></head><body>
${coverPage(state, qr)}
<table class="frame"><thead><tr><td><div class="sp"></div></td></tr></thead>
<tbody><tr><td class="body">${body}</td></tr></tbody>
<tfoot><tr><td><div class="sp"></div></td></tr></tfoot></table>
</body></html>`;
}

/* ------------------------------------------------------------------ printing */

function waitForAssets(doc, win) {
  const imgs = Array.from(doc.images).map(
    (img) => (img.complete ? Promise.resolve() : new Promise((r) => { img.onload = r; img.onerror = r; }))
  );
  const fonts = doc.fonts?.ready ? doc.fonts.ready.catch(() => {}) : Promise.resolve();
  const cap = new Promise((r) => win.setTimeout(r, 6000));
  return Promise.race([Promise.all([...imgs, fonts]), cap]);
}

export function initPortfolioPdf({ getState, showToast }) {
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
    window.setTimeout(done, 180000);
    waitForAssets(win.document, win).then(() => {
      win.setTimeout(() => {
        try {
          win.focus();
          win.print();
        } catch (err) {
          toast('Could not open the print dialog. Please try again.');
          done();
        }
      }, 250);
    });
  }

  function generate() {
    if (busy) return;
    const state = getState?.();
    if (!state) return;
    busy = true;
    toast('Preparing PDF… choose “Save as PDF” in the print dialog');

    const qr = makeQr(state.profile?.portfolioUrl);
    const html = buildDocument(state, qr);
    const fileTitle = `${(state.profile?.name || 'Portfolio').replace(/\s+/g, '-')}-Portfolio`;
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

    // iOS Safari prints the whole page when asked to print an iframe, so use a real tab there.
    if (isIOS) {
      const w = window.open('', '_blank');
      if (w) {
        w.document.open();
        w.document.write(html);
        w.document.close();
        w.addEventListener('load', () => printWindow(w, () => {}, fileTitle));
        window.setTimeout(() => { if (busy && w.document.readyState === 'complete') printWindow(w, () => {}, fileTitle); }, 1200);
        return;
      }
    }

    const frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0;pointer-events:none;';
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
