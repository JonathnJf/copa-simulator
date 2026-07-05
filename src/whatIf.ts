import type { Team, TournamentResult } from './types.js';
import { simulateKnockoutMatch } from './model.js';
import type { RawMatch } from './source.js';

const KNOCKOUT_ROUNDS = new Set([
  'Round of 32',
  'Round of 16',
  'Quarter-final',
  'Semi-final',
  'Match for third place',
  'Final',
]);

/**
 * Resolve o mata-mata real da Copa 2026 a partir do estado atual das partidas:
 * jogos que já têm `score` contam o resultado real (determinístico); jogos
 * pendentes são decididos pelo modelo de Elo/Poisson (model.ts). Chamar N
 * vezes com RNGs diferentes é o Monte Carlo do "e se" a partir de agora —
 * os confrontos ainda não decididos usam a numeração oficial FIFA (`num`)
 * para saber quem entra em cada jogo (`W<num>`/`L<num>` = vencedor/perdedor
 * daquele número de partida).
 */
export function resolveKnockout(
  matches: RawMatch[],
  teamsByName: Map<string, Team>,
  rng: () => number = Math.random,
): TournamentResult {
  const knockout = matches
    .filter((m) => KNOCKOUT_ROUNDS.has(m.round) && m.num !== undefined)
    .sort((a, b) => a.num! - b.num!);

  const resultsByNum = new Map<number, { winner: Team; loser: Team }>();
  const quarterfinalists: string[] = [];
  const semifinalists: string[] = [];
  let champion = '';
  let runnerUp = '';

  for (const m of knockout) {
    const team1 = resolveTeam(m.team1, resultsByNum, teamsByName);
    const team2 = resolveTeam(m.team2, resultsByNum, teamsByName);
    const outcome = m.score
      ? decideByScore(team1, team2, m.score)
      : simulateWinner(team1, team2, rng);

    resultsByNum.set(m.num!, outcome);

    if (m.round === 'Round of 16') quarterfinalists.push(outcome.winner.name);
    if (m.round === 'Quarter-final') semifinalists.push(outcome.winner.name);
    if (m.round === 'Final') {
      champion = outcome.winner.name;
      runnerUp = outcome.loser.name;
    }
  }

  return { champion, runnerUp, semifinalists, quarterfinalists };
}

/** Resolve um nome de time no confronto: nome real direto, ou `W<num>`/`L<num>`. */
function resolveTeam(
  ref: string,
  resultsByNum: Map<number, { winner: Team; loser: Team }>,
  teamsByName: Map<string, Team>,
): Team {
  const placeholder = /^([WL])(\d+)$/.exec(ref);
  if (!placeholder) {
    const team = teamsByName.get(ref);
    if (!team) throw new Error(`Seleção "${ref}" não encontrada em TEAMS (data/teams.ts)`);
    return team;
  }
  const [, side, numStr] = placeholder;
  const result = resultsByNum.get(Number(numStr));
  if (!result) throw new Error(`Partida #${numStr} ainda não foi resolvida (referenciada por "${ref}")`);
  return side === 'W' ? result.winner : result.loser;
}

function decideByScore(
  team1: Team,
  team2: Team,
  score: NonNullable<RawMatch['score']>,
): { winner: Team; loser: Team } {
  const [goals1, goals2] = score.p ?? score.et ?? score.ft;
  return goals1 > goals2 ? { winner: team1, loser: team2 } : { winner: team2, loser: team1 };
}

function simulateWinner(team1: Team, team2: Team, rng: () => number): { winner: Team; loser: Team } {
  const winner = simulateKnockoutMatch(team1, team2, rng);
  return winner === team1 ? { winner: team1, loser: team2 } : { winner: team2, loser: team1 };
}
