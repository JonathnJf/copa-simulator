import type { SimulationStats } from './types.js';
import type { Standing } from './groups.js';

export interface GroupSection {
  name: string;
  standings: Standing[];
}

export interface ReportOptions {
  title: string;
  subtitle: string;
  nSimulations: number;
  elapsedSeconds: number;
  /** Já ordenado por probabilidade de título, descendente. */
  stats: SimulationStats[];
  groups?: GroupSection[];
}

export function renderReport(opts: ReportOptions): string {
  const { title, subtitle, nSimulations, elapsedSeconds, stats, groups } = opts;
  const top = stats[0];
  const domainMax = Math.min(100, Math.max(...stats.map((s) => s.champion), 1) * 1.15);

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>
  .viz-root {
    --surface-1:      #fcfcfb;
    --page-plane:     #f9f9f7;
    --text-primary:   #0b0b0b;
    --text-secondary: #52514e;
    --text-muted:     #898781;
    --gridline:       #e1e0d9;
    --baseline:       #c3c2b7;
    --border:         rgba(11,11,11,0.10);
    --series-1:       #2a78d6;
    --series-1-wash:  rgba(42,120,214,0.10);
  }
  @media (prefers-color-scheme: dark) {
    .viz-root {
      --surface-1:      #1a1a19;
      --page-plane:     #0d0d0d;
      --text-primary:   #ffffff;
      --text-secondary: #c3c2b7;
      --text-muted:     #898781;
      --gridline:       #2c2c2a;
      --baseline:       #383835;
      --border:         rgba(255,255,255,0.10);
      --series-1:       #3987e5;
      --series-1-wash:  rgba(57,135,229,0.14);
    }
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: var(--page-plane);
    color: var(--text-primary);
    font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
  }
  .viz-root { max-width: 960px; margin: 0 auto; padding: 32px 20px 64px; }
  h1 { font-size: 1.5rem; margin: 0 0 4px; }
  .subtitle { color: var(--text-secondary); margin: 0 0 28px; font-size: 0.95rem; }
  .card {
    background: var(--surface-1);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 20px 24px;
    margin-bottom: 24px;
  }
  .card h2 { font-size: 1.05rem; margin: 0 0 16px; }
  .kpi-row { display: flex; gap: 16px; flex-wrap: wrap; margin-bottom: 24px; }
  .kpi { flex: 1 1 180px; }
  .kpi .label { color: var(--text-secondary); font-size: 0.85rem; }
  .kpi .value { font-size: 1.7rem; font-weight: 600; margin-top: 2px; }
  .bar-row {
    display: grid;
    grid-template-columns: 140px 1fr 56px;
    align-items: center;
    gap: 10px;
    padding: 5px 0;
    border-radius: 6px;
  }
  .bar-row:focus-within, .bar-row:hover { background: var(--series-1-wash); outline: none; }
  .bar-row .name { font-size: 0.88rem; color: var(--text-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .bar-track { position: relative; height: 20px; background: transparent; border-bottom: 1px solid var(--gridline); }
  .bar-fill {
    position: absolute; left: 0; top: 0; bottom: 1px;
    background: var(--series-1);
    border-radius: 0 4px 4px 0;
  }
  .bar-row .pct { font-size: 0.85rem; color: var(--text-secondary); text-align: right; font-variant-numeric: tabular-nums; }
  table { border-collapse: collapse; width: 100%; font-size: 0.85rem; }
  th, td { text-align: left; padding: 6px 10px; border-bottom: 1px solid var(--gridline); }
  th { color: var(--text-muted); font-weight: 500; }
  td.num, th.num { text-align: right; font-variant-numeric: tabular-nums; }
  .table-scroll { overflow-x: auto; }
  .groups-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 16px; }
  .group-card table { font-size: 0.82rem; }
  .group-card h3 { font-size: 0.9rem; margin: 0 0 8px; color: var(--text-secondary); }
  #tooltip {
    position: fixed; pointer-events: none; z-index: 10;
    background: var(--text-primary); color: var(--page-plane);
    padding: 8px 10px; border-radius: 6px; font-size: 0.8rem;
    opacity: 0; transform: translateY(4px); transition: opacity 0.1s, transform 0.1s;
    line-height: 1.5; white-space: nowrap;
  }
  #tooltip.visible { opacity: 1; transform: translateY(0); }
  #tooltip strong { font-variant-numeric: tabular-nums; }
</style>
</head>
<body>
<div class="viz-root">
  <h1>${escapeHtml(title)}</h1>
  <p class="subtitle">${escapeHtml(subtitle)}</p>

  <div class="kpi-row">
    <div class="kpi"><div class="label">Favorito</div><div class="value">${top ? escapeHtml(top.team) : '—'}</div></div>
    <div class="kpi"><div class="label">Probabilidade de título</div><div class="value">${top ? formatPct(top.champion, nSimulations) : '—'}</div></div>
    <div class="kpi"><div class="label">Simulações</div><div class="value">${nSimulations.toLocaleString('pt-BR')}</div></div>
    <div class="kpi"><div class="label">Tempo</div><div class="value">${elapsedSeconds.toFixed(1)}s</div></div>
  </div>

  ${groups ? renderGroups(groups) : ''}

  <div class="card">
    <h2>Probabilidade de título</h2>
    ${stats.map((s) => renderBarRow(s, nSimulations, domainMax)).join('\n')}
  </div>

  <div class="card">
    <h2>Tabela completa</h2>
    <div class="table-scroll">
      <table>
        <thead>
          <tr><th>Seleção</th><th class="num">Elo</th><th class="num">Título</th><th class="num">Final</th><th class="num">Semi</th><th class="num">Quartas</th></tr>
        </thead>
        <tbody>
          ${stats.map((s) => `<tr>
            <td>${escapeHtml(s.team)}</td>
            <td class="num">${s.elo}</td>
            <td class="num">${formatPct(s.champion, nSimulations)}</td>
            <td class="num">${formatPct(s.final, nSimulations)}</td>
            <td class="num">${formatPct(s.semifinal, nSimulations)}</td>
            <td class="num">${formatPct(s.quarterfinal, nSimulations)}</td>
          </tr>`).join('\n')}
        </tbody>
      </table>
    </div>
  </div>
</div>
<div id="tooltip"></div>
<script>
  const tooltip = document.getElementById('tooltip');
  function showTooltip(el, evt) {
    const d = el.dataset;
    tooltip.innerHTML = '';
    const line1 = document.createElement('div');
    const strong1 = document.createElement('strong');
    strong1.textContent = d.champion + '%';
    line1.append('Título: ', strong1);
    const line2 = document.createElement('div');
    const strong2 = document.createElement('strong');
    strong2.textContent = d.final + '%';
    line2.append('Final: ', strong2);
    const line3 = document.createElement('div');
    const strong3 = document.createElement('strong');
    strong3.textContent = d.semi + '%';
    line3.append('Semi: ', strong3);
    const line4 = document.createElement('div');
    const strong4 = document.createElement('strong');
    strong4.textContent = d.quarter + '%';
    line4.append('Quartas: ', strong4);
    tooltip.append(line1, line2, line3, line4);
    tooltip.classList.add('visible');
    positionTooltip(evt);
  }
  function positionTooltip(evt) {
    const x = evt.clientX ?? (evt.target.getBoundingClientRect().right);
    const y = evt.clientY ?? (evt.target.getBoundingClientRect().top);
    tooltip.style.left = Math.min(x + 14, window.innerWidth - 160) + 'px';
    tooltip.style.top = Math.max(y - 60, 8) + 'px';
  }
  function hideTooltip() { tooltip.classList.remove('visible'); }
  document.querySelectorAll('.bar-row').forEach((row) => {
    row.addEventListener('mouseenter', (e) => showTooltip(row, e));
    row.addEventListener('mousemove', (e) => positionTooltip(e));
    row.addEventListener('mouseleave', hideTooltip);
    row.addEventListener('focus', (e) => showTooltip(row, e));
    row.addEventListener('blur', hideTooltip);
  });
</script>
</body>
</html>
`;
}

function renderBarRow(s: SimulationStats, n: number, domainMax: number): string {
  const championPct = (100 * s.champion) / n;
  const width = domainMax > 0 ? Math.min(100, (championPct / domainMax) * 100) : 0;
  return `<div class="bar-row" tabindex="0"
      data-champion="${championPct.toFixed(1)}"
      data-final="${((100 * s.final) / n).toFixed(1)}"
      data-semi="${((100 * s.semifinal) / n).toFixed(1)}"
      data-quarter="${((100 * s.quarterfinal) / n).toFixed(1)}">
    <div class="name">${escapeHtml(s.team)}</div>
    <div class="bar-track"><div class="bar-fill" style="width:${width.toFixed(2)}%"></div></div>
    <div class="pct">${championPct.toFixed(1)}%</div>
  </div>`;
}

function renderGroups(groups: GroupSection[]): string {
  const sorted = [...groups].sort((a, b) => a.name.localeCompare(b.name));
  return `<div class="card">
    <h2>Grupos</h2>
    <div class="groups-grid">
      ${sorted.map((g) => `<div class="group-card">
        <h3>${escapeHtml(g.name)}</h3>
        <table>
          <tbody>
            ${g.standings.map((s) => `<tr>
              <td>${escapeHtml(s.team.name)}</td>
              <td class="num">${s.points}</td>
              <td class="num">${s.goalsFor - s.goalsAgainst >= 0 ? '+' : ''}${s.goalsFor - s.goalsAgainst}</td>
            </tr>`).join('\n')}
          </tbody>
        </table>
      </div>`).join('\n')}
    </div>
  </div>`;
}

function formatPct(n: number, total: number): string {
  return ((100 * n) / total).toFixed(1) + '%';
}

function escapeHtml(value: string | number): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
