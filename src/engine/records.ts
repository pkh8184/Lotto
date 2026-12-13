import { createDrawStream } from './simulate';

const asc = (a: number, b: number) => a - b;
const CHUNK_LINES = 100_000;

/** Regenerates draws from..from+count-1 (1-based), each sorted ascending. */
export function drawRange(scores: number[], seed: number, from: number, count: number): number[][] {
  const next = createDrawStream(scores, seed);
  const out: number[] = [];
  const res: number[][] = [];
  const end = from + count - 1;
  for (let i = 1; i <= end; i++) {
    next(out);
    if (i >= from) res.push([...out].sort(asc));
  }
  return res;
}

/** Finds draws whose number set equals `combo`; `indices` holds up to `limit`, `total` counts all. */
export function findCombo(
  scores: number[], seed: number, iterations: number, combo: number[], limit = 1000,
): { total: number; indices: number[] } {
  const next = createDrawStream(scores, seed);
  const target = [...combo].sort(asc);
  const out: number[] = [];
  const indices: number[] = [];
  let total = 0;
  if (target.length !== 6) return { total, indices };
  for (let i = 1; i <= iterations; i++) {
    next(out);
    if (out.length !== 6) continue;
    const s = [...out].sort(asc);
    let eq = true;
    for (let k = 0; k < 6; k++) if (s[k] !== target[k]) { eq = false; break; }
    if (eq) {
      total++;
      if (indices.length < limit) indices.push(i);
    }
  }
  return { total, indices };
}

/** CSV (header + one line per draw) split into chunks of 100,000 lines. */
export function recordsCsv(scores: number[], seed: number, iterations: number): string[] {
  const next = createDrawStream(scores, seed);
  const out: number[] = [];
  const chunks: string[] = [];
  let lines: string[] = ['index,n1,n2,n3,n4,n5,n6'];
  for (let i = 1; i <= iterations; i++) {
    next(out);
    lines.push(`${i},${[...out].sort(asc).join(',')}`);
    if (lines.length === CHUNK_LINES) {
      chunks.push(lines.join('\n') + '\n');
      lines = [];
    }
  }
  if (lines.length) chunks.push(lines.join('\n') + '\n');
  return chunks;
}
