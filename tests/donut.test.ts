import { describe, it, expect } from 'vitest';
import { donutShare } from '../src/ui/donut';

describe('donutShare', () => {
  it('uniform counts give 10/45', () => {
    const r = donutShare(new Array(45).fill(1000), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(r.topPct).toBeCloseTo(22.2222, 3);
    expect(r.expectedPct).toBeCloseTo(22.2222, 3);
    expect(r.top).toBe(10000);
    expect(r.rest).toBe(35000);
  });
  it('maps number n to counts[n-1] and sums to total', () => {
    const counts = Array.from({ length: 45 }, (_, i) => i + 1);
    const r = donutShare(counts, [45, 1]);
    expect(r.top).toBe(46);
    expect(r.top + r.rest).toBe(counts.reduce((a, b) => a + b, 0));
  });
  it('handles zero total', () => {
    expect(donutShare(new Array(45).fill(0), [1]).topPct).toBe(0);
  });
});
