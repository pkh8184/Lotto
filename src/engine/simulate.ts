import { mulberry32 } from './rng';

/** Returns a function that fills `out` with the next draw (1-based numbers, pick order). */
export function createDrawStream(scores: number[], seed: number): (out: number[]) => void {
  const rand = mulberry32(seed);
  const n = scores.length;
  const base = Float64Array.from(scores);
  const w = new Float64Array(n);
  return (out: number[]) => {
    w.set(base);
    let total = 0;
    for (let i = 0; i < n; i++) total += w[i];
    out.length = 0;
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
      out.push(pick + 1);
      total -= w[pick];
      w[pick] = 0;
    }
  };
}

export function simulate(scores: number[], iterations: number, seed: number): { counts: number[]; top10: number[] } {
  const next = createDrawStream(scores, seed);
  const counts = new Array<number>(scores.length).fill(0);
  const out: number[] = [];
  for (let it = 0; it < iterations; it++) {
    next(out);
    for (let k = 0; k < out.length; k++) counts[out[k] - 1]++;
  }
  const top10 = counts
    .map((c, i) => ({ c, n: i + 1 }))
    .sort((a, b) => b.c - a.c || a.n - b.n)
    .slice(0, 10)
    .map((x) => x.n)
    .sort((a, b) => a - b);
  return { counts, top10 };
}
