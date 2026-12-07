/**
 * Pure SVG data-visualization helpers for THE GENERAL v2 Zero-Clutter UI.
 * All graphics are generated from live career, duty, service, and leaderboard state.
 */

const clampNum = (v, lo, hi) => Math.max(lo, Math.min(hi, Number(v) || 0));

/** Render a smooth SVG area chart for evaluation score trend against promotion cutoff. */
export function evalTrendSVG(scores, cutoff, avg) {
  const pts = scores && scores.length ? scores : [avg || 70];
  const W = 480;
  const H = 185;
  const padX = 24;
  const minY = 26;
  const maxY = 154;
  const toY = (val) => maxY - (clampNum(val, 25, 100) - 25) / 75 * (maxY - minY);
  const cutY = toY(cutoff || 55);

  const coords = pts.length === 1
    ? [[padX, toY(pts[0])], [W - padX, toY(pts[0])]]
    : pts.map((v, i) => [padX + (i / (pts.length - 1)) * (W - padX * 2), toY(v)]);

  const lineD = coords.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const areaD = `${lineD} L${coords[coords.length - 1][0].toFixed(1)},${maxY} L${coords[0][0].toFixed(1)},${maxY} Z`;
  const [lx, ly] = coords[coords.length - 1];
  const latest = Math.round(pts[pts.length - 1]);

  return `<svg viewBox="0 0 ${W} ${H}" width="100%" class="v2-svg-chart" role="img" aria-label="근무평정 추세 및 커트라인">
    <defs>
      <linearGradient id="v2EvalGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#3B82F6" stop-opacity="0.38"/>
        <stop offset="100%" stop-color="#3B82F6" stop-opacity="0.02"/>
      </linearGradient>
    </defs>
    <line x1="${padX}" y1="${cutY.toFixed(1)}" x2="${W - padX}" y2="${cutY.toFixed(1)}" stroke="rgba(248,113,113,0.48)" stroke-dasharray="5 5"/>
    <text x="${padX + 4}" y="${Math.max(14, cutY - 6).toFixed(1)}" fill="#FCA5A5" font-size="10.5" font-weight="700">진급 커트라인 (${Math.round(cutoff || 55)}점)</text>
    <line x1="${padX}" y1="54" x2="${W - padX}" y2="54" stroke="rgba(255,255,255,0.06)"/>
    <path d="${areaD}" fill="url(#v2EvalGrad)"/>
    <path d="${lineD}" fill="none" stroke="#60A5FA" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    ${coords.slice(0, -1).map(([cx, cy]) => `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="2.8" fill="#93C5FD" opacity="0.72"/>`).join("")}
    <circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="5.5" fill="#071324" stroke="#7DD3FC" stroke-width="3"/>
    <text x="${lx.toFixed(1)}" y="${Math.max(16, ly - 11).toFixed(1)}" text-anchor="end" fill="#7DD3FC" font-size="11.5" font-weight="900">${latest}점</text>
    <text x="${padX}" y="${H - 8}" fill="#64748B" font-size="10">초기</text>
    <text x="${W / 2}" y="${H - 8}" text-anchor="middle" fill="#64748B" font-size="10">${pts.length}회 평정 누적</text>
    <text x="${W - padX}" y="${H - 8}" text-anchor="end" fill="#CBD5E1" font-size="10" font-weight="700">현재</text>
  </svg>`;
}

/** Render a 5-axis commander capability radar chart from live duty stats. */
export function commandRadarSVG({ rep = 55, morale = 72, avg = 70, tension = 30, xpPct = 20 }) {
  const axes = [
    { label: "평판", val: clampNum(rep, 10, 100) },
    { label: "사기", val: clampNum(morale, 10, 100) },
    { label: "진급", val: clampNum(xpPct * 0.65 + 35, 15, 100) },
    { label: "안정", val: clampNum(100 - tension * 0.75, 15, 100) },
    { label: "평정", val: clampNum(avg || 65, 15, 100) },
  ];
  const R = 74;
  const ptAt = (i, r) => {
    const ang = -Math.PI / 2 + i * (Math.PI * 2 / 5);
    return [r * Math.cos(ang), r * Math.sin(ang)];
  };
  const ring = (frac) => axes.map((_, i) => ptAt(i, R * frac).map((n) => n.toFixed(1)).join(",")).join(" ");
  const poly = axes.map((a, i) => ptAt(i, R * (a.val / 100)).map((n) => n.toFixed(1)).join(",")).join(" ");
  const labels = axes.map((a, i) => {
    const [lx, ly] = ptAt(i, R + 22);
    const anchor = Math.abs(lx) < 10 ? "middle" : lx > 0 ? "start" : "end";
    return `<text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="${anchor}" fill="#E2E8F0" font-size="11" font-weight="700">${a.label} ${Math.round(a.val)}</text>`;
  }).join("");
  const spokes = axes.map((_, i) => {
    const [sx, sy] = ptAt(i, R);
    return `<line x1="0" y1="0" x2="${sx.toFixed(1)}" y2="${sy.toFixed(1)}" stroke="rgba(255,255,255,0.08)"/>`;
  }).join("");

  return `<svg viewBox="0 0 300 228" width="100%" class="v2-svg-radar" role="img" aria-label="5대 지휘 역량 밸런스">
    <g transform="translate(150,118)">
      <polygon points="${ring(1)}" fill="none" stroke="rgba(255,255,255,0.11)" stroke-width="1"/>
      <polygon points="${ring(0.66)}" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>
      <polygon points="${ring(0.33)}" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="1"/>
      ${spokes}
      <polygon points="${poly}" fill="rgba(59,130,246,0.28)" stroke="#60A5FA" stroke-width="2.5" stroke-linejoin="round"/>
      ${labels}
    </g>
  </svg>`;
}

/** Render circular donut progress gauge for promotion requirement completion. */
export function promoDonutSVG(pct, labelTop, labelSub) {
  const p = clampNum(pct, 0, 100);
  const c = 157;
  const offset = (c * (1 - p / 100)).toFixed(1);
  return `<div class="v2-donut-box">
    <svg viewBox="0 0 64 64" width="54" height="54" aria-hidden="true">
      <circle cx="32" cy="32" r="25" fill="none" stroke="rgba(255,255,255,0.10)" stroke-width="6"/>
      <circle cx="32" cy="32" r="25" fill="none" stroke="#F5D076" stroke-width="6" stroke-dasharray="${c}" stroke-dashoffset="${offset}" stroke-linecap="round" transform="rotate(-90 32 32)"/>
      <text x="32" y="36" text-anchor="middle" fill="#FFFFFF" font-size="12.5" font-weight="900">${Math.round(p)}%</text>
    </svg>
    <div class="v2-donut-meta">
      <div class="v2-donut-k">${labelTop}</div>
      <div class="v2-donut-v">${labelSub}</div>
    </div>
  </div>`;
}

/** Render 11-stage horizontal rank growth stepper. */
export function rankStepperHTML(ranks, currentGrade, isMinister, rankLabelFn, svk) {
  const steps = ranks.map((_, i) => ({
    label: rankLabelFn(i, svk),
    done: i < currentGrade || isMinister,
    cur: !isMinister && i === currentGrade,
  }));
  return `<div class="v2-stepper">${steps.map((st, i) => `
    <div class="v2-step-item">
      <div class="v2-step-col">
        <div class="v2-step-dot ${st.done ? "done" : st.cur ? "cur" : ""}">${st.done ? "✓" : i + 1}</div>
        <div class="v2-step-lbl ${st.cur ? "cur" : st.done ? "done" : ""}">${st.label}</div>
      </div>
      ${i < steps.length - 1 ? `<div class="v2-step-line ${st.done ? "done" : ""}"></div>` : ""}
    </div>`).join("")}</div>`;
}

/** Render horizontal comparison bar chart of player vs 5 academy rivals. */
export function rivalBenchmarkHTML(playerName, playerRank, playerScore, rivals, us, rankLabelFn, svk) {
  const entries = [
    { name: `★ ${playerName} (나)`, sub: playerRank, score: clampNum(playerScore || 65, 20, 100), me: true },
    ...(rivals || []).map((r, i) => ({
      name: r.nm || r.name || `동기 ${i + 1}`,
      sub: r.retired ? "전역" : rankLabelFn(r.g, svk),
      score: clampNum(52 + (r.g || 0) * 5 + ((r.rel || 50) - 50) * 0.25, 25, 99),
      me: false,
      retired: !!r.retired,
    })),
  ].sort((a, b) => b.score - a.score);

  return `<div class="v2-bar-list">${entries.map((it) => `
    <div class="v2-bar-row${it.me ? " me" : ""}">
      <div class="v2-bar-name">${it.name} <small>${it.sub}</small></div>
      <div class="v2-bar-trk"><div class="v2-bar-val" style="width:${Math.round(it.score)}%;background:${it.me ? "linear-gradient(90deg,#3B82F6,#34D399)" : it.retired ? "#475569" : "#F5D076"}"></div></div>
      <b class="v2-bar-num">${Math.round(it.score)}</b>
    </div>`).join("")}</div>`;
}

/** Render mandatory / age retirement horizontal gauge card content. */
export function serviceHorizonSVG(elapsedMonths, limitMonths, minYearsLabel, ageNow, ageLimit) {
  const W = 460;
  const maxM = Math.max(limitMonths || 120, elapsedMonths + 12, 120);
  const ratio = clampNum(elapsedMonths / maxM, 0.04, 1);
  const markerX = 20 + ratio * 420;
  return `<svg viewBox="0 0 ${W} 102" width="100%" role="img" aria-label="복무 및 법정 정년 진행도">
    <defs><linearGradient id="v2SvcGrad" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#3B82F6"/><stop offset="100%" stop-color="#34D399"/></linearGradient></defs>
    <rect x="20" y="38" width="420" height="16" rx="8" fill="rgba(255,255,255,0.08)"/>
    <rect x="20" y="38" width="${(ratio * 420).toFixed(1)}" height="16" rx="8" fill="url(#v2SvcGrad)"/>
    <line x1="${markerX.toFixed(1)}" y1="26" x2="${markerX.toFixed(1)}" y2="66" stroke="#F5D076" stroke-width="2.5"/>
    <text x="${Math.min(350, Math.max(85, markerX)).toFixed(1)}" y="19" text-anchor="middle" fill="#FDE68A" font-size="11" font-weight="800">현재 만 ${ageNow}세 (${minYearsLabel})</text>
    <line x1="436" y1="26" x2="436" y2="66" stroke="#F87171" stroke-dasharray="4 3" stroke-width="2"/>
    <text x="438" y="84" text-anchor="end" fill="#FCA5A5" font-size="11" font-weight="700">${ageLimit || "법정 정년 상한"}</text>
  </svg>`;
}

/** Render normal-distribution percentile curve SVG for Global Ranking. */
export function rankingDistributionSVG(rows, myPid, myScoreVal) {
  const W = 420;
  const H = 204;
  const scores = (rows || []).map((r) => Number(r.board_avg || 0)).filter((v) => v > 0);
  const mean = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 72;
  const meRow = (rows || []).find((r) => r.player_id === myPid);
  const myS = Number(meRow?.board_avg || myScoreVal || mean);
  const sorted = [...scores].sort((a, b) => b - a);
  const rankIdx = sorted.findIndex((s) => myS >= s);
  const pctTop = scores.length ? Math.max(1, Math.round(((rankIdx < 0 ? scores.length : rankIdx + 1) / scores.length) * 100)) : 50;

  // Map score z in [-2.6, +2.6] across x=[24..396]
  const sd = 12;
  const z = clampNum((myS - mean) / sd, -2.4, 2.4);
  const markerX = 210 + (z / 2.6) * 176;
  const bellY = (px) => {
    const t = ((px - 210) / 176) * 2.6;
    return 170 - Math.exp(-0.5 * t * t) * 116;
  };
  const samples = [];
  for (let x = 24; x <= 396; x += 12) samples.push([x, bellY(x)]);
  const lineD = samples.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x},${y.toFixed(1)}`).join(" ");
  const areaD = `${lineD} L396,170 L24,170 Z`;
  const myY = bellY(markerX);

  return {
    pctTop,
    svg: `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="글로벌 플레이어 점수 분포">
      <defs><linearGradient id="v2BellF" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#3B82F6" stop-opacity="0.36"/><stop offset="100%" stop-color="#3B82F6" stop-opacity="0.02"/></linearGradient></defs>
      <path d="${areaD}" fill="url(#v2BellF)"/>
      <path d="${lineD}" fill="none" stroke="#60A5FA" stroke-width="3" stroke-linecap="round"/>
      <line x1="${markerX.toFixed(1)}" y1="28" x2="${markerX.toFixed(1)}" y2="170" stroke="#F5D076" stroke-width="2" stroke-dasharray="4 4"/>
      <circle cx="${markerX.toFixed(1)}" cy="${myY.toFixed(1)}" r="6" fill="#071324" stroke="#F5D076" stroke-width="3"/>
      <text x="${Math.min(350, Math.max(70, markerX)).toFixed(1)}" y="19" text-anchor="middle" fill="#FDE68A" font-size="11" font-weight="800">내 점수 ${myS.toFixed(1)}점 (상위 ${pctTop}%)</text>
      <text x="210" y="192" text-anchor="middle" fill="#64748B" font-size="10.5">전체 평균 (${mean.toFixed(1)}점)</text>
    </svg>`,
  };
}
