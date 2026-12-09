const clone = (o) => JSON.parse(JSON.stringify(o));
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const label = (k) => String(k).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase());
const IMAGE = /^(docImage|photo|photoAlt|logo)$/;
const drafts = new WeakMap();
const opened = new WeakSet();

const blank = (v, k) => {
  if (/^(category|cat|animType|icon|bg)$/.test(k)) return v;
  if (Array.isArray(v)) return v.length && typeof v[0] === 'object' ? [blank(v[0], k)] : [];
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([n, x]) => [n, blank(x, n)]));
  return typeof v === 'string' ? '' : v;
};

function field(key, value, path) {
  const p = esc(JSON.stringify(path));
  if (Array.isArray(value) && value.some((x) => typeof x === 'object')) {
    return `<fieldset class="adx-group"><legend>${label(key)}</legend>${value
      .map((v, i) => `<div class="adx-sub">${Object.entries(v).map(([k, x]) => field(k, x, [...path, i, k])).join('')}
        <button type="button" class="adx-link" data-remove="${p}" data-i="${i}">Hapus baris</button></div>`)
      .join('')}<button type="button" class="adx-link" data-add="${p}">+ Tambah baris</button></fieldset>`;
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return `<fieldset class="adx-group"><legend>${label(key)}</legend>${Object.entries(value).map(([k, x]) => field(k, x, [...path, k])).join('')}</fieldset>`;
  }
  let input;
  if (Array.isArray(value)) input = `<textarea class="form-control" rows="3" data-path="${p}" data-type="list">${esc(value.join('\n'))}</textarea><small>Satu item per baris</small>`;
  else if (typeof value === 'boolean') input = `<input type="checkbox" data-path="${p}" data-type="bool" ${value ? 'checked' : ''}>`;
  else if (typeof value === 'number') input = `<input type="number" step="any" class="form-control" data-path="${p}" data-type="num" value="${value}">`;
  else if (IMAGE.test(key)) input = `${value ? `<img class="adx-preview" src="${esc(value)}" alt="">` : ''}<input class="form-control" data-path="${p}" value="${esc(value)}" placeholder="Tempel URL gambar"><input type="file" accept="image/*" data-upload="${p}">`;
  else if (String(value).length > 60 || /desc|text|summary|about|overview|subtitle|citation/i.test(key)) input = `<textarea class="form-control" rows="3" data-path="${p}">${esc(value)}</textarea>`;
  else input = `<input class="form-control" data-path="${p}" value="${esc(value)}">`;
  return `<label class="adx-field"><span>${label(key)}</span>${input}</label>`;
}

const setAt = (obj, path, val) => { path.slice(0, -1).reduce((o, k) => o[k], obj)[path.at(-1)] = val; };
const getAt = (obj, path) => path.reduce((o, k) => o[k], obj);

export function readImage(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(1, 1080 / img.width);
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * s);
      c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.82));
    };
    img.onerror = reject;
    img.src = url;
  });
}

export function mountEditor(host, state, section, { commit, toast, focusId, fallback }) {
  const isList = Array.isArray(state[section]);
  const items = isList ? state[section] : [state[section]];
  host.innerHTML = `<input type="search" class="form-control adx-search" placeholder="Cari di bagian ini..."><div class="adx-list"></div>`;
  const list = host.querySelector('.adx-list');

  items.forEach((item, index) => {
    const card = document.createElement('div');
    card.className = 'adx-card';
    const title = item.title || item.role || item.name || item.label || item.labelEn || label(section);
    if (!isList || (focusId && item.id === focusId)) opened.add(item);

    const draw = () => {
      let draft = drafts.get(item);
      const view = draft || item;
      const source = { ...view };
      if (section === 'projects' && !source.details) source.details = fallback(view);
      const isOpen = opened.has(item);
      card.innerHTML = `<button type="button" class="adx-head" aria-expanded="${isOpen}"><span>${esc(title)}</span>${draft ? '<em>Belum disimpan</em>' : ''}<i class="fa-solid fa-chevron-down"></i></button>
        ${isOpen ? `<div class="adx-body">${Object.entries(source).filter(([k]) => k !== 'id').map(([k, v]) => field(k, v, [k])).join('')}
        <div class="adx-actions"><button type="button" class="btn btn-primary btn-sm" data-act="save">Simpan</button>
        ${isList ? '<button type="button" class="btn btn-secondary btn-sm" data-act="up">Naik</button><button type="button" class="btn btn-secondary btn-sm" data-act="down">Turun</button><button type="button" class="btn btn-secondary btn-sm adx-danger" data-act="del">Hapus</button>' : ''}</div></div>` : ''}`;

      const edit = () => {
        if (!draft) { draft = clone(source); drafts.set(item, draft); }
        return draft;
      };
      card.querySelector('.adx-head').onclick = () => {
        if (isOpen) opened.delete(item); else opened.add(item);
        draw();
      };
      card.querySelectorAll('[data-path]').forEach((el) => {
        el.oninput = () => {
          const t = el.dataset.type;
          const val = t === 'bool' ? el.checked : t === 'num' ? Number(el.value) : t === 'list' ? el.value.split('\n') : el.value;
          setAt(edit(), JSON.parse(el.dataset.path), val);
        };
      });
      card.querySelectorAll('[data-upload]').forEach((el) => {
        el.onchange = async () => {
          if (!el.files[0]) return;
          try {
            setAt(edit(), JSON.parse(el.dataset.upload), await readImage(el.files[0]));
            draw();
          } catch { toast('Gambar tidak bisa dibaca.'); }
        };
      });
      card.querySelectorAll('[data-add],[data-remove]').forEach((el) => {
        el.onclick = () => {
          const arr = getAt(edit(), JSON.parse(el.dataset.add || el.dataset.remove));
          if (el.dataset.add) arr.push(blank(arr[0] || { title: '', desc: '' }, ''));
          else arr.splice(Number(el.dataset.i), 1);
          draw();
        };
      });
      card.querySelectorAll('[data-act]').forEach((el) => {
        el.onclick = () => {
          const act = el.dataset.act;
          if (act === 'del' && !el.dataset.sure) {
            el.dataset.sure = '1';
            el.textContent = 'Yakin hapus?';
            return;
          }
          if (act === 'save') {
            if (!draft) return toast('Belum ada perubahan.');
            const next = clone(draft);
            Object.keys(next).forEach((k) => {
              if (Array.isArray(next[k])) next[k] = next[k].filter((x) => x !== '');
            });
            if (section === 'projects' && !item.details && JSON.stringify(next.details) === JSON.stringify(source.details)) delete next.details;
            drafts.delete(item);
            opened.add(next);
            if (isList) state[section][index] = next; else state[section] = next;
          } else if (act === 'del') {
            state[section].splice(index, 1);
          } else {
            const to = index + (act === 'up' ? -1 : 1);
            if (to < 0 || to >= items.length) return;
            [items[index], items[to]] = [items[to], items[index]];
          }
          commit(act === 'del' ? 'Item dihapus.' : 'Perubahan disimpan.');
        };
      });
    };
    draw();
    list.appendChild(card);
  });

  host.querySelector('.adx-search').oninput = (e) => {
    const q = e.target.value.toLowerCase();
    [...list.children].forEach((c, i) => { c.hidden = !JSON.stringify(items[i]).toLowerCase().includes(q); });
  };
  if (focusId) list.children[items.findIndex((x) => x.id === focusId)]?.scrollIntoView({ block: 'start' });
}
