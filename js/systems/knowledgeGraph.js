export function createKnowledgeGraphData() {
  const colors = {
    skill: '#1d6fe8',
    project: '#38bdf8',
    experience: '#10b981',
    tool: '#f59e0b'
  };

  const nodes = [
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

  const links = [
    ['s_gnn', 'e_lab'], ['s_gnn', 't_neo'], ['s_gnn', 'p_talent'],
    ['s_ml', 'p_radensa'], ['s_ml', 'p_trace'], ['s_ml', 't_py'],
    ['s_geo', 'p_muara'], ['s_geo', 'p_geo'], ['s_geo', 'p_radensa'],
    ['s_nlp', 'p_tweet'], ['s_nlp', 'p_talent'], ['s_nlp', 't_py'],
    ['s_bi', 'e_jl'], ['s_bi', 't_looker'], ['s_bi', 'p_muara'],
    ['e_ta', 't_py'], ['e_ta', 't_sql'], ['p_talent', 't_sql'],
    ['p_tweet', 't_py'], ['p_radensa', 't_looker'], ['e_jl', 't_looker']
  ];

  return { colors, nodes, links };
}

export function initKnowledgeGraph(state) {
  const canvas = document.getElementById('kg-canvas');
  const tooltip = document.getElementById('kg-tooltip');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const { colors, nodes, links } = createKnowledgeGraphData();

  let activeFilter = 'all';
  let draggedNode = null;
  let hoveredNode = null;

  function initPositions() {
    const w = canvas.clientWidth || 720;
    const h = canvas.clientHeight || 440;
    nodes.forEach((n, i) => {
      const ang = (i / nodes.length) * Math.PI * 2;
      const rad = Math.min(w, h) * 0.31;
      n.x = w / 2 + Math.cos(ang) * rad;
      n.y = h / 2 + Math.sin(ang) * rad;
      n.vx = 0;
      n.vy = 0;
    });
  }

  function resize() {
    const parent = canvas.parentElement;
    if (!parent) return;
    canvas.width = parent.clientWidth;
    canvas.height = parent.clientHeight;
  }

  window.addEventListener('resize', resize);
  resize();
  initPositions();

  function isVisible(node) {
    return activeFilter === 'all' || node.group === activeFilter;
  }

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const hit = nodes.find((n) => isVisible(n) && Math.hypot(n.x - mx, n.y - my) < 22);
    if (hit) draggedNode = hit;
  });

  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    if (draggedNode) {
      draggedNode.x = Math.max(30, Math.min(canvas.width - 30, mx));
      draggedNode.y = Math.max(30, Math.min(canvas.height - 30, my));
      draggedNode.vx = 0;
      draggedNode.vy = 0;
      return;
    }

    const hit = nodes.find((n) => isVisible(n) && Math.hypot(n.x - mx, n.y - my) < 20);
    hoveredNode = hit || null;
    canvas.style.cursor = hit ? 'pointer' : 'default';

    if (tooltip) {
      if (hit) {
        tooltip.querySelector('strong').textContent = hit.label;
        tooltip.querySelector('span').textContent = hit.desc;
        tooltip.style.left = `${Math.min(canvas.width - 230, mx + 14)}px`;
        tooltip.style.top = `${Math.max(12, my - 10)}px`;
        tooltip.classList.add('visible');
      } else {
        tooltip.classList.remove('visible');
      }
    }
  });

  window.addEventListener('pointerup', () => {
    draggedNode = null;
  });

  document.querySelectorAll('[data-kg-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFilter = btn.dataset.kgFilter;
      document.querySelectorAll('[data-kg-filter]').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  document.getElementById('kg-reset-btn')?.addEventListener('click', () => {
    activeFilter = 'all';
    document.querySelectorAll('[data-kg-filter]').forEach((b) => b.classList.toggle('active', b.dataset.kgFilter === 'all'));
    initPositions();
  });

  let kgVisible = true;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      kgVisible = entries.some((e) => e.isIntersecting);
    }, { rootMargin: '120px' }).observe(canvas);
  }

  function tick() {
    requestAnimationFrame(tick);
    if (!kgVisible) return;
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;

    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      if (!isVisible(a) || a === draggedNode) continue;
      a.vx += (cx - a.x) * 0.0028;
      a.vy += (cy - a.y) * 0.0028;

      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        if (!isVisible(b)) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.max(Math.hypot(dx, dy), 1);
        if (dist < 135) {
          const force = (135 - dist) * 0.015;
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;
          a.vx -= fx;
          a.vy -= fy;
          b.vx += fx;
          b.vy += fy;
        }
      }
    }

    links.forEach(([idA, idB]) => {
      const a = nodeMap.get(idA);
      const b = nodeMap.get(idB);
      if (!a || !b || !isVisible(a) || !isVisible(b)) return;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.max(Math.hypot(dx, dy), 1);
      const diff = (dist - 120) * 0.004;
      const fx = (dx / dist) * diff;
      const fy = (dy / dist) * diff;
      if (a !== draggedNode) { a.vx += fx; a.vy += fy; }
      if (b !== draggedNode) { b.vx -= fx; b.vy -= fy; }
    });

    nodes.forEach((n) => {
      if (n === draggedNode) return;
      n.vx *= 0.86;
      n.vy *= 0.86;
      n.x = Math.max(44, Math.min(w - 44, n.x + n.vx));
      n.y = Math.max(36, Math.min(h - 36, n.y + n.vy));
    });

    ctx.clearRect(0, 0, w, h);

    links.forEach(([idA, idB]) => {
      const a = nodeMap.get(idA);
      const b = nodeMap.get(idB);
      if (!a || !b || !isVisible(a) || !isVisible(b)) return;
      const active = hoveredNode && (hoveredNode === a || hoveredNode === b);
      ctx.strokeStyle = active ? 'rgba(251, 191, 36, 0.82)' : 'rgba(147, 197, 253, 0.24)';
      ctx.lineWidth = active ? 2.2 : 1.15;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    });

    nodes.forEach((n) => {
      if (!isVisible(n)) return;
      const r = n === hoveredNode ? 13 : 9.5;
      ctx.beginPath();
      ctx.arc(n.x, n.y, r + 4, 0, Math.PI * 2);
      ctx.fillStyle = `${colors[n.group]}33`;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
      ctx.fillStyle = colors[n.group];
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#e2eefb';
      ctx.font = '600 11px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(n.label, n.x, n.y + r + 15);
    });
  }
  tick();
}
