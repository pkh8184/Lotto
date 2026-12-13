import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeDraws, DEFAULT_WEIGHTS, recommend, mergeDraws, upsertRecommendation } from '../src/engine/index';
import type { Draw, Recommendation } from '../src/engine/index';

const BASE = 'https://smok95.github.io/lotto/results';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const drawsPath = resolve(root, 'public/data/draws.json');
const recsPath = resolve(root, 'public/data/recommendations.json');

async function readJson<T>(path: string): Promise<T[]> {
  let text: string;
  try {
    text = await readFile(path, 'utf8');
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw e;
  }
  return JSON.parse(text) as T[];
}

function isValidRaw(x: unknown): boolean {
  const r = x as { draw_no?: unknown; numbers?: unknown; bonus_no?: unknown } | null;
  if (!r || typeof r.draw_no !== 'number' || !Array.isArray(r.numbers) || r.numbers.length !== 6) return false;
  const inRange = (n: unknown): boolean => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 45;
  return r.numbers.every(inRange) && new Set(r.numbers).size === 6 && inRange(r.bonus_no);
}

function cleanRaw(raw: unknown[]): unknown[] {
  return raw.filter(x => {
    const ok = isValidRaw(x);
    if (!ok) console.warn('[weekly] skipping malformed draw:', JSON.stringify(x));
    return ok;
  });
}

const get = (url: string) => fetch(url, { signal: AbortSignal.timeout(20000) });

async function fetchNew(existing: Draw[]): Promise<Draw[]> {
  if (existing.length === 0) {
    const res = await get(`${BASE}/all.json`);
    if (!res.ok) throw new Error(`all.json HTTP ${res.status}`);
    return normalizeDraws(cleanRaw((await res.json()) as unknown[]));
  }
  const out: unknown[] = [];
  try {
    for (let n = existing[existing.length - 1].round + 1; ; n++) {
      const res = await get(`${BASE}/${n}.json`);
      if (res.status === 404) break;
      if (!res.ok) throw new Error(`${n}.json HTTP ${res.status}`);
      const raw = await res.json();
      if (!isValidRaw(raw)) {
        console.warn(`[weekly] round ${n} malformed; stopping to avoid gaps`);
        break;
      }
      out.push(raw);
    }
  } catch (e) {
    console.warn('[weekly] fetch interrupted, keeping rounds fetched so far:', e);
  }
  return normalizeDraws(out);
}

async function main() {
  await mkdir(dirname(drawsPath), { recursive: true });
  let draws = await readJson<Draw>(drawsPath);
  let recs = await readJson<Recommendation>(recsPath);
  try {
    draws = mergeDraws(draws, await fetchNew(draws));
  } catch (e) {
    console.warn('[weekly] fetch failed, keeping existing data:', e);
  }
  await writeFile(drawsPath, '[\n' + draws.map(d => JSON.stringify(d)).join(',\n') + '\n]\n');
  if (draws.length === 0) {
    await writeFile(recsPath, JSON.stringify(recs, null, 2) + '\n');
    console.warn('[weekly] no draws available; skipping recommendation');
    return;
  }
  const rec = recommend(draws, DEFAULT_WEIGHTS);
  recs = upsertRecommendation(recs, rec, draws);
  await writeFile(recsPath, JSON.stringify(recs, null, 2) + '\n');
  console.log(`[weekly] draws up to ${draws[draws.length - 1].round}; target ${rec.targetRound}; top10 ${rec.top10.join(',')}`);
}

main().catch(e => {
  console.error('[weekly] fatal error:', e);
  process.exit(1);
});
