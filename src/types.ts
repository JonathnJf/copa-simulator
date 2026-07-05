export interface Team {
  name: string;
  /** Rating Elo aproximado (fonte sugerida: eloratings.net) */
  elo: number;
}

export interface TournamentResult {
  champion: string;
  runnerUp: string;
  semifinalists: string[];
  quarterfinalists: string[];
}

export interface SimulationStats {
  team: string;
  elo: number;
  champion: number;
  final: number;
  semifinal: number;
  quarterfinal: number;
}
