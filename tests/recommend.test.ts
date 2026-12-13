import { describe, it, expect } from 'vitest';
import { recommend } from '../src/engine/recommend';
import { DEFAULT_WEIGHTS } from '../src/engine/score';
import type { Draw } from '../src/engine/types';

function mk(n: number): Draw[] {
  return Array.from({ length: n }, (_, i) => ({
    round: i + 1, date: '2020-01-01',
    numbers: [0, 1, 2, 3, 4, 5].map((k) => ((i * 7 + k * 8) % 45) + 1).sort((a, b) => a - b),
    bonus: 1,
  }));
}
describe('recommend', () => {
  it('assembles', () => {
    const r = recommend(mk(30), DEFAULT_WEIGHTS, 20_000);
    expect(r.targetRound).toBe(31);
    expect(r.top10).toHaveLength(10);
    expect(r.combos).toHaveLength(5);
    expect(r.counts).toHaveLength(45);
    expect(r.actual).toBeNull();
    expect(r.hits).toBeNull();
    expect(Number.isNaN(Date.parse(r.generatedAt))).toBe(false);
  });
  it('empty history -> round 1', () => {
    expect(recommend([], DEFAULT_WEIGHTS, 2_000).targetRound).toBe(1);
  });
});
