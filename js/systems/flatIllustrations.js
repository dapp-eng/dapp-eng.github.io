export function createFlatAnimationSVG(type = 'ml') {
  const scenes = {
    ml: `
      <svg class="flat-anim-svg" viewBox="0 0 360 200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bgml" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#082347"/>
            <stop offset="100%" stop-color="#144b8f"/>
          </linearGradient>
        </defs>
        <rect width="360" height="200" fill="url(#bgml)"/>
        <g stroke="rgba(186,230,253,0.14)" stroke-width="1">
          <line x1="0" y1="45" x2="360" y2="45"/><line x1="0" y1="95" x2="360" y2="95"/><line x1="0" y1="145" x2="360" y2="145"/>
          <line x1="72" y1="0" x2="72" y2="200"/><line x1="144" y1="0" x2="144" y2="200"/><line x1="216" y1="0" x2="216" y2="200"/><line x1="288" y1="0" x2="288" y2="200"/>
        </g>
        <path class="flat-dash" d="M 38 156 Q 110 132 170 90 T 322 40" fill="none" stroke="#38bdf8" stroke-width="3.5" stroke-linecap="round"/>
        <g class="flat-float">
          <rect x="48" y="114" width="24" height="48" rx="6" fill="#60a5fa"/>
          <rect x="92" y="96" width="24" height="66" rx="6" fill="#38bdf8"/>
          <rect x="136" y="76" width="24" height="86" rx="6" fill="#93c5fd"/>
          <rect x="180" y="58" width="24" height="104" rx="6" fill="#fbbf24"/>
          <rect x="224" y="46" width="24" height="116" rx="6" fill="#38bdf8"/>
        </g>
        <circle class="flat-pulse" cx="296" cy="54" r="14" fill="#fbbf24"/>
        <rect x="20" y="18" width="96" height="22" rx="11" fill="rgba(255,255,255,0.14)"/>
        <text x="68" y="33" text-anchor="middle" fill="#e0f2fe" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700">MODEL FIT</text>
      </svg>
    `,
    graph: `
      <svg class="flat-anim-svg" viewBox="0 0 360 200" xmlns="http://www.w3.org/2000/svg">
        <rect width="360" height="200" fill="#09254a"/>
        <g stroke="#38bdf8" stroke-width="2" opacity="0.7">
          <line class="flat-dash" x1="88" y1="62" x2="180" y2="100"/>
          <line class="flat-dash" x1="272" y1="60" x2="180" y2="100"/>
          <line class="flat-dash" x1="104" y1="150" x2="180" y2="100"/>
          <line class="flat-dash" x1="258" y1="148" x2="180" y2="100"/>
          <line x1="88" y1="62" x2="272" y2="60"/>
        </g>
        <g class="flat-float">
          <circle cx="88" cy="62" r="16" fill="#1d6fe8" stroke="#bae6fd" stroke-width="3"/>
          <circle cx="272" cy="60" r="16" fill="#0284c7" stroke="#bae6fd" stroke-width="3"/>
          <circle cx="104" cy="150" r="14" fill="#0ea5e9" stroke="#bae6fd" stroke-width="3"/>
          <circle cx="258" cy="148" r="15" fill="#10b981" stroke="#bae6fd" stroke-width="3"/>
        </g>
        <circle class="flat-pulse" cx="180" cy="100" r="24" fill="#fbbf24" stroke="#ffffff" stroke-width="3.5"/>
        <text x="180" y="104" text-anchor="middle" fill="#0b2239" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">GNN</text>
      </svg>
    `,
    geo: `
      <svg class="flat-anim-svg" viewBox="0 0 360 200" xmlns="http://www.w3.org/2000/svg">
        <rect width="360" height="200" fill="#0b2e59"/>
        <path d="M 36 132 Q 96 72 164 112 T 322 76" fill="none" stroke="rgba(147,197,253,0.32)" stroke-width="24" stroke-linecap="round"/>
        <path class="flat-dash" d="M 48 132 Q 112 72 178 106 T 310 74" fill="none" stroke="#fbbf24" stroke-width="3" stroke-linecap="round"/>
        <g class="flat-float">
          <circle cx="96" cy="94" r="9" fill="#38bdf8" stroke="#ffffff" stroke-width="2.5"/>
          <circle cx="180" cy="106" r="11" fill="#fbbf24" stroke="#ffffff" stroke-width="2.5"/>
          <circle cx="268" cy="84" r="9" fill="#10b981" stroke="#ffffff" stroke-width="2.5"/>
        </g>
        <circle class="flat-pulse" cx="180" cy="106" r="26" fill="none" stroke="#fbbf24" stroke-width="2"/>
        <rect x="20" y="18" width="120" height="22" rx="11" fill="rgba(255,255,255,0.14)"/>
        <text x="80" y="33" text-anchor="middle" fill="#e0f2fe" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700">SPATIAL ROUTE</text>
      </svg>
    `,
    nlp: `
      <svg class="flat-anim-svg" viewBox="0 0 360 200" xmlns="http://www.w3.org/2000/svg">
        <rect width="360" height="200" fill="#0c3160"/>
        <g class="flat-float">
          <rect x="44" y="40" width="150" height="44" rx="12" fill="#1d6fe8"/>
          <rect x="58" y="54" width="84" height="6" rx="3" fill="#e0f2fe"/>
          <rect x="58" y="66" width="112" height="6" rx="3" fill="#93c5fd"/>
          <rect x="166" y="108" width="150" height="44" rx="12" fill="#0ea5e9"/>
          <rect x="180" y="122" width="96" height="6" rx="3" fill="#ffffff"/>
          <rect x="180" y="134" width="72" height="6" rx="3" fill="#e0f2fe"/>
        </g>
        <circle class="flat-pulse" cx="272" cy="62" r="18" fill="#fbbf24"/>
        <text x="272" y="66" text-anchor="middle" fill="#0b2239" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700">NLP</text>
      </svg>
    `,
    bi: `
      <svg class="flat-anim-svg" viewBox="0 0 360 200" xmlns="http://www.w3.org/2000/svg">
        <rect width="360" height="200" fill="#0a2950"/>
        <rect x="34" y="28" width="292" height="144" rx="14" fill="rgba(255,255,255,0.08)" stroke="rgba(147,197,253,0.28)"/>
        <g class="flat-float">
          <rect x="54" y="48" width="78" height="42" rx="8" fill="#1d6fe8"/>
          <rect x="142" y="48" width="78" height="42" rx="8" fill="#0ea5e9"/>
          <rect x="230" y="48" width="76" height="42" rx="8" fill="#fbbf24"/>
        </g>
        <path class="flat-dash" d="M 56 146 L 114 126 L 166 134 L 224 108 L 302 116" fill="none" stroke="#38bdf8" stroke-width="3.5" stroke-linecap="round"/>
      </svg>
    `,
    vision: `
      <svg class="flat-anim-svg" viewBox="0 0 360 200" xmlns="http://www.w3.org/2000/svg">
        <rect width="360" height="200" fill="#082142"/>
        <rect x="90" y="34" width="180" height="132" rx="14" fill="rgba(56,189,248,0.12)" stroke="#38bdf8" stroke-width="2" stroke-dasharray="8 6"/>
        <g class="flat-pulse">
          <circle cx="180" cy="100" r="36" fill="none" stroke="#fbbf24" stroke-width="3"/>
          <circle cx="180" cy="100" r="14" fill="#38bdf8"/>
        </g>
        <line class="flat-float" x1="76" y1="100" x2="284" y2="100" stroke="#93c5fd" stroke-width="2" opacity="0.7"/>
      </svg>
    `,
    uiux: `
      <svg class="flat-anim-svg" viewBox="0 0 360 200" xmlns="http://www.w3.org/2000/svg">
        <rect width="360" height="200" fill="#0f3566"/>
        <g class="flat-float">
          <rect x="128" y="24" width="104" height="152" rx="18" fill="#ffffff"/>
          <rect x="140" y="42" width="80" height="36" rx="8" fill="#1d6fe8"/>
          <rect x="140" y="88" width="80" height="12" rx="6" fill="#cbd5e1"/>
          <rect x="140" y="108" width="56" height="12" rx="6" fill="#cbd5e1"/>
          <rect x="140" y="132" width="80" height="26" rx="13" fill="#fbbf24"/>
        </g>
      </svg>
    `,
    engineering: `
      <svg class="flat-anim-svg" viewBox="0 0 360 200" xmlns="http://www.w3.org/2000/svg">
        <rect width="360" height="200" fill="#08264c"/>
        <g class="flat-float">
          <ellipse cx="96" cy="70" rx="34" ry="12" fill="#38bdf8"/>
          <path d="M62 70 V126 C62 134 130 134 130 126 V70" fill="#1d6fe8"/>
          <ellipse cx="96" cy="70" rx="34" ry="12" fill="#7dd3fc"/>
        </g>
        <path class="flat-dash" d="M138 98 H222" stroke="#fbbf24" stroke-width="4" stroke-linecap="round"/>
        <g class="flat-pulse">
          <rect x="232" y="64" width="76" height="68" rx="12" fill="#10b981"/>
          <rect x="246" y="82" width="48" height="8" rx="4" fill="#ffffff"/>
          <rect x="246" y="98" width="34" height="8" rx="4" fill="#d1fae5"/>
        </g>
      </svg>
    `,
    award: `
      <svg class="flat-anim-svg" viewBox="0 0 360 200" xmlns="http://www.w3.org/2000/svg">
        <rect width="360" height="200" fill="#0b284d"/>
        <circle class="flat-pulse" cx="180" cy="84" r="42" fill="#fbbf24" stroke="#fef3c7" stroke-width="4"/>
        <path d="M158 122 L144 176 L180 156 L216 176 L202 122 Z" fill="#1d6fe8"/>
        <circle class="flat-float" cx="92" cy="54" r="6" fill="#38bdf8"/>
        <circle class="flat-float" cx="272" cy="58" r="8" fill="#10b981"/>
        <text x="180" y="90" text-anchor="middle" fill="#0b2239" font-family="JetBrains Mono, monospace" font-size="14" font-weight="700">#1</text>
      </svg>
    `,
    exp: `
      <svg class="flat-anim-svg" viewBox="0 0 360 200" xmlns="http://www.w3.org/2000/svg">
        <rect width="360" height="200" fill="#0c2f5c"/>
        <g class="flat-float">
          <rect x="66" y="44" width="228" height="116" rx="14" fill="#ffffff"/>
          <rect x="86" y="64" width="90" height="14" rx="7" fill="#1d6fe8"/>
          <rect x="86" y="92" width="180" height="10" rx="5" fill="#cbd5e1"/>
          <rect x="86" y="112" width="144" height="10" rx="5" fill="#cbd5e1"/>
          <circle cx="256" cy="70" r="14" fill="#10b981"/>
        </g>
      </svg>
    `
  };
  return scenes[type] || scenes.ml;
}
