import { describe, it, expect } from 'vitest';
import { scoreNumbers, DEFAULT_WEIGHTS } from '../src/engine/score';
import type { Draw, Weights } from '../src/engine/types';

const d = (round: number, numbers: number[]): Draw => ({ round, date: '2020-01-01', numbers, bonus: 45 });
const get = (r: ReturnType<typeof scoreNumbers>, n: number) => r[n - 1];
const ZERO: Weights = { lastDraw: 0, recent5: 0, recent10: 0, gap: 0, lastDigit: 0, frequency: 0 };

describe('scoreNumbers', () => {
  it('returns 45 entries n=1..45', () => {
    const r = scoreNumbers([d(1, [1, 2, 3, 4, 5, 6])], DEFAULT_WEIGHTS);
    expect(r).toHaveLength(45);
    expect(r[0].n).toBe(1);
    expect(r[44].n).toBe(45);
  });
  it('lastDigit / lastDraw', () => {
    const r = scoreNumbers([d(1, [11, 21, 2, 3, 4, 5])], DEFAULT_WEIGHTS);
    for (const n of [1, 31, 41]) expect(get(r, n).factors.lastDigit).toBeCloseTo(0.95);
    expect(get(r, 21).factors.lastDigit).toBe(1);
    expect(get(r, 21).factors.lastDraw).toBeCloseTo(0.1);
  });
  it('recent5 count 3 -> 1.15', () => {
    const h = [d(1, [7, 40, 41, 42, 43, 44]), d(2, [7, 1, 2, 3, 4, 5]), d(3, [8, 9, 10, 11, 12, 13]), d(4, [7, 14, 15, 16, 17, 18]), d(5, [19, 20, 21, 22, 23, 24])];
    expect(get(scoreNumbers(h, DEFAULT_WEIGHTS), 7).factors.recent5).toBeCloseTo(1.15);
  });
  it('gap capped at 1.40 after 30 draws absent', () => {
    const h = Array.from({ length: 30 }, (_, i) => d(i + 1, [1, 2, 3, 4, 5, 6]));
    expect(get(scoreNumbers(h, DEFAULT_WEIGHTS), 45).factors.gap).toBeCloseTo(1.4);
  });
  it('zero weights -> all factors 1', () => {
    const h = [d(1, [1, 2, 3, 4, 5, 6]), d(2, [1, 2, 3, 4, 5, 6])];
    for (const x of scoreNumbers(h, ZERO)) {
      for (const v of Object.values(x.factors)) expect(v).toBe(1);
      expect(x.score).toBe(1);
    }
  });
  it('lastDraw weight 2 clamps score to 0.01', () => {
    const r = scoreNumbers([d(1, [1, 2, 3, 4, 5, 6])], { ...ZERO, lastDraw: 2 });
    expect(get(r, 1).score).toBe(0.01);
    expect(get(r, 1).factors.lastDraw).toBeCloseTo(-0.8);
  });
  it('empty history -> all score 1', () => {
    for (const x of scoreNumbers([], DEFAULT_WEIGHTS)) expect(x.score).toBe(1);
  });
});
