import type { Team } from './types.js';

export interface Standing {
  team: Team;
  points: number;
  goalsFor: number;
  goalsAgainst: number;
}

export function compareStandings(a: Standing, b: Standing): number {
  const diffA = a.goalsFor - a.goalsAgainst;
  const diffB = b.goalsFor - b.goalsAgainst;
  return b.points - a.points || diffB - diffA || b.goalsFor - a.goalsFor;
}
