export function initMiniGamesHub() {
  const modal = document.getElementById('games-modal');
  const openBtn = document.getElementById('fab-games-btn');
  const closeBtn = document.getElementById('games-modal-close');
  const body = document.getElementById('games-modal-body');

  if (!modal || !openBtn || !body) return;

  let cleanupCurrent = null;

  function closeHub() {
    if (typeof cleanupCurrent === 'function') {
      cleanupCurrent();
      cleanupCurrent = null;
    }
    modal.classList.remove('open');
  }

  function renderMenu() {
    if (typeof cleanupCurrent === 'function') {
      cleanupCurrent();
      cleanupCurrent = null;
    }
    body.innerHTML = `
      <p style="color:var(--text-secondary);font-size:14px;margin-bottom:18px;">Sharpen statistical intuition and ML coding speed with two focused Data Science challenges.</p>
      <div class="games-hub-grid">
        <div class="game-select-card" data-game="r2">
          <div class="game-card-top">
            <div class="game-card-icon" style="background:rgba(5,150,105,0.14);color:var(--accent-emerald);">
              <i class="fa-solid fa-chart-line"></i>
            </div>
            <span class="game-tag-pill">STATISTICS · 5 ROUNDS</span>
          </div>
          <strong style="display:block;font-size:17px;margin-bottom:6px;">R² Correlation Guesser</strong>
          <p style="font-size:13px;color:var(--text-secondary);line-height:1.5;margin-bottom:14px;">Inspect live scatter plots, lock your R² prediction, and reveal the true OLS fit line.</p>
          <span class="game-play-link">Launch Challenge <i class="fa-solid fa-arrow-right"></i></span>
        </div>

        <div class="game-select-card" data-game="typing">
          <div class="game-card-top">
            <div class="game-card-icon" style="background:rgba(14,165,233,0.14);color:var(--accent-cyan);">
              <i class="fa-solid fa-terminal"></i>
            </div>
            <span class="game-tag-pill">CODE SPRINT · WPM</span>
          </div>
          <strong style="display:block;font-size:17px;margin-bottom:6px;">Python Syntax Sprint</strong>
          <p style="font-size:13px;color:var(--text-secondary);line-height:1.5;margin-bottom:14px;">Type LightGBM, PyTorch GCN, and Pandas snippets with real time WPM and syntax error tracking.</p>
          <span class="game-play-link">Launch Challenge <i class="fa-solid fa-arrow-right"></i></span>
        </div>
      </div>
    `;

    body.querySelectorAll('[data-game]').forEach((card) => {
      card.addEventListener('click', () => launchGame(card.dataset.game));
    });
  }

  function launchGame(id) {
    if (id === 'r2') startR2();
    else startTyping();
  }

  function startR2() {
    let round = 1;
    let totalPts = 0;
    let targetR2 = 0.75;
    let currentPts = [];
    let awaitingNext = false;

    body.innerHTML = `
      <div class="game-hud">
        <button class="btn btn-secondary btn-sm" id="game-back-btn"><i class="fa-solid fa-arrow-left"></i> Hub</button>
        <div class="game-hud-pills">
          <span class="hud-stat-chip">ROUND <strong id="r2-round">1</strong> / 5</span>
          <span class="hud-stat-chip">SCORE <strong id="r2-pts">0</strong></span>
        </div>
      </div>

      <div class="r2-progress-dots" id="r2-dots">
        <span class="active"></span><span></span><span></span><span></span><span></span>
      </div>

      <div class="game-stage-box">
        <canvas id="r2-canvas" class="game-canvas" width="520" height="270"></canvas>

        <div class="r2-control-row">
          <div style="flex:1;min-width:190px;">
            <div style="display:flex;justify-content:space-between;margin-bottom:6px;font-size:12px;" class="mono">
              <span style="color:#9cb7d9;">Your Predicted R²</span>
              <strong id="r2-val" style="color:#38bdf8;font-size:15px;">0.50</strong>
            </div>
            <input type="range" id="r2-slider" min="0.05" max="0.99" step="0.01" value="0.50" style="width:100%;accent-color:#38bdf8;">
          </div>
          <button class="btn btn-primary btn-sm" id="r2-action-btn">Lock In Guess</button>
        </div>

        <div class="r2-result-card" id="r2-feedback">
          <span>Adjust the slider to estimate the linear variance explained (R²).</span>
        </div>
      </div>
    `;

    document.getElementById('game-back-btn').addEventListener('click', renderMenu);
    const canvas = document.getElementById('r2-canvas');
    const ctx = canvas.getContext('2d');
    const slider = document.getElementById('r2-slider');
    const valEl = document.getElementById('r2-val');
    const fbEl = document.getElementById('r2-feedback');
    const actionBtn = document.getElementById('r2-action-btn');
    const dots = document.querySelectorAll('#r2-dots span');

    function generateScatter() {
      targetR2 = Number((0.14 + Math.random() * 0.82).toFixed(2));
      const r = Math.sqrt(targetR2);
      currentPts = [];
      for (let i = 0; i < 48; i++) {
        const xNorm = 0.05 + (i / 47) * 0.9;
        const noise = (Math.random() - 0.5) * (1 - r) * 1.45;
        const yNorm = Math.max(0.06, Math.min(0.94, 0.14 + 0.72 * xNorm * r + noise + (1 - r) * 0.34));
        currentPts.push({ x: xNorm, y: yNorm });
      }
      drawPlot(false);
    }

    function drawPlot(showFit) {
      const padL = 42;
      const padR = 20;
      const padT = 18;
      const padB = 30;
      const pw = canvas.width - padL - padR;
      const ph = canvas.height - padT - padB;

      ctx.fillStyle = '#041022';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.strokeStyle = 'rgba(147, 197, 253, 0.1)';
      ctx.lineWidth = 1;
      for (let g = 0; g <= 4; g++) {
        const gx = padL + (pw * g) / 4;
        const gy = padT + (ph * g) / 4;
        ctx.beginPath();
        ctx.moveTo(gx, padT);
        ctx.lineTo(gx, padT + ph);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(padL, gy);
        ctx.lineTo(padL + pw, gy);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(147, 197, 253, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(padL, padT, pw, ph);

      ctx.fillStyle = '#8ab0db';
      ctx.font = '11px monospace';
      ctx.fillText('Y', 16, padT + 14);
      ctx.fillText('X Feature', padL + pw / 2 - 28, canvas.height - 8);

      let sumX = 0;
      let sumY = 0;
      let sumXY = 0;
      let sumXX = 0;
      currentPts.forEach((p) => {
        sumX += p.x;
        sumY += p.y;
        sumXY += p.x * p.y;
        sumXX += p.x * p.x;
      });
      const n = currentPts.length;
      const slope = (n * sumXY - sumX * sumY) / Math.max(n * sumXX - sumX * sumX, 0.0001);
      const intercept = (sumY - slope * sumX) / n;

      if (showFit) {
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(padL, padT + ph - intercept * ph);
        ctx.lineTo(padL + pw, padT + ph - (slope + intercept) * ph);
        ctx.stroke();
      }

      currentPts.forEach((p) => {
        const px = padL + p.x * pw;
        const py = padT + ph - p.y * ph;
        ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(px, py, 3.8, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    generateScatter();

    slider.addEventListener('input', () => {
      valEl.textContent = Number(slider.value).toFixed(2);
    });

    actionBtn.addEventListener('click', () => {
      if (awaitingNext) {
        if (round >= 5) {
          round = 1;
          totalPts = 0;
          document.getElementById('r2-pts').textContent = '0';
          dots.forEach((d, idx) => {
            d.className = idx === 0 ? 'active' : '';
          });
        } else {
          round += 1;
          dots.forEach((d, idx) => {
            d.className = idx < round - 1 ? 'done' : idx === round - 1 ? 'active' : '';
          });
        }
        document.getElementById('r2-round').textContent = String(round);
        awaitingNext = false;
        slider.disabled = false;
        actionBtn.textContent = 'Lock In Guess';
        fbEl.innerHTML = '<span>Adjust the slider to estimate the linear variance explained (R²).</span>';
        generateScatter();
        return;
      }

      const guess = Number(slider.value);
      const diff = Math.abs(guess - targetR2);
      const pts = Math.max(0, Math.round((1 - diff * 1.15) * 100));
      totalPts += pts;
      document.getElementById('r2-pts').textContent = String(totalPts);
      drawPlot(true);

      awaitingNext = true;
      slider.disabled = true;

      if (round < 5) {
        actionBtn.textContent = 'Next Scatter';
        fbEl.innerHTML = `
          <div><strong>Actual R²: ${targetR2.toFixed(2)}</strong> · Your Guess: ${guess.toFixed(2)}</div>
          <span class="hud-stat-chip">+${pts} pts · Error ${diff.toFixed(2)}</span>
        `;
      } else {
        dots[4].className = 'done';
        actionBtn.textContent = 'Play Again';
        const grade = totalPts >= 420 ? 'Statistical Ace' : totalPts >= 320 ? 'Sharp Analyst' : 'Keep Calibrating';
        fbEl.innerHTML = `
          <div><strong>Final Score: ${totalPts} / 500</strong> · ${grade}</div>
          <span class="hud-stat-chip">Last Actual R²: ${targetR2.toFixed(2)}</span>
        `;
      }
    });
  }

  function startTyping() {
    const snippets = [
      {
        label: 'LightGBM Regressor',
        code: 'model = LGBMRegressor(n_estimators=500, learning_rate=0.05)'
      },
      {
        label: 'PyTorch Graph Conv',
        code: 'x = F.relu(self.conv1(data.x, data.edge_index))'
      },
      {
        label: 'Pandas Group Aggregation',
        code: 'df.groupby("region")["demand"].agg(["mean", "std"]).reset_index()'
      },
      {
        label: 'Stratified CV Split',
        code: 'skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)'
      }
    ];

    let snippetIdx = 0;
    let started = 0;
    let finished = false;

    function renderTypingStage() {
      const snip = snippets[snippetIdx];
      started = 0;
      finished = false;

      body.innerHTML = `
        <div class="game-hud">
          <button class="btn btn-secondary btn-sm" id="game-back-btn"><i class="fa-solid fa-arrow-left"></i> Hub</button>
          <div class="game-hud-pills">
            <span class="hud-stat-chip hud-wpm-highlight"><i class="fa-solid fa-gauge-high"></i> WPM <strong id="type-wpm">0</strong></span>
            <span class="hud-stat-chip">ACC <strong id="type-acc">100%</strong></span>
            <span class="hud-stat-chip">PROGRESS <strong id="type-pct">0%</strong></span>
          </div>
        </div>

        <div class="snippet-tabs-row">
          ${snippets
            .map(
              (s, i) =>
                `<button class="snippet-pill ${i === snippetIdx ? 'active' : ''}" data-snip="${i}" type="button">${s.label}</button>`
            )
            .join('')}
        </div>

        <div class="game-stage-box">
          <div class="syntax-prompt-box" id="syntax-prompt-box"></div>
          <div class="stat-progress-track" style="margin:12px 0;">
            <div class="stat-progress-fill" id="type-progress-fill" style="width:0%;"></div>
          </div>
          <input id="type-input" class="form-control mono" type="text" autocomplete="off" spellcheck="false" placeholder="Start typing the Python line above..." style="background:#041022;color:#f0f7ff;border-color:rgba(56,189,248,0.35);">
          <div class="r2-result-card" id="type-status" style="margin-top:12px;">
            <span>Type every character accurately to complete the snippet.</span>
            <button class="btn btn-dark btn-sm" id="type-reset-btn" type="button"><i class="fa-solid fa-rotate-right"></i> Reset</button>
          </div>
        </div>
      `;

      document.getElementById('game-back-btn').addEventListener('click', renderMenu);
      body.querySelectorAll('[data-snip]').forEach((btn) => {
        btn.addEventListener('click', () => {
          snippetIdx = Number(btn.dataset.snip);
          renderTypingStage();
        });
      });

      const promptBox = document.getElementById('syntax-prompt-box');
      const input = document.getElementById('type-input');
      const wpmEl = document.getElementById('type-wpm');
      const accEl = document.getElementById('type-acc');
      const pctEl = document.getElementById('type-pct');
      const fillEl = document.getElementById('type-progress-fill');
      const statusEl = document.getElementById('type-status');
      const target = snip.code;

      function paintPrompt(typed) {
        let html = '';
        for (let i = 0; i < target.length; i++) {
          const ch = target[i] === '<' ? '&lt;' : target[i] === '>' ? '&gt;' : target[i];
          if (i < typed.length) {
            const cls = typed[i] === target[i] ? 'ch-ok' : 'ch-err';
            html += `<span class="${cls}">${ch}</span>`;
          } else if (i === typed.length) {
            html += `<span class="ch-cur">${ch}</span>`;
          } else {
            html += `<span class="ch-wait">${ch}</span>`;
          }
        }
        promptBox.innerHTML = html;
      }

      paintPrompt('');
      input.focus();

      document.getElementById('type-reset-btn')?.addEventListener('click', () => {
        renderTypingStage();
      });

      input.addEventListener('input', () => {
        if (finished) return;
        const val = input.value;
        if (!started && val.length > 0) started = performance.now();

        let correct = 0;
        for (let i = 0; i < val.length; i++) {
          if (val[i] === target[i]) correct += 1;
        }
        const mins = started ? Math.max((performance.now() - started) / 60000, 0.015) : 1;
        const wpm = started ? Math.round(correct / 5 / mins) : 0;
        const acc = val.length ? Math.round((correct / val.length) * 100) : 100;
        const pct = Math.min(100, Math.round((val.length / target.length) * 100));

        wpmEl.textContent = String(wpm);
        accEl.textContent = `${acc}%`;
        pctEl.textContent = `${pct}%`;
        fillEl.style.width = `${pct}%`;
        paintPrompt(val);

        if (val === target) {
          finished = true;
          input.disabled = true;
          statusEl.innerHTML = `
            <strong style="color:#34d399;">Completed at ${wpm} WPM (${acc}% accuracy)</strong>
            <button class="btn btn-primary btn-sm" id="type-next-btn" type="button">Next Snippet <i class="fa-solid fa-arrow-right"></i></button>
          `;
          document.getElementById('type-next-btn')?.addEventListener('click', () => {
            snippetIdx = (snippetIdx + 1) % snippets.length;
            renderTypingStage();
          });
        }
      });
    }

    renderTypingStage();
  }

  openBtn.addEventListener('click', () => {
    renderMenu();
    modal.classList.add('open');
  });
  closeBtn?.addEventListener('click', closeHub);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeHub();
  });
}
