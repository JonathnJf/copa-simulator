import type { Team } from './types.js';
import type { Standing } from './groups.js';
import { compareStandings } from './groups.js';

const SOURCE_URL =
  'https://raw.githubusercontent.com/openfootball/worldcup.json/master/2026/worldcup.json';

export interface RawMatch {
  round: string;
  num?: number;
  date: string;
  team1: string;
  team2: string;
  group?: string;
  score?: {
    ft: [number, number];
    et?: [number, number];
    p?: [number, number];
  };
}

/** Busca o calendário/resultados oficiais da Copa 2026 (openfootball/worldcup.json). */
export async function fetchWorldCupMatches(): Promise<RawMatch[]> {
  const res = await fetch(SOURCE_URL);
  if (!res.ok) {
    throw new Error(`Falha ao buscar dados da Copa 2026: HTTP ${res.status} (${SOURCE_URL})`);
  }
  const data = (await res.json()) as { matches: RawMatch[] };
  return data.matches;
}

/** Deriva os 12 grupos reais (Team[][]) a partir do campo `group` das partidas de fase de grupos. */
export function groupsFromMatches(matches: RawMatch[], teamsByName: Map<string, Team>): Team[][] {
  const byGroup = new Map<string, Set<string>>();
  for (const m of matches) {
    if (!m.group) continue;
    const names = byGroup.get(m.group) ?? new Set<string>();
    names.add(m.team1);
    names.add(m.team2);
    byGroup.set(m.group, names);
  }
  return [...byGroup.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, names]) => [...names].map((name) => requireTeam(teamsByName, name)));
}

/** Recalcula a tabela real de cada grupo a partir dos placares já ocorridos (só para exibição). */
export function realGroupStandings(
  matches: RawMatch[],
  teamsByName: Map<string, Team>,
): Map<string, Standing[]> {
  const tables = new Map<string, Map<string, Standing>>();

  for (const m of matches) {
    if (!m.group || !m.score) continue;
    const table = tables.get(m.group) ?? new Map<string, Standing>();
    tables.set(m.group, table);

    const [goalsA, goalsB] = m.score.ft;
    const sa = table.get(m.team1) ?? {
      team: requireTeam(teamsByName, m.team1),
      points: 0,
      goalsFor: 0,
      goalsAgainst: 0,
    };
    const sb = table.get(m.team2) ?? {
      team: requireTeam(teamsByName, m.team2),
      points: 0,
      goalsFor: 0,
      goalsAgainst: 0,
    };
    sa.goalsFor += goalsA;
    sa.goalsAgainst += goalsB;
    sb.goalsFor += goalsB;
    sb.goalsAgainst += goalsA;
    if (goalsA > goalsB) sa.points += 3;
    else if (goalsB > goalsA) sb.points += 3;
    else {
      sa.points += 1;
      sb.points += 1;
    }
    table.set(m.team1, sa);
    table.set(m.team2, sb);
  }

  const result = new Map<string, Standing[]>();
  for (const [group, table] of tables) {
    result.set(group, [...table.values()].sort(compareStandings));
  }
  return result;
}

function requireTeam(teamsByName: Map<string, Team>, name: string): Team {
  const team = teamsByName.get(name);
  if (!team) throw new Error(`Seleção "${name}" não encontrada em TEAMS (data/teams.ts)`);
  return team;
}
