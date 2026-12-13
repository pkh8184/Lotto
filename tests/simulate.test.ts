import { describe, it, expect } from 'vitest';
import { simulate } from '../src/engine/simulate';

const N = 20_000;
describe('simulate', () => {
  it('is deterministic for same seed', () => {
    const s = Array.from({ length: 45 }, (_, i) => 1 + (i % 7));
    expect(simulate(s, N, 42)).toEqual(simulate(s, N, 42));
  });
  it('counts sum to iterations*6', () => {
    const s = Array.from({ length: 45 }, () => 1);
    const r = simulate(s, N, 1);
    expect(r.counts).toHaveLength(45);
    expect(r.counts.reduce((a, b) => a + b, 0)).toBe(N * 6);
  });
  it('dominant number appears in >=90% of draws', () => {
    const s = Array(45).fill(1); s[6] = 100;
    expect(simulate(s, N, 3).counts[6]).toBeGreaterThanOrEqual(0.9 * N);
  });
  it('low-score number is excluded from top10; top10 sorted ascending', () => {
    const s = Array(45).fill(1); s[4] = 0.01;
    const { top10 } = simulate(s, N, 5);
    expect(top10).toHaveLength(10);
    expect(top10).not.toContain(5);
    expect([...top10].sort((a, b) => a - b)).toEqual(top10);
  });
});
