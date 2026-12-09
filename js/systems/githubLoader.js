import { I18N } from '../ui/i18n.js?v=91024';

const FALLBACK_REPOS = [
  {
    name: 'poseidon',
    description: 'Satellite based fishing patrol prioritization across Indonesian waters WPPNRI 711.',
    language: 'Python',
    stargazers_count: 4,
    html_url: 'https://github.com/dapp-eng/poseidon'
  },
  {
    name: 'talent trackk',
    description: 'Automated Airflow & PostgreSQL data warehouse for job market intelligence.',
    language: 'Python',
    stargazers_count: 3,
    html_url: 'https://github.com/dapp-eng/talent-trackk'
  },
  {
    name: 'affordability index',
    description: 'East Java regional food affordability index benchmark across nine cities.',
    language: 'Jupyter Notebook',
    stargazers_count: 2,
    html_url: 'https://github.com/dapp-eng/affordability-index'
  },
  {
    name: 'mbg sentiment analysis',
    description: 'Comparative sentiment modeling via LDA and IndoBERT across 8,386 posts.',
    language: 'Python',
    stargazers_count: 3,
    html_url: 'https://github.com/dapp-eng/mbg-sentiment-analysis'
  },
  {
    name: 'diabetes risk prediction',
    description: 'NHANES 2017 to 2020 clinical risk classification with threshold tuning.',
    language: 'Python',
    stargazers_count: 2,
    html_url: 'https://github.com/dapp-eng/diabetes-risk-prediction'
  },
  {
    name: 'msme revenue prediction',
    description: 'DISCO 2025 profit prediction for 13,564 Indonesian MSMEs using XGBoost.',
    language: 'Python',
    stargazers_count: 5,
    html_url: 'https://github.com/dapp-eng/msme-revenue-prediction'
  }
];

let cachedRepos = null;

const CACHE_KEY = 'portfolio_gh_repos_v1';
const CACHE_TTL = 60 * 60 * 1000; // 1 jam

function readRepoCache(username) {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const c = JSON.parse(raw);
    if (!c || c.user !== username || !Array.isArray(c.repos) || !c.repos.length) return null;
    return { repos: c.repos, fresh: Date.now() - (c.at || 0) < CACHE_TTL };
  } catch {
    return null;
  }
}

function writeRepoCache(username, repos) {
  try {
    const slim = repos.map((r) => ({
      name: r.name,
      description: r.description || '',
      language: r.language || '',
      stargazers_count: r.stargazers_count || 0,
      html_url: r.html_url,
      default_branch: r.default_branch || 'main',
      readmeLine: r.readmeLine || ''
    }));
    localStorage.setItem(CACHE_KEY, JSON.stringify({ user: username, at: Date.now(), repos: slim }));
  } catch {
    /* storage penuh / diblokir: abaikan */
  }
}

function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function safeUrl(u) {
  return /^https:\/\/github\.com\//.test(String(u || '')) ? u : '#';
}

function cleanRepoName(name) {
  return String(name || '').replace(/[-_]+/g, ' ');
}

function langDotColor(lang) {
  const map = {
    Python: '#38bdf8',
    'Jupyter Notebook': '#f59e0b',
    JavaScript: '#fbbf24',
    HTML: '#ef4444',
    R: '#10b981'
  };
  return map[lang] || '#93c5fd';
}

function extractReadmeSingleLine(mdText) {
  if (!mdText) return '';
  let inCode = false;
  const lines = String(mdText).split(/\r?\n/);
  let headingFallback = '';
  for (const raw of lines) {
    const trimmed = raw.trim();
    if (trimmed.startsWith('```')) {
      inCode = !inCode;
      continue;
    }
    if (inCode || !trimmed) continue;
    if (trimmed.startsWith('<img') || trimmed.startsWith('![') || trimmed.startsWith('[![')) continue;
    if (/^[=*-]{3,}$/.test(trimmed)) continue;

    const isHeading = trimmed.startsWith('#');
    let clean = trimmed
      .replace(/^#+\s*/, '')
      .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/<[^>]+>/g, ' ')
      .replace(/[`*_~>|]/g, ' ')
      .replace(/-/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (clean.length >= 18) {
      const clipped = clean.length > 96 ? `${clean.slice(0, 93).trim()}...` : clean;
      if (!isHeading) return clipped;
      if (!headingFallback) headingFallback = clipped;
    }
  }
  return headingFallback;
}

async function fetchRepoReadmeLine(username, repo) {
  const branch = repo.default_branch || 'main';
  const candidates = [
    `https://raw.githubusercontent.com/${encodeURIComponent(username)}/${encodeURIComponent(repo.name)}/${encodeURIComponent(branch)}/README.md`,
    `https://raw.githubusercontent.com/${encodeURIComponent(username)}/${encodeURIComponent(repo.name)}/master/README.md`
  ];
  for (const url of candidates) {
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(t);
      if (res.ok) {
        const md = await res.text();
        const line = extractReadmeSingleLine(md);
        if (line) return line;
      }
    } catch {
      continue;
    }
  }
  return '';
}

export function renderGitHubReposList(lang = 'en') {
  const grid = document.getElementById('other-gh-grid');
  if (!grid || !cachedRepos) return;

  const dict = I18N[lang] || I18N.en;
  const defaultDesc = dict.ghDefaultDesc || 'Applied data science and machine learning repository.';
  const openLabel = dict.openRepoBtn || 'Open Repo';

  grid.innerHTML = cachedRepos
    .map((r) => {
      const descText = r.readmeLine || (r.description ? String(r.description).replace(/-/g, ' ') : '') || defaultDesc;
      return `
      <a class="gh-repo-card" href="${esc(safeUrl(r.html_url))}" target="_blank" rel="noopener">
        <div style="min-width:0;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <span class="mono" style="font-size:11px;color:var(--accent-sky);"><i class="fa-brands fa-github"></i> REPOSITORY</span>
            <span class="mono" style="font-size:11px;color:#fbbf24;"><i class="fa-solid fa-star"></i> ${r.stargazers_count || 0}</span>
          </div>
          <h4 style="font-size:16px;font-weight:700;color:#ffffff;margin-bottom:6px;">${esc(cleanRepoName(r.name))}</h4>
          <p class="gh-repo-desc" title="${esc(descText)}">${esc(descText)}</p>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;padding-top:10px;border-top:1px solid rgba(147,197,253,0.12);">
          <span class="mono" style="font-size:11px;color:#cbdcf2;"><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${langDotColor(r.language)};margin-right:6px;"></span>${esc(r.language || 'Python')}</span>
          <span class="mono" style="font-size:11px;color:var(--accent-sky);">${openLabel} <i class="fa-solid fa-arrow-up-right-from-square"></i></span>
        </div>
      </a>
    `;
    })
    .join('');
}

function renderGitHubSkeleton() {
  const grid = document.getElementById('other-gh-grid');
  if (!grid) return;
  grid.innerHTML = Array.from({ length: 6 })
    .map(
      () => `
      <div class="gh-repo-card gh-repo-skeleton" aria-hidden="true">
        <div>
          <div style="display:flex;justify-content:space-between;margin-bottom:12px;">
            <span class="sk-bar" style="width:78px;height:12px;"></span>
            <span class="sk-bar" style="width:32px;height:12px;"></span>
          </div>
          <span class="sk-bar" style="width:70%;height:18px;margin-bottom:10px;"></span>
          <span class="sk-bar" style="width:94%;height:13px;"></span>
        </div>
        <div style="display:flex;justify-content:space-between;padding-top:10px;border-top:1px solid rgba(147,197,253,0.12);">
          <span class="sk-bar" style="width:64px;height:12px;"></span>
          <span class="sk-bar" style="width:68px;height:12px;"></span>
        </div>
      </div>
    `
    )
    .join('');
}

export async function loadGitHubOtherProjects(username = 'dapp-eng', lang = 'en') {
  const cached = readRepoCache(username);

  // Cache masih segar: tanpa request sama sekali.
  if (cached?.fresh) {
    cachedRepos = cached.repos;
    renderGitHubReposList(lang);
    return;
  }

  // Cache basi tetap ditampilkan dulu; kalau tidak ada, baru skeleton.
  if (cached) {
    cachedRepos = cached.repos;
    renderGitHubReposList(lang);
  } else {
    renderGitHubSkeleton();
  }

  let repos = null;
  try {
    const res = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=9`);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        repos = data.filter((r) => !r.fork).slice(0, 6);
      }
    }
  } catch {
    repos = null;
  }

  // API gagal / kena rate limit: pakai cache basi, baru fallback statis.
  if (!repos) {
    if (!cached) {
      cachedRepos = FALLBACK_REPOS.map((r) => ({ ...r, readmeLine: '' }));
      renderGitHubReposList(lang);
    }
    return;
  }

  cachedRepos = repos.map((r) => ({ ...r, readmeLine: '' }));
  renderGitHubReposList(lang);

  const readmeResults = await Promise.allSettled(
    cachedRepos.map((r) => fetchRepoReadmeLine(username, r))
  );
  cachedRepos = cachedRepos.map((r, i) => ({
    ...r,
    readmeLine: readmeResults[i].status === 'fulfilled' ? readmeResults[i].value : ''
  }));
  renderGitHubReposList(lang);
  writeRepoCache(username, cachedRepos);
}
