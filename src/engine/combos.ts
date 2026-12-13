import { mulberry32 } from './rng';

export function popularScore(c: number[]): number {
  const s = [...c].sort((a, b) => a - b);
  let score = 0;
  if (s.every((n) => n <= 31)) score++;
  let run = 1;
  let hasRun = false;
  for (let i = 1; i < s.length; i++) {
    run = s[i] === s[i - 1] + 1 ? run + 1 : 1;
    if (run >= 3) hasRun = true;
  }
  if (hasRun) score++;
  const d = s[1] - s[0];
  if (s.every((n, i) => i === 0 || n - s[i - 1] === d)) score++;
  const digits = new Array<number>(10).fill(0);
  for (const n of s) digits[n % 10]++;
  if (digits.some((x) => x >= 4)) score++;
  return score;
}

export function isPopularPattern(c: number[]): boolean {
  return popularScore(c) > 0;
}

export function unpopularCombos(top10: number[], count: number, seed: number): number[][] {
  const t = [...top10].sort((a, b) => a - b);
  const all: number[][] = [];
  const rec = (start: number, cur: number[]) => {
    if (cur.length === 6) { all.push([...cur]); return; }
    for (let i = start; i < t.length; i++) { cur.push(t[i]); rec(i + 1, cur); cur.pop(); }
  };
  rec(0, []);
  const rand = mulberry32(seed);
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  // stable sort keeps the seeded shuffle order within equal scores
  const ranked = all.map((c) => ({ c, s: popularScore(c) })).sort((x, y) => x.s - y.s);
  const best = ranked.length > 0 && ranked[0].s === 0 ? ranked.filter((r) => r.s === 0) : ranked;
  return best.slice(0, count).map((r) => r.c);
}
