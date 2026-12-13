import type { Draw, Recommendation } from './types';

export function mergeDraws(existing: Draw[], incoming: Draw[]): Draw[] {
  const byRound = new Map<number, Draw>();
  for (const d of existing) byRound.set(d.round, d);
  for (const d of incoming) byRound.set(d.round, d);
  return [...byRound.values()].sort((a, b) => a.round - b.round);
}

export function upsertRecommendation(list: Recommendation[], rec: Recommendation, draws: Draw[]): Recommendation[] {
  const byTarget = new Map<number, Recommendation>();
  for (const r of list) byTarget.set(r.targetRound, r);
  const prev = byTarget.get(rec.targetRound);
  const same = prev && JSON.stringify([prev.top10, prev.counts, prev.combos]) === JSON.stringify([rec.top10, rec.counts, rec.combos]);
  byTarget.set(rec.targetRound, same ? { ...rec, generatedAt: prev.generatedAt } : rec);
  const drawByRound = new Map(draws.map(d => [d.round, d]));
  return [...byTarget.values()]
    .sort((a, b) => a.targetRound - b.targetRound)
    .map(r => {
      const draw = drawByRound.get(r.targetRound);
      if (!draw) return { ...r, actual: null, hits: null };
      const set = new Set(r.top10);
      return { ...r, actual: draw.numbers, hits: draw.numbers.filter(n => set.has(n)).length };
    });
}
