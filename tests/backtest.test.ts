import { describe, it, expect } from 'vitest';
import { backtest, topByScore } from '../src/engine/backtest';
import { DEFAULT_WEIGHTS, scoreNumbers } from '../src/engine/score';
import type { Draw } from '../src/engine/types';

function mk(n: number): Draw[] {
  return Array.from({ length: n }, (_, i) => ({
    round: i + 1, date: '2020-01-01',
    numbers: [0, 1, 2, 3, 4, 5].map((k) => ((i * 7 + k * 8) % 45) + 1).sort((a, b) => a - b),
    bonus: 1,
  }));
}
describe('backtest', () => {
  it('uses only prior data', () => {
    const h = mk(40);
    const r = backtest(h, DEFAULT_WEIGHTS, 10);
    expect(r.rows).toHaveLength(10);
    for (const row of r.rows) {
      const idx = h.findIndex((d) => d.round === row.round);
      const picks = topByScore(scoreNumbers(h.slice(0, idx), DEFAULT_WEIGHTS), 10);
      expect(row.picks).toEqual(picks);
      expect(row.hits).toBe(picks.filter((p) => h[idx].numbers.includes(p)).length);
    }
    expect(r.rows.map((x) => x.round)).toEqual([...r.rows.map((x) => x.round)].sort((a, b) => a - b));
  });
  it('no leakage: later draws do not affect a row', () => {
    const h = mk(40);
    const base = backtest(h, DEFAULT_WEIGHTS, 40);
    const idx = 20;
    const mutated = h.map((d, i) => (i > idx ? { ...d, numbers: [40, 41, 42, 43, 44, 45] } : d));
    const alt = backtest(mutated, DEFAULT_WEIGHTS, 40);
    const a = base.rows.find((r) => r.round === h[idx].round);
    const b = alt.rows.find((r) => r.round === h[idx].round);
    expect(a).toBeDefined();
    expect(b).toEqual(a);
  });
  it('n larger than history ok, skips idx 0', () => {
    const r = backtest(mk(5), DEFAULT_WEIGHTS, 100);
    expect(r.rows).toHaveLength(4);
    expect(r.rows[0].round).toBe(2);
  });
  it('empty/baseline', () => {
    const r = backtest([], DEFAULT_WEIGHTS);
    expect(r.rows).toHaveLength(0);
    expect(r.avgHits).toBe(0);
    expect(r.baseline).toBeCloseTo(1.3333, 3);
  });
  it('topByScore tie -> smaller number', () => {
    const d = [1, 2, 3, 4].map((n) => ({ n, score: 1, factors: {} as never }));
    expect(topByScore(d, 2)).toEqual([1, 2]);
  });
});
