import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { simulate } from '../src/engine/simulate';
import { scoreNumbers, DEFAULT_WEIGHTS } from '../src/engine/score';
import { drawRange, findCombo, recordsCsv } from '../src/engine/records';
import type { Draw } from '../src/engine/types';

const draws: Draw[] = JSON.parse(readFileSync('public/data/draws.json', 'utf8'));
const recs = JSON.parse(readFileSync('public/data/recommendations.json', 'utf8'));
const scores = scoreNumbers(draws.filter((d) => d.round < 1255), DEFAULT_WEIGHTS).map((d) => d.score);
const SEED = 1255;

describe('records', () => {
  it('simulate counts match official recommendation (bit-identical)', () => {
    const rec = recs.find((r: { targetRound: number }) => r.targetRound === 1255);
    expect(simulate(scores, 1_000_000, SEED).counts).toEqual(rec.counts);
  });
  it('drawRange aggregate equals simulate', () => {
    const counts = new Array(45).fill(0);
    for (const d of drawRange(scores, SEED, 1, 2000)) for (const n of d) counts[n - 1]++;
    expect(counts).toEqual(simulate(scores, 2000, SEED).counts);
  });
  it('drawRange window is consistent', () => {
    expect(drawRange(scores, SEED, 501, 5)).toEqual(drawRange(scores, SEED, 1, 505).slice(-5));
  });
  it('findCombo finds draw 777', () => {
    const combo = drawRange(scores, SEED, 777, 1)[0];
    const r = findCombo(scores, SEED, 2000, [...combo].reverse());
    expect(r.indices).toContain(777);
    expect(r.total).toBe(r.indices.length);
  });
  it('recordsCsv line count and chunking', () => {
    const chunks = recordsCsv(scores, SEED, 250_000);
    expect(chunks.length).toBe(3);
    expect(chunks.every((c) => c.endsWith('\n'))).toBe(true);
    const lines = chunks.join('').split('\n').length - 1;
    expect(lines).toBe(250_001);
    expect(chunks[0].startsWith('index,n1,n2,n3,n4,n5,n6\n1,')).toBe(true);
  });
});
