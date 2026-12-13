import { describe, it, expect } from 'vitest';
import { mergeDraws, upsertRecommendation } from '../src/engine/history';
import type { Draw, Recommendation } from '../src/engine/types';

const d = (round: number, numbers: number[], bonus = 7): Draw => ({ round, date: `d${round}`, numbers, bonus });
const rec = (targetRound: number, top10: number[]): Recommendation => ({
  targetRound, generatedAt: 'x', top10, counts: [], combos: [], actual: null, hits: null,
});

describe('mergeDraws', () => {
  it('unions by round, incoming wins, ascending', () => {
    const out = mergeDraws([d(2, [1, 2, 3, 4, 5, 6]), d(1, [1, 2, 3, 4, 5, 6])], [d(2, [7, 8, 9, 10, 11, 12]), d(3, [1, 2, 3, 4, 5, 6])]);
    expect(out.map(x => x.round)).toEqual([1, 2, 3]);
    expect(out[1].numbers).toEqual([7, 8, 9, 10, 11, 12]);
  });
});

describe('upsertRecommendation', () => {
  const top = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  it('replaces same targetRound and sorts ascending', () => {
    const out = upsertRecommendation([rec(5, top), rec(3, top)], rec(5, [11, 12, 13, 14, 15, 16, 17, 18, 19, 20]), []);
    expect(out.map(r => r.targetRound)).toEqual([3, 5]);
    expect(out[1].top10[0]).toBe(11);
  });
  it('fills actual and hits when drawn, null otherwise', () => {
    const out = upsertRecommendation([rec(3, top)], rec(4, top), [d(3, [1, 2, 3, 40, 41, 42])]);
    expect(out[0].actual).toEqual([1, 2, 3, 40, 41, 42]);
    expect(out[0].hits).toBe(3);
    expect(out[1].actual).toBeNull();
    expect(out[1].hits).toBeNull();
  });
  it('keeps existing generatedAt when content is identical', () => {
    const old = { ...rec(5, top), generatedAt: 'old' };
    const same = upsertRecommendation([old], { ...rec(5, top), generatedAt: 'new' }, []);
    expect(same[0].generatedAt).toBe('old');
    const diff = upsertRecommendation([old], { ...rec(5, [11, 12, 13, 14, 15, 16, 17, 18, 19, 20]), generatedAt: 'new' }, []);
    expect(diff[0].generatedAt).toBe('new');
  });
});
