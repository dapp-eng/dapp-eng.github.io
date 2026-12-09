import { savePortfolioState, resetPortfolioState } from '../data/defaultState.js?v=91024';
import { listPageText, setPageText } from './pageText.js?v=91024';
import { mountPublisher, publishNow, autoPublishReady } from './publisher.js?v=91024';
import { mountEditor, readImage } from './adminEditor.js?v=91024';
import { I18N } from './i18n.js?v=91024';
import { resolveProjectDetails } from '../data/projectDetails.js?v=91024';

const PASSCODE_SHA256 = '3fb0d6f69044fc3507a59e868fc60ce07124c55c0179646ebc26122167603fd8';

async function verifyPasscode(input) {
  if (window.crypto && window.crypto.subtle) {
    try {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
      const hex = Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      return hex === PASSCODE_SHA256;
    } catch {
      return false;
    }
  }
  return false;
}

const TAB_NAMES = {
  projects: 'Projects', clips: 'Highlights', bts: 'Behind the Scenes', experiences: 'Experience', achievements: 'Awards',
  certifications: 'Certificates', skills: 'Skills', radarAxes: 'Skill matrix', highlightStats: 'Statistik',
  partners: 'Partners', techMarqueeRow1: 'Tools baris 1', techMarqueeRow2: 'Tools baris 2',
  publication: 'Publication', profile: 'Profile', ui: 'Judul & tombol', pageText: 'Teks halaman', testimonials: 'Notes'
};

function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const addLabel = (tab) => (tab === 'bts' ? 'BTS PHOTO' : tab.slice(0, -1).toUpperCase());

function escAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function initSecretAdmin(getState, setState, onRerender, showToast) {
  const loginModal = document.getElementById('admin-login-modal');
  const adminModal = document.getElementById('admin-panel-modal');
  const passInput = document.getElementById('admin-pass-input');
  const loginError = document.getElementById('admin-login-error');
  const adminBody = document.getElementById('admin-panel-body');
  const activeBadge = document.getElementById('admin-active-pill');
  const secretDot = document.getElementById('secret-dot-trigger');

  let publishTimer = null;

  function persist(next) {
    const ok = savePortfolioState(next);
    if (autoPublishReady()) {
      clearTimeout(publishTimer);
      publishTimer = setTimeout(async () => {
        try {
          showToast?.('Menerbitkan ke semua pengunjung...');
          await publishNow(getState());
          showToast?.('Terbit. Tunggu build GitHub Pages lalu muat ulang.');
        } catch (err) {
          showToast?.(err.message || 'Gagal menerbitkan.');
        }
      }, 1500);
    }
    return ok;
  }

  let activeTab = 'projects';
  let pendingBtsPhoto = '';
  let addDrawerOpen = false;
  let fbPendingList = [];
  let fbApprovedList = [];
  let fbModLoading = false;
  let fbModError = '';
  let keyBuffer = '';
  let dotClicks = 0;
  let dotTimer = null;

  function openLogin() {
    if (document.body.classList.contains('admin-active')) {
      openPanel('projects');
      return;
    }
    if (loginModal) loginModal.classList.add('open');
    if (passInput) {
      passInput.value = '';
      passInput.focus();
    }
  }

  function closeLogin() {
    loginModal?.classList.remove('open');
    if (loginError) loginError.textContent = '';
  }

  async function authenticate() {
    const val = passInput ? passInput.value.trim() : '';
    const ok = await verifyPasscode(val);
    if (ok) {
      document.body.classList.add('admin-active');
      document.querySelectorAll('.admin-only-btn').forEach((b) => {
        b.style.display = 'inline-flex';
      });
      closeLogin();
      openPanel('projects');
      if (showToast) showToast('Secret Admin Mode unlocked.');
    } else if (loginError) {
      loginError.textContent = 'Invalid passcode.';
    }
  }

  function openPanel(tab = 'projects', focusId = null) {
    activeTab = tab;
    pendingBtsPhoto = '';
    addDrawerOpen = false;
    adminModal?.classList.add('open');
    if (tab === 'testimonials') {
      loadFirebaseModeration();
    } else {
      renderBody(focusId);
    }
  }

  async function loadFirebaseModeration() {
    const state = getState();
    const base = state?.profile?.firebaseBase || '';
    fbModLoading = true;
    fbModError = '';
    renderBody();
    try {
      const [pendRes, appRes] = await Promise.all([
        fetch(`${base}/testimonials/pending.json`),
        fetch(`${base}/testimonials/approved.json`)
      ]);
      if (!pendRes.ok || !appRes.ok) {
        throw new Error(`HTTP ${pendRes.status} / ${appRes.status}`);
      }
      const pendData = await pendRes.json();
      const appData = await appRes.json();
      fbPendingList =
        pendData && typeof pendData === 'object'
          ? Object.entries(pendData)
              .filter(([, v]) => v && v.name && v.text)
              .map(([key, v]) => ({ fbKey: key, ...v }))
          : [];
      fbApprovedList =
        appData && typeof appData === 'object'
          ? Object.entries(appData)
              .filter(([, v]) => v && v.name && v.text)
              .map(([key, v]) => ({ fbKey: key, ...v }))
          : [];
    } catch (err) {
      fbModError = `Unable to reach Firebase moderation queue (${err?.message || 'network or rules error'}).`;
      fbPendingList = [];
      fbApprovedList = [];
    } finally {
      fbModLoading = false;
      if (activeTab === 'testimonials') renderBody();
    }
  }

  function closePanel() {
    adminModal?.classList.remove('open');
  }

  function renderAddFormHTML(tab) {
    if (tab === 'projects') {
      return `
        <div class="admin-form-grid">
          <div class="form-field span-2">
            <label>Project Title</label>
            <input class="form-control" id="new-proj-title" placeholder="e.g., PulseNet: Time Series Forecasting">
          </div>
          <div class="form-field">
            <label>Category</label>
            <select class="form-control" id="new-proj-cat">
              <option value="ml">Machine Learning</option>
              <option value="forecasting">Forecasting</option>
              <option value="geo">Geospatial</option>
              <option value="nlp">NLP</option>
              <option value="vision">Vision</option>
              <option value="bi">BI & Strategy</option>
              <option value="engineering">Data Eng</option>
              <option value="uiux">UI/UX</option>
            </select>
          </div>
          <div class="form-field">
            <label>Period</label>
            <input class="form-control" id="new-proj-period" placeholder="e.g., Dec 2026">
          </div>
          <div class="form-field">
            <label>Context Badge</label>
            <input class="form-control" id="new-proj-context" placeholder="e.g., PERSONAL RESEARCH">
          </div>
          <div class="form-field">
            <label>Tech Stack (comma separated)</label>
            <input class="form-control" id="new-proj-stack" placeholder="Python, PyTorch, SQL">
          </div>
          <div class="form-field">
            <label>Live URL (optional)</label>
            <input class="form-control" id="new-proj-live" placeholder="https://...">
          </div>
          <div class="form-field">
            <label>GitHub Repo URL (optional)</label>
            <input class="form-control" id="new-proj-gh" placeholder="https://github.com/...">
          </div>
          <div class="form-field span-2">
            <label>Description</label>
            <textarea class="form-control" id="new-proj-desc" rows="2" placeholder="Model objective, dataset scope, and key outcome..."></textarea>
          </div>
        </div>
      `;
    }
    if (tab === 'experiences') {
      return `
        <div class="admin-form-grid">
          <div class="form-field span-2">
            <label>Role Title</label>
            <input class="form-control" id="new-exp-role" placeholder="e.g., Machine Learning Intern">
          </div>
          <div class="form-field">
            <label>Category</label>
            <select class="form-control" id="new-exp-cat">
              <option value="RESEARCH">RESEARCH</option>
              <option value="INTERNSHIP">INTERNSHIP</option>
              <option value="TEACHING">TEACHING</option>
              <option value="ORGANIZATION">ORGANIZATION</option>
            </select>
          </div>
          <div class="form-field">
            <label>Period</label>
            <input class="form-control" id="new-exp-period" placeholder="e.g., Jan to May 2027">
          </div>
          <div class="form-field">
            <label>Organization</label>
            <input class="form-control" id="new-exp-org" placeholder="Organization name">
          </div>
          <div class="form-field">
            <label>Location</label>
            <input class="form-control" id="new-exp-loc" placeholder="Remote / Surabaya">
          </div>
          <div class="form-field span-2">
            <label>Description</label>
            <textarea class="form-control" id="new-exp-desc" rows="2" placeholder="Key deliverables and measurable results..."></textarea>
          </div>
        </div>
      `;
    }
    if (tab === 'clips') {
      return `
        <div class="admin-form-grid">
          <div class="form-field">
            <label>Moment Title</label>
            <input class="form-control" id="new-clip-title" placeholder="e.g., Gold Medal · Hackathon 2027">
          </div>
          <div class="form-field">
            <label>Short Year</label>
            <input class="form-control" id="new-clip-year" placeholder="'27">
          </div>
          <div class="form-field span-2">
            <label>Subtitle</label>
            <input class="form-control" id="new-clip-sub" placeholder="Summary caption for card deck...">
          </div>
        </div>
      `;
    }
    if (tab === 'bts') {
      return `
        <div class="admin-form-grid">
          <div class="form-field span-2">
            <label>Photo Title</label>
            <input class="form-control" id="new-bts-title" placeholder="e.g., Team prep before the final pitch">
          </div>
          <div class="form-field">
            <label>Short Year</label>
            <input class="form-control" id="new-bts-year" placeholder="'27">
          </div>
          <div class="form-field">
            <label>Photo</label>
            <input type="file" class="form-control" id="new-bts-file" accept="image/*">
          </div>
          <div class="form-field span-2">
            <label>Caption</label>
            <input class="form-control" id="new-bts-sub" placeholder="Short story behind this moment...">
          </div>
          <div class="form-field span-2">
            <img class="adx-preview" id="new-bts-preview" alt="" hidden>
          </div>
        </div>
      `;
    }
    if (tab === 'achievements') {
      return `
        <div class="admin-form-grid">
          <div class="form-field span-2">
            <label>Award Title</label>
            <input class="form-control" id="new-ach-title" placeholder="e.g., 1st Place National Data Challenge">
          </div>
          <div class="form-field">
            <label>Issuer / Host</label>
            <input class="form-control" id="new-ach-issuer" placeholder="Institution">
          </div>
          <div class="form-field">
            <label>Year</label>
            <input class="form-control" id="new-ach-year" placeholder="2027">
          </div>
          <div class="form-field span-2">
            <label>Description</label>
            <input class="form-control" id="new-ach-desc" placeholder="Achievement summary...">
          </div>
        </div>
      `;
    }
    return `
      <div class="admin-form-grid">
        <div class="form-field">
          <label>Certification Title</label>
          <input class="form-control" id="new-cert-title" placeholder="e.g., TensorFlow Developer Certificate">
        </div>
        <div class="form-field">
          <label>Issuer</label>
          <input class="form-control" id="new-cert-issuer" placeholder="Issuer Organization">
        </div>
      </div>
    `;
  }

  function mountPageText(host, state) {
    const entries = listPageText(state);
    host.innerHTML = `<input type="search" class="form-control adx-search" placeholder="Cari teks atau bagian...">
      <p>Kosongkan kolom untuk kembali ke teks asli. Teks pada scene 3D berubah setelah halaman dimuat ulang. Teks yang baru muncul saat diklik (misalnya game) masuk daftar setelah pernah dibuka.</p>
      ${entries.map((e, i) => `<label class="adx-field adx-text"><span>${escAttr(e.key.split('::')[0])}: ${escAttr(e.original)}</span><input class="form-control" data-i="${i}" value="${escAttr(state.pageText[e.key] || '')}" placeholder="${escAttr(e.original)}"></label>`).join('')}`;
    host.querySelector('.adx-search').oninput = (ev) => {
      const q = ev.target.value.toLowerCase();
      host.querySelectorAll('.adx-text').forEach((row, i) => { row.hidden = !entries[i].key.toLowerCase().includes(q); });
    };
    host.querySelectorAll('input[data-i]').forEach((input) => {
      input.onchange = () => {
        const { key } = entries[Number(input.dataset.i)];
        if (input.value.trim()) state.pageText[key] = input.value.trim();
        else delete state.pageText[key];
        const ok = persist(state);
        setPageText(state.pageText);
        showToast?.(ok ? 'Teks disimpan.' : 'Penyimpanan browser penuh.');
      };
    });
  }

  function renderBody(focusId = null) {
    pendingBtsPhoto = '';
    const state = getState();
    const tabs = Object.keys(TAB_NAMES);
    const hasAddDrawer = ['projects', 'clips', 'bts', 'experiences', 'achievements', 'certifications'].includes(activeTab);

    const topBar = `
      <div class="admin-toolbar-wrap">
        <div class="admin-tabs-row">
          <div class="admin-tabs-list">
            ${tabs
              .map(
                (t) =>
                  `<button class="admin-tab-btn ${t === activeTab ? 'active' : ''}" data-adm-tab="${t}">${TAB_NAMES[t]}</button>`
              )
              .join('')}
          </div>
          ${
            hasAddDrawer
              ? `<button class="btn btn-primary btn-sm" id="adm-toggle-add" type="button"><i class="fa-solid fa-plus"></i> Add ${addLabel(activeTab)}</button>`
              : ''
          }
        </div>
        <div class="admin-actions-row">
          <button class="btn btn-primary btn-sm" id="adm-publish" type="button" title="Terbitkan agar tampil untuk semua pengunjung"><i class="fa-solid fa-cloud-arrow-up"></i> Publikasikan</button>
          <button class="btn btn-secondary btn-sm" id="adm-export-json" type="button"><i class="fa-solid fa-download"></i> Export JSON</button>
          <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
            <i class="fa-solid fa-upload"></i> Import JSON
            <input type="file" id="adm-import-json" accept=".json" style="display:none;">
          </label>
          <button class="btn btn-secondary btn-sm" id="adm-reset-btn" type="button"><i class="fa-solid fa-rotate-left"></i> Reset Default</button>
          <button class="btn btn-amber btn-sm" id="adm-logout-btn" type="button"><i class="fa-solid fa-right-from-bracket"></i> Exit Admin</button>
        </div>
      </div>
    `;

    const addDrawer = hasAddDrawer
      ? `
      <div class="admin-add-card ${addDrawerOpen ? 'open' : ''}" id="admin-add-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <strong style="font-size:15px;">Create New ${addLabel(activeTab)}</strong>
          <button class="btn btn-secondary btn-sm" id="adm-cancel-add" type="button">Cancel</button>
        </div>
        ${renderAddFormHTML(activeTab)}
        <div style="margin-top:12px;display:flex;justify-content:flex-end;">
          <button class="btn btn-primary btn-sm" id="adm-create-submit" type="button"><i class="fa-solid fa-check"></i> Add to Portfolio</button>
        </div>
      </div>
    `
      : '';

    let inner = '';
    if (activeTab === 'testimonials') {
      const pendingHtml = fbPendingList.length
        ? fbPendingList
            .map(
              (item) => `
          <div class="admin-item-row" style="border-color:rgba(245,158,11,0.38);">
            <div class="admin-item-head">
              <div>
                <strong style="font-size:15px;">${escAttr(item.name)}</strong>
                <div class="mono" style="font-size:11px;color:var(--text-secondary);margin-top:3px;">${escAttr(item.role || 'Collaborator')} · PENDING</div>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button class="btn btn-primary btn-sm adm-fb-approve" data-fb-key="${escAttr(item.fbKey)}" type="button"><i class="fa-solid fa-check"></i> Approve</button>
                <button class="btn btn-dark btn-sm adm-fb-reject" data-fb-key="${escAttr(item.fbKey)}" type="button" style="border-color:rgba(220,38,38,0.45);color:#fca5a5;"><i class="fa-solid fa-xmark"></i> Reject</button>
              </div>
            </div>
            <p style="font-size:14px;line-height:1.55;margin-top:6px;">"${escAttr(item.text)}"</p>
          </div>
        `
            )
            .join('')
        : `<div class="admin-item-row"><span class="mono" style="font-size:12px;color:var(--text-secondary);">No pending sticky notes awaiting moderation.</span></div>`;

      const approvedHtml = fbApprovedList.length
        ? fbApprovedList
            .map(
              (item) => `
          <div class="admin-item-row">
            <div class="admin-item-head">
              <div>
                <strong style="font-size:14.5px;">${escAttr(item.name)}</strong>
                <div class="mono" style="font-size:11px;color:var(--accent-emerald);margin-top:3px;">${escAttr(item.role || 'Collaborator')} · APPROVED ON FIREBASE</div>
              </div>
              <button class="btn btn-dark btn-sm adm-fb-del-approved" data-fb-key="${escAttr(item.fbKey)}" type="button" style="border-color:rgba(220,38,38,0.45);color:#fca5a5;"><i class="fa-solid fa-trash"></i> Remove</button>
            </div>
            <p style="font-size:13.5px;line-height:1.5;margin-top:4px;color:var(--text-secondary);">"${escAttr(item.text)}"</p>
          </div>
        `
            )
            .join('')
        : `<div class="admin-item-row"><span class="mono" style="font-size:12px;color:var(--text-secondary);">No remotely approved notes on Firebase yet.</span></div>`;

      const localHtml = (state.testimonials || [])
        .map(
          (item, idx) => `
          <div class="admin-item-row">
            <div class="admin-item-head">
              <div style="flex:1;min-width:200px;display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <input class="form-control adm-testi-name" data-idx="${idx}" value="${escAttr(item.name)}" placeholder="Name">
                <input class="form-control adm-testi-role" data-idx="${idx}" value="${escAttr(item.role)}" placeholder="Role">
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button class="btn btn-primary btn-sm adm-testi-save" data-idx="${idx}" type="button">Save</button>
                <button class="btn btn-dark btn-sm adm-testi-del" data-idx="${idx}" type="button" style="border-color:rgba(220,38,38,0.45);color:#fca5a5;"><i class="fa-solid fa-trash"></i> Delete</button>
              </div>
            </div>
            <textarea class="form-control adm-testi-text" data-idx="${idx}" rows="2">${escAttr(item.text)}</textarea>
          </div>
        `
        )
        .join('');

      inner = `
        <div class="admin-item-row" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
          <div>
            <strong style="font-size:15px;">Firebase Sticky Notes Moderation</strong>
            <div class="mono" style="font-size:11px;color:var(--text-secondary);margin-top:3px;">Pending Queue (${fbPendingList.length}) · Firebase Approved (${fbApprovedList.length}) · Board Total (${(state.testimonials || []).length})</div>
          </div>
          <button class="btn btn-secondary btn-sm" id="adm-fb-refresh" type="button"><i class="fa-solid fa-arrows-rotate"></i> ${fbModLoading ? 'Syncing...' : 'Refresh Queue'}</button>
        </div>
        ${fbModError ? `<div class="admin-item-row" style="border-color:rgba(220,38,38,0.45);color:#dc2626;font-size:13px;">${escAttr(fbModError)}</div>` : ''}
        <div class="mono" style="font-size:11px;color:var(--accent-amber);margin:4px 0 8px;">PENDING MODERATION QUEUE</div>
        ${fbModLoading ? '<div class="admin-item-row"><span class="mono" style="font-size:12px;">Loading Firebase queue...</span></div>' : pendingHtml}
        <div class="mono" style="font-size:11px;color:var(--accent-emerald);margin:14px 0 8px;">PUBLISHED VIA FIREBASE</div>
        ${approvedHtml}
        <div class="mono" style="font-size:11px;color:var(--text-secondary);margin:14px 0 8px;">CURRENT BOARD NOTES (LOCAL STATE)</div>
        ${localHtml}
      `;
    } else {
      inner = '<div id="adx-host"></div>';
    }

    adminBody.innerHTML = `<div class="adx-layout">${topBar}<div class="adx-main">${addDrawer}${inner}</div></div>`;
    const host = document.getElementById('adx-host');
    if (host && activeTab === 'publish') {
      mountPublisher(host, getState, (data) => {
        setState(data);
        savePortfolioState(data);
        onRerender();
      });
    } else if (host && activeTab === 'pageText') {
      mountPageText(host, state);
    } else if (host) {
      if (activeTab === 'ui') state.ui = { ...I18N.en, ...state.ui };
      if (activeTab === 'bts' && !Array.isArray(state.bts)) state.bts = [];
      mountEditor(host, state, activeTab, {
        focusId,
        fallback: resolveProjectDetails,
        toast: (m) => showToast?.(m),
        commit: (message) => {
          const ok = persist(state);
          onRerender();
          renderBody();
          showToast?.(ok ? message : 'Penyimpanan browser penuh. Perkecil gambar atau pakai URL.');
        }
      });
    }

    adminBody.querySelectorAll('[data-adm-tab]').forEach((btn) => {
      btn.addEventListener('click', () => openPanel(btn.dataset.admTab));
    });

    document.getElementById('adm-toggle-add')?.addEventListener('click', () => {
      addDrawerOpen = !addDrawerOpen;
      document.getElementById('admin-add-card')?.classList.toggle('open', addDrawerOpen);
    });

    document.getElementById('adm-cancel-add')?.addEventListener('click', () => {
      addDrawerOpen = false;
      document.getElementById('admin-add-card')?.classList.remove('open');
    });

    document.getElementById('new-bts-file')?.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      const preview = document.getElementById('new-bts-preview');
      if (!file) return;
      try {
        pendingBtsPhoto = await readImage(file);
        if (preview) {
          preview.src = pendingBtsPhoto;
          preview.hidden = false;
        }
      } catch {
        pendingBtsPhoto = '';
        if (showToast) showToast('Gambar tidak bisa dibaca.');
      }
    });

    document.getElementById('adm-create-submit')?.addEventListener('click', () => {
      const next = getState();
      const uid = `${activeTab.slice(0, 4)}_${Date.now()}`;

      if (activeTab === 'projects') {
        const title = document.getElementById('new-proj-title')?.value.trim();
        if (!title) {
          if (showToast) showToast('Project title is required.');
          return;
        }
        const cat = document.getElementById('new-proj-cat')?.value || 'ml';
        const period = document.getElementById('new-proj-period')?.value.trim() || '2026';
        const context = document.getElementById('new-proj-context')?.value.trim() || 'PORTFOLIO PROJECT';
        const stackRaw = document.getElementById('new-proj-stack')?.value || 'Python';
        const stack = stackRaw.split(',').map((s) => s.trim()).filter(Boolean);
        const liveUrl = document.getElementById('new-proj-live')?.value.trim() || '';
        const githubUrl = document.getElementById('new-proj-gh')?.value.trim() || '';
        const desc = document.getElementById('new-proj-desc')?.value.trim() || 'Applied Data Science project.';

        next.projects.unshift({
          id: uid,
          title,
          category: cat,
          context,
          period,
          stack: stack.length ? stack : ['Python'],
          animType: cat,
          desc,
          metrics: [
            { val: stack[0] || 'Python', label: 'CORE TOOL', sub: 'primary workflow stack' },
            { val: cat.toUpperCase(), label: 'DOMAIN', sub: 'applied specialization' },
            { val: period, label: 'TIMELINE', sub: 'project release period' },
            { val: 'Verified', label: 'STATUS', sub: 'documented milestone' }
          ],
          liveUrl,
          githubUrl,
          docImage: ''
        });
      } else if (activeTab === 'experiences') {
        const role = document.getElementById('new-exp-role')?.value.trim();
        if (!role) return;
        next.experiences.unshift({
          id: uid,
          cat: document.getElementById('new-exp-cat')?.value || 'RESEARCH',
          role,
          org: document.getElementById('new-exp-org')?.value.trim() || 'Independent',
          location: document.getElementById('new-exp-loc')?.value.trim() || 'Remote',
          period: document.getElementById('new-exp-period')?.value.trim() || '2026',
          current: false,
          animType: 'exp',
          desc: document.getElementById('new-exp-desc')?.value.trim() || '',
          tags: ['Data Science'],
          docImage: ''
        });
      } else if (activeTab === 'clips') {
        const title = document.getElementById('new-clip-title')?.value.trim();
        if (!title) return;
        next.clips.unshift({
          id: uid,
          year: document.getElementById('new-clip-year')?.value.trim() || "'26",
          title,
          subtitle: document.getElementById('new-clip-sub')?.value.trim() || '',
          animType: 'award',
          docImage: ''
        });
      } else if (activeTab === 'bts') {
        const title = document.getElementById('new-bts-title')?.value.trim();
        if (!title) {
          if (showToast) showToast('Photo title is required.');
          return;
        }
        next.bts = Array.isArray(next.bts) ? next.bts : [];
        next.bts.push({
          id: uid,
          year: document.getElementById('new-bts-year')?.value.trim() || "'26",
          title,
          subtitle: document.getElementById('new-bts-sub')?.value.trim() || '',
          animType: 'award',
          docImage: pendingBtsPhoto
        });
        pendingBtsPhoto = '';
      } else if (activeTab === 'achievements') {
        const title = document.getElementById('new-ach-title')?.value.trim();
        if (!title) return;
        next.achievements.unshift({
          id: uid,
          title,
          issuer: document.getElementById('new-ach-issuer')?.value.trim() || 'Competition Committee',
          year: document.getElementById('new-ach-year')?.value.trim() || '2026',
          animType: 'award',
          desc: document.getElementById('new-ach-desc')?.value.trim() || '',
          docImage: ''
        });
      } else if (activeTab === 'certifications') {
        const title = document.getElementById('new-cert-title')?.value.trim();
        if (!title) return;
        next.certifications.unshift({
          id: uid,
          title,
          issuer: document.getElementById('new-cert-issuer')?.value.trim() || 'Verified Academy',
          animType: 'ml',
          docImage: ''
        });
      }

      persist(next);
      setState(next);
      onRerender();
      addDrawerOpen = false;
      renderBody();
      if (showToast) showToast('New item added successfully.');
    });

    document.getElementById('adm-logout-btn')?.addEventListener('click', () => {
      document.body.classList.remove('admin-active');
      document.querySelectorAll('.admin-only-btn').forEach((b) => {
        b.style.display = 'none';
      });
      closePanel();
    });

    document.getElementById('adm-reset-btn')?.addEventListener('click', (e) => {
      const btn = e.currentTarget;
      if (!btn.dataset.sure) {
        btn.dataset.sure = '1';
        btn.textContent = 'Yakin reset semua?';
        return;
      }
      const fresh = resetPortfolioState();
      setState(fresh);
      onRerender();
      renderBody();
      if (showToast) showToast('Reset to CV PDF defaults.');
    });

    document.getElementById('adm-export-json')?.addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(getState(), null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'daffa_portfolio_state.json';
      a.click();
      URL.revokeObjectURL(url);
    });

    document.getElementById('adm-import-json')?.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const r = new FileReader();
      r.onload = () => {
        try {
          const parsed = JSON.parse(r.result);
          if (!Array.isArray(parsed.projects)) throw new Error('format');
          const imported = { ...getState(), ...parsed };
          setState(imported);
          persist(imported);
          onRerender();
          renderBody();
          if (showToast) showToast('JSON state imported.');
        } catch {
          if (showToast) showToast('Invalid JSON file.');
        }
      };
      r.readAsText(file);
    });

    document.getElementById('adm-publish')?.addEventListener('click', () => openPanel('publish'));

    document.getElementById('adm-fb-refresh')?.addEventListener('click', () => loadFirebaseModeration());

    adminBody.querySelectorAll('.adm-fb-approve').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const key = btn.dataset.fbKey;
        const item = fbPendingList.find((x) => x.fbKey === key);
        if (!item) return;
        const next = getState();
        const base = next?.profile?.firebaseBase || '';
        const cleanPayload = {
          name: item.name,
          role: item.role || 'Collaborator',
          text: item.text,
          createdAt: item.createdAt || new Date().toISOString()
        };
        try {
          const postRes = await fetch(`${base}/testimonials/approved.json`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(cleanPayload)
          });
          if (!postRes.ok) throw new Error(`Approve failed (${postRes.status})`);
          const delRes = await fetch(`${base}/testimonials/pending/${encodeURIComponent(key)}.json`, {
            method: 'DELETE'
          });
          if (!delRes.ok) throw new Error(`Cleanup pending failed (${delRes.status})`);

          const exists = (next.testimonials || []).some(
            (t) => String(t.name || '').toLowerCase() === item.name.toLowerCase() && t.text === item.text
          );
          if (!exists) {
            next.testimonials = [
              ...(next.testimonials || []),
              {
                name: cleanPayload.name,
                role: cleanPayload.role,
                text: cleanPayload.text,
                initials: cleanPayload.name.slice(0, 2).toUpperCase()
              }
            ];
            persist(next);
            setState(next);
            onRerender();
          }
          if (showToast) showToast(`Approved note from ${cleanPayload.name}.`);
          await loadFirebaseModeration();
        } catch (err) {
          if (showToast) showToast(err?.message || 'Firebase approve failed.');
        }
      });
    });

    adminBody.querySelectorAll('.adm-fb-reject').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const key = btn.dataset.fbKey;
        const next = getState();
        const base = next?.profile?.firebaseBase || '';
        try {
          const delRes = await fetch(`${base}/testimonials/pending/${encodeURIComponent(key)}.json`, {
            method: 'DELETE'
          });
          if (!delRes.ok) throw new Error(`Delete failed (${delRes.status})`);
          if (showToast) showToast('Pending note rejected and removed.');
          await loadFirebaseModeration();
        } catch (err) {
          if (showToast) showToast(err?.message || 'Firebase delete failed.');
        }
      });
    });

    adminBody.querySelectorAll('.adm-fb-del-approved').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const key = btn.dataset.fbKey;
        const item = fbApprovedList.find((x) => x.fbKey === key);
        const next = getState();
        const base = next?.profile?.firebaseBase || '';
        try {
          const delRes = await fetch(`${base}/testimonials/approved/${encodeURIComponent(key)}.json`, {
            method: 'DELETE'
          });
          if (!delRes.ok) throw new Error(`Delete failed (${delRes.status})`);
          if (item) {
            next.testimonials = (next.testimonials || []).filter(
              (t) => !(String(t.name || '').toLowerCase() === String(item.name || '').toLowerCase() && t.text === item.text)
            );
            persist(next);
            setState(next);
            onRerender();
          }
          if (showToast) showToast('Removed approved note from Firebase.');
          await loadFirebaseModeration();
        } catch (err) {
          if (showToast) showToast(err?.message || 'Firebase delete failed.');
        }
      });
    });

    adminBody.querySelectorAll('.adm-testi-save').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.idx);
        const next = getState();
        const nameVal = adminBody.querySelector(`.adm-testi-name[data-idx="${idx}"]`)?.value.trim();
        const roleVal = adminBody.querySelector(`.adm-testi-role[data-idx="${idx}"]`)?.value.trim();
        const textVal = adminBody.querySelector(`.adm-testi-text[data-idx="${idx}"]`)?.value.trim();
        if (!nameVal || !textVal) return;
        next.testimonials[idx] = {
          ...next.testimonials[idx],
          name: nameVal,
          role: roleVal || 'Collaborator',
          text: textVal,
          initials: nameVal.slice(0, 2).toUpperCase()
        };
        persist(next);
        setState(next);
        onRerender();
        if (showToast) showToast('Sticky note updated.');
      });
    });

    adminBody.querySelectorAll('.adm-testi-del').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.idx);
        const next = getState();
        next.testimonials.splice(idx, 1);
        persist(next);
        setState(next);
        onRerender();
        renderBody();
        if (showToast) showToast('Sticky note deleted from local board.');
      });
    });
  }

  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.key.length === 1) {
      keyBuffer = (keyBuffer + e.key.toLowerCase()).slice(-4);
      if (keyBuffer === 'dapp') {
        keyBuffer = '';
        openLogin();
      }
    }
  });

  secretDot?.addEventListener('click', () => {
    dotClicks += 1;
    clearTimeout(dotTimer);
    if (dotClicks >= 5) {
      dotClicks = 0;
      openLogin();
    } else {
      dotTimer = setTimeout(() => {
        dotClicks = 0;
      }, 2200);
    }
  });

  activeBadge?.addEventListener('click', () => openPanel('projects'));
  document.getElementById('admin-login-close')?.addEventListener('click', closeLogin);
  document.getElementById('admin-login-submit')?.addEventListener('click', authenticate);
  passInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') authenticate();
  });
  document.getElementById('admin-panel-close')?.addEventListener('click', closePanel);

  return {
    openItemEditor: (tab, id) => {
      if (!document.body.classList.contains('admin-active')) openLogin();
      else openPanel(tab, id);
    }
  };
}
