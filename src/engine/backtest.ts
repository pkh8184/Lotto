import type { Draw, ScoreDetail, Weights } from './types';
import { scoreNumbers } from './score';

export function topByScore(details: ScoreDetail[], k: number): number[] {
  return [...details]
    .sort((a, b) => b.score - a.score || a.n - b.n)
    .slice(0, k)
    .map((d) => d.n)
    .sort((a, b) => a - b);
}

export type BacktestRow = { round: number; picks: number[]; hits: number };
export type BacktestResult = { rows: BacktestRow[]; avgHits: number; baseline: number };

export function backtest(history: Draw[], w: Weights, n = 100): BacktestResult {
  const start = Math.max(1, history.length - n);
  const rows: BacktestRow[] = [];
  for (let idx = start; idx < history.length; idx++) {
    const draw = history[idx];
    const picks = topByScore(scoreNumbers(history.slice(0, idx), w), 10);
    const hits = picks.filter((p) => draw.numbers.includes(p)).length;
    rows.push({ round: draw.round, picks, hits });
  }
  const avgHits = rows.length ? rows.reduce((s, r) => s + r.hits, 0) / rows.length : 0;
  return { rows, avgHits, baseline: (10 * 6) / 45 };
}
