import type { Team } from './types.js';

/**
 * Média histórica de gols por time em Copas do Mundo (~1.35).
 * É a "linha de base" quando dois times de mesmo nível se enfrentam.
 */
const BASE_GOALS = 1.35;

/**
 * Sensibilidade da diferença de Elo sobre os gols esperados.
 * Valores menores = diferença de Elo pesa mais.
 * 400 é o mesmo fator usado na fórmula clássica de probabilidade do Elo.
 */
const ELO_SCALE = 400;

/**
 * Converte a diferença de Elo em gols esperados (lambda) para cada time.
 *
 * A ideia: a razão entre as forças dos times segue 10^(diff/400),
 * como no Elo clássico. Distribuímos essa razão entre ataque e defesa
 * (raiz quadrada pra cada lado) e multiplicamos pela linha de base.
 */
export function expectedGoals(a: Team, b: Team): { lambdaA: number; lambdaB: number } {
  const diff = a.elo - b.elo;
  const ratio = Math.pow(10, diff / ELO_SCALE);
  const factor = Math.sqrt(ratio);
  return {
    lambdaA: clamp(BASE_GOALS * factor, 0.15, 5),
    lambdaB: clamp(BASE_GOALS / factor, 0.15, 5),
  };
}

/**
 * Amostra um número de gols de uma distribuição de Poisson(lambda)
 * usando o algoritmo de Knuth. Simples e suficiente para lambdas pequenos.
 */
export function samplePoisson(lambda: number, rng: () => number = Math.random): number {
  const limit = Math.exp(-lambda);
  let product = rng();
  let goals = 0;
  while (product > limit) {
    goals++;
    product *= rng();
  }
  return goals;
}

/** Simula um jogo e retorna o placar. */
function simulateMatch(a: Team, b: Team, rng: () => number = Math.random) {
  const { lambdaA, lambdaB } = expectedGoals(a, b);
  return {
    goalsA: samplePoisson(lambdaA, rng),
    goalsB: samplePoisson(lambdaB, rng),
  };
}

/**
 * Decide um jogo eliminatório: se empatar no tempo normal,
 * resolvemos nos "pênaltis" — modelados como levemente favoráveis
 * ao time de maior Elo (55/45 no caso de 100 pontos de diferença).
 */
export function simulateKnockoutMatch(a: Team, b: Team, rng: () => number = Math.random): Team {
  const { goalsA, goalsB } = simulateMatch(a, b, rng);
  if (goalsA > goalsB) return a;
  if (goalsB > goalsA) return b;

  // Pênaltis: quase cara ou coroa, com leve viés pro favorito
  const diff = a.elo - b.elo;
  const pA = 1 / (1 + Math.pow(10, -diff / 800));
  return rng() < pA ? a : b;
}

function clamp(x: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, x));
}
