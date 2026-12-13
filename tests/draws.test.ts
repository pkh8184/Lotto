import { describe, it, expect } from 'vitest';
import { normalizeDraws } from '../src/engine/draws';

const raw = (n: number, nums: number[], bonus: number) =>
  ({ draw_no: n, numbers: nums, bonus_no: bonus, date: `2020-01-0${n}T00:00:00Z`, extra: 1 });

describe('normalizeDraws', () => {
  it('dedupes, sorts rounds and numbers, maps bonus', () => {
    const out = normalizeDraws([raw(2, [45, 3, 9, 1, 20, 30], 7), raw(1, [6, 5, 4, 3, 2, 1], 8), raw(2, [45, 3, 9, 1, 20, 30], 7)]);
    expect(out.map(d => d.round)).toEqual([1, 2]);
    expect(out[0].numbers).toEqual([1, 2, 3, 4, 5, 6]);
    expect(out[1].numbers).toEqual([1, 3, 9, 20, 30, 45]);
    expect(out[0].bonus).toBe(8);
    expect(out[0].date).toBe('2020-01-01T00:00:00Z');
  });
});
