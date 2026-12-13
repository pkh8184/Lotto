import { mulberry32 } from './rng';

export function simulate(scores: number[], iterations: number, seed: number): { counts: number[]; top10: number[] } {
  const rand = mulberry32(seed);
  const n = scores.length;
  const base = Float64Array.from(scores);
  const w = new Float64Array(n);
  const counts = new Array<number>(n).fill(0);
  for (let it = 0; it < iterations; it++) {
    w.set(base);
    let total = 0;
    for (let i = 0; i < n; i++) total += w[i];
    for (let k = 0; k < 6; k++) {
      let r = rand() * total;
      let pick = -1;
      for (let i = 0; i < n; i++) {
        if (w[i] <= 0) continue;
        pick = i;
        r -= w[i];
        if (r < 0) break;
      }
      if (pick < 0) break;
      counts[pick]++;
      total -= w[pick];
      w[pick] = 0;
    }
  }
  const top10 = counts
    .map((c, i) => ({ c, n: i + 1 }))
    .sort((a, b) => b.c - a.c || a.n - b.n)
    .slice(0, 10)
    .map((x) => x.n)
    .sort((a, b) => a - b);
  return { counts, top10 };
}
