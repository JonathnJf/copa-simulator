import { mkdirSync, writeFileSync } from 'node:fs';
import { TEAMS } from './data/teams.js';
import { fetchWorldCupMatches, groupsFromMatches, realGroupStandings } from './source.js';
import { resolveKnockout } from './whatIf.js';
import { renderReport } from './report.js';
import type { SimulationStats } from './types.js';

const N_SIMULATIONS = Number(process.argv[2] ?? 100_000);

console.log('⚽ Copa 2026 — buscando calendário e resultados reais...\n');

const matches = await fetchWorldCupMatches();
const teamsByName = new Map(TEAMS.map((t) => [t.name, t]));

const groups = groupsFromMatches(matches, teamsByName);
const standings = realGroupStandings(matches, teamsByName);

console.log(`Grupos reais (${groups.length} grupos, ${groups.flat().length} seleções):\n`);
for (const [group, table] of [...standings.entries()].sort(([a], [b]) => a.localeCompare(b))) {
  console.log(group);
  for (const s of table) {
    const saldo = s.goalsFor - s.goalsAgainst;
    console.log(
      `  ${s.team.name.padEnd(20)} Pts:${String(s.points).padStart(2)}  SG:${String(saldo).padStart(3)}  GP:${s.goalsFor}`,
    );
  }
}

console.log(
  `\n⚽ Simulando o restante do torneio (modo "e se") — ${N_SIMULATIONS.toLocaleString('pt-BR')} vezes...\n`,
);

const stats = new Map<string, SimulationStats>();
function statsFor(name: string): SimulationStats {
  let s = stats.get(name);
  if (!s) {
    s = {
      team: name,
      elo: teamsByName.get(name)?.elo ?? 0,
      champion: 0,
      final: 0,
      semifinal: 0,
      quarterfinal: 0,
    };
    stats.set(name, s);
  }
  return s;
}

const start = performance.now();

for (let i = 0; i < N_SIMULATIONS; i++) {
  const result = resolveKnockout(matches, teamsByName);
  statsFor(result.champion).champion++;
  statsFor(result.champion).final++;
  statsFor(result.runnerUp).final++;
  for (const name of result.semifinalists) statsFor(name).semifinal++;
  for (const name of result.quarterfinalists) statsFor(name).quarterfinal++;
}

const elapsed = ((performance.now() - start) / 1000).toFixed(1);

const ranked = [...stats.values()].sort((a, b) => b.champion - a.champion);
const pct = (n: number) => ((100 * n) / N_SIMULATIONS).toFixed(1).padStart(5) + '%';

console.log('Time                    Elo   Título   Final   Semi   Quartas');
console.log('─'.repeat(64));
for (const s of ranked) {
  console.log(
    `${s.team.padEnd(22)}${String(s.elo).padStart(5)}  ${pct(s.champion)}  ${pct(s.final)}  ${pct(s.semifinal)}  ${pct(s.quarterfinal)}`,
  );
}

console.log(`\n(${ranked.length} seleções ainda vivas no mata-mata — concluído em ${elapsed}s)`);

const reportGroups = [...standings.entries()].map(([name, table]) => ({ name, standings: table }));
const report = renderReport({
  title: '⚽ Copa 2026 — Monte Carlo (dados reais)',
  subtitle: `Dados reais de openfootball/worldcup.json — ${ranked.length} seleções ainda vivas no mata-mata, ${N_SIMULATIONS.toLocaleString('pt-BR')} simulações do restante do torneio.`,
  nSimulations: N_SIMULATIONS,
  elapsedSeconds: Number(elapsed),
  stats: ranked,
  groups: reportGroups,
});

mkdirSync('reports', { recursive: true });
writeFileSync('reports/simulate.html', report);
console.log('Relatório: reports/simulate.html');
