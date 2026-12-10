const localAsset = path => new URL(path, import.meta.url).href;
const all = (root, selector) => Array.from(root.querySelectorAll(selector));

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function grid(items, columns = 3, extra = '') {
  const box = element('div', 'pdf-grid ' + extra);
  box.style.setProperty('--columns', columns);
  box.append(...items);
  return box;
}

function copy(node) {
  const result = document.importNode(node, true);
  for (const child of [result, ...result.querySelectorAll('*')]) {
    for (const attr of Array.from(child.attributes)) {
      if (/^on/i.test(attr.name)) child.removeAttribute(attr.name);
    }
    for (const prop of ['transform', 'opacity', 'translate', 'scale', 'rotate', 'clip-path', 'visibility']) {
      child.style?.removeProperty(prop);
    }
    child.removeAttribute('inert');
    if (child.dataset.targetW) child.style.width = child.dataset.targetW;
    child.classList.remove('is-offscreen');
    if (child.tagName === 'IMG') child.loading = 'eager';
  }
  result.querySelectorAll('script, iframe, .admin-only-btn, [data-admin-edit]').forEach(el => el.remove());
  return result;
}

function groups(items, count) {
  const result = [];
  for (let i = 0; i < items.length; i += count) result.push(items.slice(i, i + count));
  return result;
}

function link(label, url, className = 'btn btn-primary btn-sm') {
  const node = element('a', className, label);
  node.href = url;
  return node;
}

function svg(tag, attrs) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  return node;
}

function radar(axes) {
  const chart = svg('svg', { viewBox: '-145 -118 290 236', role: 'img', 'aria-label': 'Skill matrix' });
  if (axes.length < 3) return chart;
  const point = (i, r) => {
    const angle = 2 * Math.PI * i / axes.length - Math.PI / 2;
    return [Math.cos(angle) * r, Math.sin(angle) * r];
  };
  function polygon(values, fill, stroke) {
    chart.append(svg('polygon', {points: values.map((v, i) => point(i, v).join(',')).join(' '), fill, stroke}));
  }
  for (const radius of [17,34,51,68,85]) polygon(axes.map(() => radius), 'none', '#bfd0df');
  const values = axes.map(a => Math.max(0, Math.min(1, (Number(a.value) - 50) / 50)) * 85);
  axes.forEach((a, i) => {
    const [x,y] = point(i,85);
    chart.append(svg('line', { x1: 0, y1: 0, x2: x, y2: y, stroke: '#c0d0e0', 'stroke-dasharray': '3 3' }));
    const [tx,ty] = point(i,100);
    const label = svg('text', {x: tx, y: ty, 'text-anchor': 'middle', 'font-size': 9, fill: '#435c78'});
    label.textContent = a.label;
    chart.append(label);
  });
  polygon(values, 'rgba(29,111,232,.18)', '#1d6fe8');
  values.forEach((v,i) => {
    const [cx,cy] = point(i,v);
    chart.append(svg('circle', {cx, cy, r: 3, fill: 'white', stroke: '#1d6fe8'}));
  });
  return chart;
}

function graph(nodes, links, colors) {
  const chart = svg('svg', {viewBox: '0 0 1200 290', role: 'img', 'aria-label': 'Skills, projects, experience and tools'});
  const positions = new Map();
  for (const [row, group] of ['experience', 'skill', 'project', 'tool'].entries()) {
    const items = nodes.filter(n => n.group === group);
    items.forEach((node, i) => positions.set(node.id, [(i + .5) * 1200 / items.length, 22 + 72 * row]));
  }
  for (const [a,b] of links) {
    const [x1,y1] = positions.get(a);
    const [x2,y2] = positions.get(b);
    chart.append(svg('line', {x1,y1,x2,y2,stroke: '#537296','stroke-width': 1.5}));
  }
  for (const n of nodes) {
    const [cx,cy] = positions.get(n.id);
    chart.append(svg('circle', {cx,cy,r: 8,fill: colors[n.group],stroke:'white','stroke-width':2}));
    const label = svg('text', {x:cx,y:cy+24,'text-anchor':'middle',fill:'white',stroke:'#102442','stroke-width':4,'paint-order':'stroke','font-size':14});
    label.textContent = n.label;
    chart.append(label);
  }
  return chart;
}

function qrImage(source, url) {
  const Qr = source.defaultView.QRCode;
  let path = '';
  let size;
  if (Qr) {
    const qr = new Qr(source.createElement('div'), {text: url, width: 128, height: 128});
    const matrix = qr._oQRCode;
    size = matrix.getModuleCount();
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (matrix.isDark(y, x)) path += 'M' + x + ' ' + y + 'h1v1h-1z';
      }
    }
  } else if (url === 'https://dapp-eng.github.io/') {
    size = FALLBACK_QR.length;
    FALLBACK_QR.forEach((row,y) => Array.from(row).forEach((bit,x) => {
      if (bit === '1') path += 'M' + x + ' ' + y + 'h1v1h-1z';
    }));
  } else {
    throw new Error('The QR encoder could not load. Refresh the portfolio and retry.');
  }
  const image = svg('svg', {viewBox: '-4 -4 ' + (size+8) + ' ' + (size+8), role:'img', 'aria-label':'Portfolio QR code', class:'pdf-qr', 'shape-rendering':'crispEdges'});
  image.append(svg('rect', {x:-4,y:-4,width:size+8,height:size+8,fill:'white'}), svg('path',{d:path,fill:'#0b2239'}));
  return image;
}

async function preparePrintSource(live, state, symbols) {
  const response = await fetch(live.location.href.split('#')[0], { cache: 'no-cache' });
  if (!response.ok) throw new Error('Could not load the portfolio layout. Please retry.');
  const template = document.createElement('template');
  template.innerHTML = await response.text();
  const source = element('div');
  source.hidden = true;
  const sections = all(template.content, 'main > section[id]');
  const nav = template.content.querySelector('.top-nav-shell');
  if (!nav || !sections.length) throw new Error('The portfolio layout could not be read.');
  source.append(copy(nav), ...sections.map(copy));
  document.body.append(source);

  const { I18N } = await import('./i18n.js?v=91024');
  const renderer = await import('./renderers.js?v=91024');
  const { setPageText } = await import('./pageText.js?v=91024');
  Object.assign(I18N.en, state.ui);
  renderer.renderStaticTranslations('en');
  renderer.renderHero(state, 'en');
  renderer.renderAboutAndPartners(state, 'en');
  const printPills = items => items.map(item => ({ ...item, icon: symbols.logos.get(item.icon) || item.icon }));
  renderer.renderSkillsAndMarquee({
    ...state,
    techMarqueeRow1: printPills(state.techMarqueeRow1),
    techMarqueeRow2: printPills(state.techMarqueeRow2)
  });
  renderer.renderExperienceTimeline(state, null, 'en');
  const wall = source.querySelector('#bts-photo-grid');
  wall.removeAttribute('id');
  renderer.renderCertificatesAndPub(state, null, 'en');
  wall.id = 'bts-photo-grid';
  if (state.projects.length) renderer.renderProjects(state, 'all', '', null, null, 'en', true);
  setPageText(state.pageText);

  const grid = source.querySelector('#other-gh-grid');
  const current = all(live, '#other-gh-grid a.gh-repo-card');
  if (current.length) {
    grid.replaceChildren(...current.map(copy));
  } else {
    const { loadGitHubOtherProjects } = await import('../systems/githubLoader.js?v=91024');
    await loadGitHubOtherProjects(state.profile.githubUser, 'en');
  }
  return source;
}

async function loadPrintSymbols() {
  const response = await fetch(localAsset('../../assets/images/portfolio-symbols.svg'));
  if (!response.ok) throw new Error('Could not load the print icons. Please retry.');
  const asset = new DOMParser().parseFromString(await response.text(), 'image/svg+xml');
  const icons = new Map(all(asset, 'symbol[id]').map(symbol => [symbol.id, symbol]));
  if (!icons.size) throw new Error('The print icons could not be read.');
  function illustration(symbol) {
    const image = svg('svg', {viewBox: symbol.getAttribute('viewBox') || '0 0 24 24', 'aria-hidden': 'true'});
    image.append(...Array.from(symbol.children, node => document.importNode(node, true)));
    return image;
  }
  const logos = new Map();
  for (const symbol of all(asset, 'symbol[data-url]')) {
    const vector = illustration(symbol);
    for (const key of ['fill','stroke','style']) {
      if (symbol.hasAttribute(key)) vector.setAttribute(key, symbol.getAttribute(key));
    }
    const markup = new XMLSerializer().serializeToString(vector);
    logos.set(symbol.dataset.url, 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(markup));
  }
  return { icons, logos, illustration };
}

function installSymbols(stage, symbols) {
  for (const icon of all(stage, 'i[class*="fa-"]')) {
    const family = ['brands', 'regular', 'solid'].find(value => icon.classList.contains('fa-' + value)) || 'solid';
    const names = Array.from(icon.classList).filter(name => name.startsWith('fa-') && name !== 'fa-' + family);
    const name = names[0]?.slice(3);
    const symbol = symbols.icons.get(family + '-' + name) || symbols.icons.get('solid-' + name) || symbols.icons.get('solid-circle-info');
    icon.classList.add('pdf-icon');
    icon.setAttribute('aria-hidden', 'true');
    icon.replaceChildren(symbols.illustration(symbol));
  }
}

function projectMedia(item, fallbackType, createFlatAnimationSVG) {
  if (item.docImage) {
    const image = element('img');
    image.src = item.docImage;
    image.alt = item.title || '';
    return image;
  }
  const holder = element('div');
  holder.innerHTML = createFlatAnimationSVG(item.animType || fallbackType);
  return holder.firstElementChild;
}

export async function composePortfolio(live, state) {
  const symbols = await loadPrintSymbols();
  const source = await preparePrintSource(live, state, symbols);
  const read = selector => copy(source.querySelector(selector));
  const list = selector => all(source, selector).map(copy);
  const { createFlatAnimationSVG } = await import('../systems/flatIllustrations.js');
  const { createKnowledgeGraphData } = await import('../systems/knowledgeGraph.js?edition=print2');
  const { colors, nodes, links } = createKnowledgeGraphData();
  const url = new URL(state.profile.portfolioUrl).href;
  const qr = qrImage(live, url);
  const stage = element('main', 'pdf-deck');
  document.body.append(stage);

  function page(section, children, withHeading = true) {
    const slide = element('section', source.querySelector('#' + section).className + ' pdf-slide');
    slide.classList.remove('is-offscreen', 'cursor-lit');
    slide.dataset.section = section;
    const content = element('div', 'container pdf-content');
    if (withHeading) content.append(read('#' + section + ' .section-header'));
    content.append(...children);
    slide.append(content);
    stage.append(slide);
    return slide;
  }

  const cover = read('#home');
  cover.classList.add('pdf-slide');
  const photo = element('img', 'pdf-workbench');
  photo.src = localAsset('../../assets/images/workbench-morning.webp');
  photo.alt = 'Daffa’s data science workbench';
  cover.querySelector('#workbench-canvas-wrap').replaceChildren(photo);
  const nav = read('.top-nav-shell');
  nav.querySelectorAll('button').forEach(el => el.remove());
  cover.prepend(nav);
  const cta = link('', url, 'btn btn-primary pdf-cover-link');
  const ctaText = element('span');
  ctaText.append(element('strong', '', 'Open interactive portfolio'), element('small', 'mono', new URL(url).host));
  cta.append(qr.cloneNode(true), ctaText);
  cover.querySelector('.hero-cta-bar').replaceChildren(cta);
  stage.append(cover);

  const about = read('.about-top-grid');
  const badgeBack = about.querySelector('.badge-back');
  badgeBack.remove();
  about.querySelector('.badge-flipper').classList.remove('flipped');
  page('about', [about]);
  const partners = read('.partners-bento-wrap');
  page('about', [read('[data-i18n="partnersTitle"]'), partners], false);

  const pills = list('.marquee-track .tech-pill-card');
  const skills = read('#skills-grid-cards');
  skills.classList.remove('hidden');
  const matrix = read('#radar-wrap-card');
  matrix.classList.add('active');
  matrix.querySelector('.radar-stage').replaceChildren(radar(state.radarAxes || []));
  const uniquePills = Array.from(new Map(pills.map(n => [n.textContent.trim(), n])).values());
  const tools = element('div', 'pdf-pills');
  tools.append(...uniquePills);
  page('skills', [tools, skills, matrix]);

  const network = read('#knowledge-graph');
  network.querySelector('.kg-filter-row').remove();
  network.querySelector('.kg-canvas-box').replaceChildren(graph(nodes, links, colors));
  const descriptions = Object.keys(colors).map(group => {
    const column = element('div', 'pdf-graph-list');
    for (const n of nodes.filter(n => n.group === group)) {
      const item = element('p');
      item.append(element('strong', '', n.label), element('span', '', n.desc));
      column.append(item);
    }
    return column;
  });
  network.append(grid(descriptions,4));
  page('skills', [network], false);

  const cards = list('#projects-kpi-grid .proj-kpi-card');
  for (const [i, card] of cards.entries()) {
    const project = state.projects[i];
    card.classList.add('expanded');
    card.querySelector('[inert]')?.removeAttribute('inert');
    const actions = card.querySelector('.proj-action-row');
    for (const [key,label] of [['infographicUrl','Infographic'],['pptUrl','Presentation'],['reportUrl','Report']]) {
      if (project[key]) actions.append(link(label, project[key], 'btn btn-secondary btn-sm'));
    }
    if (project.docImage) {
      const thumb = card.querySelector('.proj-thumb-box');
      const full = link('', project.docImage, 'pdf-proof');
      full.append(...thumb.childNodes);
      thumb.append(full);
    }
    const desc = element('p', 'pdf-project-desc', project.desc);
    card.querySelector('.proj-overview-block').prepend(desc);
  }
  for (const group of groups(cards, 3)) page('projects', [grid(group,3,'pdf-projects')]);


  const highlights = state.clips.map(item => {
    const card = element('article', 'hl-card');
    const face = element('div', 'hl-face');
    const photo = element('div', 'hl-photo');
    photo.append(projectMedia(item, 'award', createFlatAnimationSVG), element('span', 'hl-year', item.year));
    face.append(photo, element('h3', '', item.title), element('p', '', item.subtitle));
    card.append(face);
    return card;
  });
  for (const group of groups(highlights, 8)) page('clips', [grid(group,4,'pdf-highlights')]);

  const experiences = list('#experience-timeline .timeline-card');
  const milestones = experiences.map((card, index) => {
    const milestone = element('li', 'pdf-milestone');
    const date = card.querySelector('.timeline-date');
    const marker = element('span', 'pdf-milestone-marker', String(index + 1).padStart(2, '0'));
    const role = element('div', 'pdf-milestone-role');
    role.append(card.querySelector('.timeline-cat-pill'), card.querySelector('h3'), card.querySelector('.timeline-org'));
    const details = card.querySelector('.timeline-extra');
    const proof = state.experiences[index].docImage;
    if (proof) details.append(link('View proof', proof, 'pdf-proof-link'));
    card.classList.add('open');
    card.replaceChildren(role, details);
    milestone.append(date, marker, card);
    return milestone;
  });
  for (const batch of groups(milestones, 5)) {
    const flow = element('ol', 'pdf-timeline');
    flow.append(...batch);
    page('experience', [flow]);
  }

  const certs = new Map(list('.cert-wall-card').map(card => [card.dataset.certId, card]));
  function credentials(items) {
    return items.map(item => {
      const card = certs.get(item.id);
      if (!card) return null;
      const description = item.desc || 'Verified technical credential issued by ' + item.issuer + '.';
      card.append(element('p', 'pdf-credential-desc', description));
      if (item.docImage) {
        const media = card.querySelector('.cert-wall-media');
        const full = link('',item.docImage,'pdf-proof');
        full.append(...media.childNodes);
        media.append(full);
      }
      return card;
    }).filter(Boolean);
  }
  for (const group of groups(credentials(state.achievements), 12)) page('achievements', [grid(group,4,'pdf-awards')]);
  const bts = read('#bts-gallery-block');
  const polaroids = (state.bts || state.clips.slice(0,4)).map(item => {
    const card = element('div', 'pl-item');
    const figure = element('figure', 'pl-photo');
    const media = element('div', 'pl-media');
    media.append(projectMedia(item, 'award', createFlatAnimationSVG));
    figure.append(media, element('figcaption', '', item.title + ' · ' + item.subtitle));
    const peg = element('span', 'pl-peg');
    peg.append(element('b'), element('b'), element('i'));
    card.append(figure, peg);
    return card;
  });
  bts.querySelector('.pl-wall').replaceChildren(grid(polaroids,4,'pdf-polaroids'));
  const batches = groups(credentials(state.certifications), 8);
  if (!batches.length && polaroids.length) batches.push([]);
  batches.forEach((batch,i) => {
    const content = [grid(batch, Math.min(5,batch.length) || 1, 'pdf-awards')];
    if (i === batches.length - 1) content.push(bts);
    page('achievements', content);
  });

  const repositories = read('#other-projects');
  repositories.querySelectorAll('.gh-repo-skeleton').forEach(el => el.remove());
  repositories.classList.add('section-slate');
  page('publications',[read('#publication-card'), repositories]);

  const notes = state.testimonials || [];
  if (notes.length) {
    const colors = ['yellow','sky','mint','peach'];
    const pins = ['', 'pin-blue', 'pin-green', 'pin-amber'];
    const noteCards = notes.map((item,i) => {
      const card = element('article', 'sticky-note-card');
      const footer = element('div', 'sticky-note-footer');
      const byline = element('div');
      byline.append(element('strong'), element('span', 'mono'));
      footer.append(element('div', 'sticky-avatar'), byline);
      card.append(element('span', 'sticky-pin'), element('p', 'sticky-note-quote'), footer);
      card.className = 'sticky-note-card note-' + colors[i % 4];
      card.querySelector('.sticky-pin').className = 'sticky-pin ' + pins[i % 4];
      card.querySelector('.sticky-note-quote').textContent = '“' + item.text + '”';
      card.querySelector('.sticky-avatar').textContent = item.initials || item.name.slice(0,2);
      card.querySelector('.sticky-note-footer strong').textContent = item.name;
      card.querySelector('.sticky-note-footer .mono').textContent = item.role;
      return card;
    });
    for (const group of groups(noteCards, 12)) page('testimonials', [grid(group, 4, 'pdf-notes')]);
  }

  const contacts = read('.contact-info-stack');
  contacts.querySelector('[data-pdf-download]')?.remove();
  contacts.querySelector('#contact-qr-box').replaceChildren(qr.cloneNode(true));
  badgeBack.querySelector('#lanyard-qr-box').replaceChildren(qr.cloneNode(true));
  const contactGrid = element('div', 'pdf-contact');
  contactGrid.append(contacts, badgeBack);
  page('contact',[contactGrid]);

  stage.querySelectorAll('button:not(.pull-switch-knob), .id-flip-hint, .bts-sub-badge, canvas, .mobile-menu-btn, .timeline-star-dock').forEach(el => el.remove());
  for (const n of stage.querySelectorAll('[data-count-val]')) {
    const suffix = n.querySelector('.stat-accent')?.cloneNode(true);
    n.textContent = n.dataset.countVal;
    if (suffix) n.append(suffix);
  }
  const slides = all(stage, '.pdf-slide');
  slides.slice(1).forEach((slide,i) => {
    slide.append(element('span', 'pdf-folio', (i + 2) + ' / ' + slides.length));
  });
  source.remove();
  installSymbols(stage, symbols);
  for (const a of stage.querySelectorAll('a[href]')) {
    const href = a.getAttribute('href');
    if (!href || href === '#') a.removeAttribute('href');
    else if (!/^(?:https?:|mailto:|tel:)/i.test(href)) a.href = new URL(href, url).href;
    a.removeAttribute('download');
  }
}

const FALLBACK_QR = [
  '111111100110000101011101101111111',
  '100000101001011111001110101000001',
  '101110100000000100100110001011101',
  '101110100111000001100000001011101',
  '101110100110000001101100001011101',
  '100000101111110110101111101000001',
  '111111101010101010101010101111111',
  '000000001010010001000110100000000',
  '000011110001010100010111101100010',
  '000101011100110000010001100101110',
  '001100100100111011101111000110110',
  '111001000000000010011100000010000',
  '000010100100100011011000111100001',
  '111010011110111100000111010001010',
  '000011101010101011011001101010110',
  '011001011001101000010101100111011',
  '100010101010110101000100001010110',
  '110000011001110001110001100100010',
  '101001110110111100111001111111000',
  '111001000001000100100100001010011',
  '110101101010011001101100000111000',
  '101011010011111011001100111100110',
  '001111101001100011100111100110010',
  '001110011101010100000101000110001',
  '111110101101110010110110111111000',
  '000000001000101011111100100010010',
  '111111101111001000000000101010010',
  '100000101100011010101010100010011',
  '101110101001000110111010111111000',
  '101110100111010110111101101111001',
  '101110100010110101111000011011100',
  '100000100010000110001101111110100',
  '111111100000110110010111101100101'
];

function loadStyle(doc, href, required) {
  return new Promise((resolve,reject) => {
    const sheet = doc.createElement('link');
    sheet.rel = 'stylesheet';
    sheet.href = href;
    const missed = () => required ? reject(new Error('A portfolio stylesheet could not load.')) : resolve();
    const timer = setTimeout(missed, 15000);
    sheet.onload = () => { clearTimeout(timer); resolve(); };
    sheet.onerror = () => { clearTimeout(timer); missed(); };
    doc.head.append(sheet);
  });
}

async function sizePrintPhotos(doc) {
  const photos = all(doc, '.proj-thumb-box img, .hl-photo img, .pl-media img, .cert-wall-media img, .partner-photo-card img, #lanyard-front-photo');
  for (const photo of photos) {
    if (!photo.naturalWidth || new URL(photo.src).origin !== location.origin) continue;
    const scale = Math.min(1, (Math.max(photo.clientWidth, photo.clientHeight, 100) * 1.55) / Math.max(photo.naturalWidth, photo.naturalHeight));
    const bitmap = doc.createElement('canvas');
    bitmap.width = Math.max(1, Math.round(photo.naturalWidth * scale));
    bitmap.height = Math.max(1, Math.round(photo.naturalHeight * scale));
    const brush = bitmap.getContext('2d', {alpha: false});
    if (!brush) continue;
    brush.fillStyle = '#fff';
    brush.fillRect(0, 0, bitmap.width, bitmap.height);
    brush.drawImage(photo, 0, 0, bitmap.width, bitmap.height);
    const url = bitmap.toDataURL('image/jpeg', 0.86);
    photo.removeAttribute('srcset');
    photo.src = url;
    await photo.decode();
  }
}

async function readyAssets(doc) {
  for (const img of doc.images) img.loading = 'eager';
  await Promise.all(Array.from(doc.images, async image => {
    try {
      await image.decode();
    } catch {
      if (image.closest('.tech-pill-card')) {
        const mark = doc.createElement('span');
        mark.className = 'pdf-tech-mark';
        mark.textContent = image.alt.trim().slice(0,2).toUpperCase();
        image.replaceWith(mark);
      } else {
        throw new Error('Could not load ' + (image.alt || 'a portfolio image') + '. Please retry.');
      }
    }
  }));
  doc.body.getBoundingClientRect();
  await doc.fonts.ready;
  if (!doc.querySelector('.pdf-workbench')?.naturalWidth) throw new Error('The workbench illustration could not load.');
}

function fitPages(doc) {
  for (const content of doc.querySelectorAll('.pdf-content')) {
    const slide = content.parentElement;
    const maxHeight = slide.clientHeight - 56;
    let factor = 1;
    content.style.zoom = 1;
    while (content.getBoundingClientRect().height > maxHeight && factor > .35) {
      factor -= .015;
      content.style.zoom = factor;
    }
  }
}

export function initPortfolioPdf({ getState, showToast }) {
  let active = null;

  async function generate() {
    if (active) return;
    const state = structuredClone(getState());
    if (!state) return;
    const trigger = document.activeElement;
    const dialog = element('dialog');
    active = dialog;
    dialog.setAttribute('aria-label', 'Portfolio PDF preview');
    dialog.style.cssText = 'position:fixed;inset:0;width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#102442;color:white;overflow:hidden';
    const bar = element('div');
    bar.style.cssText = 'display:flex;align-items:center;gap:12px;height:52px;padding:0 18px;font:600 14px system-ui,sans-serif;background:#0b192e';
    const status = element('span', '', 'Preparing portfolio…');
    status.style.marginRight = 'auto';
    status.setAttribute('role', 'status');
    const save = element('button', '', 'Save as PDF');
    const close = element('button', '', 'Close');
    for (const button of [save, close]) {
      button.type = 'button';
      button.style.cssText = 'border:1px solid #6489b5;border-radius:20px;padding:6px 16px;background:#142f54;color:white;cursor:pointer;font:inherit';
    }
    save.style.background = '#1d6fe8';
    save.disabled = true;
    bar.append(status, save, close);
    const frame = element('iframe');
    frame.title = 'Portfolio PDF pages';
    frame.style.cssText = 'display:block;width:1440px;border:0;transform-origin:top left;background:#f6f9fd';
    dialog.append(bar);
    document.body.append(dialog);
    dialog.showModal();

    function resize() {
      const scale = dialog.clientWidth / 1440;
      if (scale <= 0) return;
      frame.style.height = Math.max(1, (dialog.clientHeight - bar.offsetHeight) / scale) + 'px';
      frame.style.transform = 'scale(' + scale + ')';
    }
    const observer = new ResizeObserver(resize);
    observer.observe(dialog);
    close.onclick = () => dialog.close();
    dialog.addEventListener('close', () => {
      observer.disconnect();
      dialog.remove();
      if (active === dialog) active = null;
      trigger?.focus?.({preventScroll:true});
    }, {once:true});

    try {
      const loaded = new Promise(resolve => frame.addEventListener('load', resolve, {once:true}));
      frame.srcdoc = '<!doctype html><html lang="en" data-time-theme="morning" data-brightness="light"><head><meta charset="utf-8"></head><body></body></html>';
      dialog.append(frame);
      resize();
      await loaded;
      if (!dialog.open) return;
      const win = frame.contentWindow;
      const doc = win.document;
      const title = state.profile.name + ' - Portfolio';
      doc.title = title;
      const base = doc.createElement('base');
      base.href = document.baseURI;
      doc.head.prepend(base);
      const styles = all(document.head, 'link[rel="stylesheet"]')
        .map(el => el.href)
        .filter(href => new URL(href).origin === location.origin && !new URL(href).pathname.endsWith('/css/responsive.css'));
      styles.push(localAsset('../../css/portfolio-print.css'));
      const cssReady = Promise.all(styles.map(href => loadStyle(doc, href, new URL(href).origin === location.origin)));
      const ready = new Promise((resolve,reject) => {
        win.preparePortfolioPages = resolve;
        const script = doc.createElement('script');
        script.type = 'module';
        script.textContent = 'import { composePortfolio } from ' + JSON.stringify(import.meta.url) + '; window.preparePortfolioPages(composePortfolio);';
        script.onerror = () => reject(new Error('The print module could not load.'));
        doc.head.append(script);
      });
      const [compose] = await Promise.all([ready, cssReady]);
      if (!dialog.open) return;
      await compose(document, state);
      await readyAssets(doc);
      if (!dialog.open) return;
      fitPages(doc);
      await sizePrintPhotos(doc);
      if (!dialog.open) return;
      fitPages(doc);
      save.disabled = false;
      status.textContent = doc.querySelectorAll('.pdf-slide').length + ' pages';
      save.onclick = () => {
        win.focus();
        win.print();
      };
      showToast?.('Portfolio ready. Choose Save as PDF.');
      save.click();
    } catch (error) {
      if (dialog.open) status.textContent = error.message || 'Please refresh the portfolio and retry.';
    }
  }

  document.addEventListener('click', event => {
    if (!event.target.closest?.('[data-pdf-download]')) return;
    event.preventDefault();
    generate();
  });
  return {generate};
}
