import { describe, it, expect } from 'vitest';
import { isPopularPattern, popularScore, unpopularCombos } from '../src/engine/combos';

describe('isPopularPattern', () => {
  it('detects patterns', () => {
    expect(isPopularPattern([1, 2, 3, 10, 20, 30])).toBe(true);
    expect(isPopularPattern([3, 9, 15, 21, 27, 33])).toBe(true);
    expect(isPopularPattern([2, 13, 24, 35, 40, 44])).toBe(false);
  });
  it('detects <=31, same last digit x4', () => {
    expect(isPopularPattern([1, 5, 9, 14, 22, 31])).toBe(true);
    expect(isPopularPattern([2, 12, 22, 32, 40, 45])).toBe(true);
  });
});
describe('unpopularCombos', () => {
  const top10 = [2, 7, 13, 18, 24, 29, 33, 37, 41, 44];
  it('returns unpopular subsets of top10', () => {
    const r = unpopularCombos(top10, 5, 7);
    expect(r).toHaveLength(5);
    for (const c of r) {
      expect(c).toHaveLength(6);
      expect([...c].sort((a, b) => a - b)).toEqual(c);
      expect(c.every((n) => top10.includes(n))).toBe(true);
      expect(isPopularPattern(c)).toBe(false);
    }
    expect(unpopularCombos(top10, 5, 7)).toEqual(r);
  });
  it('falls back to least-popular subsets when top10 all <= 31', () => {
    const low = [1, 4, 8, 11, 15, 19, 22, 26, 29, 31];
    const r = unpopularCombos(low, 5, 3);
    expect(r).toHaveLength(5);
    for (const c of r) {
      expect(c).toHaveLength(6);
      expect(c.every((n) => low.includes(n))).toBe(true);
    }
    expect(new Set(r.map((c) => c.join(','))).size).toBe(5);
    expect(unpopularCombos(low, 5, 3)).toEqual(r);
    const min = Math.min(...r.map(popularScore));
    expect(min).toBe(1);
  });
});
describe('popularScore', () => {
  it('counts violated rules', () => {
    expect(popularScore([2, 13, 24, 35, 40, 44])).toBe(0);
    expect(popularScore([1, 2, 3, 4, 5, 6])).toBeGreaterThan(1);
  });
});
