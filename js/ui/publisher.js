const CONFIG = 'daffa_publish_config';
const TOKEN = 'daffa_publish_token';
const AUTO = 'daffa_publish_auto';
const DEFAULTS = { owner: 'dapp-eng', repo: 'dapp-eng.github.io', branch: 'main', folder: '' };
let queue = Promise.resolve();
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function toBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(bin);
}

async function putFile(cfg, token, path, content) {
  const full = [cfg.folder.replace(/^\/|\/$/g, ''), path].filter(Boolean).join('/');
  const url = `https://api.github.com/repos/${cfg.owner}/${cfg.repo}/contents/${full}`;
  const headers = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' };
  const current = await fetch(`${url}?ref=${encodeURIComponent(cfg.branch)}`, { headers, cache: 'no-store' });
  if (!current.ok && current.status !== 404) throw new Error(`GitHub menolak akses (${current.status}). Cek token dan nama repo.`);
  const sha = current.ok ? (await current.json()).sha : undefined;
  const res = await fetch(url, {
    method: 'PUT',
    headers,
    body: JSON.stringify({ message: `Update konten portfolio: ${path}`, content, sha, branch: cfg.branch })
  });
  if (!res.ok) throw new Error(`Gagal menyimpan ${full} (${res.status}). Token butuh izin Contents: Read and write.`);
}

async function extractImages(node, upload) {
  for (const [key, value] of Object.entries(node)) {
    if (typeof value === 'string' && value.startsWith('data:image/')) {
      const [meta, base64] = value.split(',');
      const hash = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(base64));
      const name = Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
      const path = `assets/uploads/${name}.${meta.includes('png') ? 'png' : 'jpg'}`;
      await upload(path, base64);
      node[key] = path;
    } else if (value && typeof value === 'object') await extractImages(value, upload);
  }
}

export function publishConfig() {
  return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(CONFIG) || '{}') };
}

export function autoPublishReady() {
  return localStorage.getItem(AUTO) === '1' && Boolean(localStorage.getItem(TOKEN));
}

export function publishNow(state, cfg = publishConfig(), key = localStorage.getItem(TOKEN) || '') {
  const run = async () => {
    const data = JSON.parse(JSON.stringify(state));
    await extractImages(data, (path, base64) => putFile(cfg, key, path, base64));
    data.publishedAt = Date.now();
    await putFile(cfg, key, 'js/data/cvData.js', toBase64(`export const CV_DATA = ${JSON.stringify(data, null, 2)};\n`));
    return data;
  };
  const next = queue.then(run, run);
  queue = next.catch(() => {});
  return next;
}

export function mountPublisher(host, getState, onPublished) {
  const cfg = publishConfig();
  const token = localStorage.getItem(TOKEN) || '';
  const input = (id, text, value, type = 'text') => `<label class="adx-field"><span>${text}</span><input class="form-control" id="pub-${id}" type="${type}" value="${esc(value)}" autocomplete="off"></label>`;
  host.innerHTML = `<div class="adx-card"><div class="adx-body">
    <p>Tekan Simpan di setiap kartu yang diubah, lalu terbitkan. Semua pengunjung melihat perubahannya setelah GitHub Pages selesai membangun (biasanya 1 sampai 10 menit).</p>
    ${input('owner', 'Username GitHub', cfg.owner)}${input('repo', 'Nama repository', cfg.repo)}${input('branch', 'Branch', cfg.branch)}
    ${input('folder', 'Folder situs di repo (kosongkan jika di root)', cfg.folder)}${input('token', 'Fine-grained token', token, 'password')}
    <label class="adx-field"><span>Ingat token di perangkat ini (jangan di komputer umum)</span><input type="checkbox" id="pub-remember" ${token ? 'checked' : ''}></label>
    <label class="adx-field"><span>Terbitkan otomatis setiap kali menyimpan (perlu token diingat)</span><input type="checkbox" id="pub-auto" ${localStorage.getItem(AUTO) === '1' ? 'checked' : ''}></label>
    <div class="adx-actions"><button type="button" class="btn btn-primary" id="pub-go">Terbitkan ke semua pengunjung</button></div>
    <p id="pub-status" role="status"></p></div></div>`;
  const get = (id) => host.querySelector(`#pub-${id}`);
  get('go').onclick = async () => {
    const next = Object.fromEntries(['owner', 'repo', 'branch', 'folder'].map((k) => [k, get(k).value.trim()]));
    const key = get('token').value.trim();
    if (!key || !next.owner || !next.repo || !next.branch) { get('status').textContent = 'Lengkapi username, repo, branch, dan token.'; return; }
    localStorage.setItem(CONFIG, JSON.stringify(next));
    if (get('remember').checked) localStorage.setItem(TOKEN, key); else localStorage.removeItem(TOKEN);
    if (get('auto').checked && get('remember').checked) localStorage.setItem(AUTO, '1'); else localStorage.removeItem(AUTO);
    get('go').disabled = true;
    try {
      get('status').textContent = 'Mengunggah...';
      const data = await publishNow(getState(), next, key);
      onPublished(data);
      get('status').textContent = 'Berhasil diterbitkan. Tunggu build GitHub Pages, lalu muat ulang.';
    } catch (err) {
      get('status').textContent = err.message;
    }
    get('go').disabled = false;
  };
}
