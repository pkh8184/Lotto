import type { Draw, Recommendation, Weights } from './types';
import { scoreNumbers } from './score';
import { simulate } from './simulate';
import { unpopularCombos } from './combos';

export function recommend(history: Draw[], w: Weights, iterations = 1_000_000): Recommendation {
  const targetRound = history.length ? history[history.length - 1].round + 1 : 1;
  const scores = scoreNumbers(history, w).map((d) => d.score);
  const { counts, top10 } = simulate(scores, iterations, targetRound);
  return {
    targetRound,
    generatedAt: new Date().toISOString(),
    top10,
    counts,
    combos: unpopularCombos(top10, 5, targetRound),
    actual: null,
    hits: null,
  };
}
