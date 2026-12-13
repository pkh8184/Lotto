import type { Draw, RuleKey, ScoreDetail, Weights } from './types';

const NUMBER_COUNT = 45;
const MIN_SCORE = 0.01;
const LAST_DRAW_DELTA = -0.9;
const RECENT5_WINDOW = 5;
const RECENT5_MIN_COUNT = 2;
const RECENT10_WINDOW = 10;
const RECENT10_MIN_COUNT = 4;
const RECENT_BASE_DELTA = 0.1;
const RECENT_STEP_DELTA = 0.05;
const GAP_STEP = 0.02;
const GAP_CAP = 0.4;
const LAST_DIGIT_DELTA = -0.05;
const FREQUENCY_FACTOR = 0.5;

export const DEFAULT_WEIGHTS: Weights = {
  lastDraw: 1, recent5: 1, recent10: 1, gap: 1, lastDigit: 1, frequency: 1,
};

function windowCounts(history: Draw[], size: number): number[] {
  const counts = new Array<number>(NUMBER_COUNT + 1).fill(0);
  for (const d of history.slice(-size)) for (const n of d.numbers) counts[n]++;
  return counts;
}

export function scoreNumbers(history: Draw[], w: Weights): ScoreDetail[] {
  const len = history.length;
  const last = len > 0 ? history[len - 1].numbers : [];
  const lastSet = new Set(last);
  const lastDigits = new Set(last.map((n) => n % 10));
  const c5 = windowCounts(history, RECENT5_WINDOW);
  const c10 = windowCounts(history, RECENT10_WINDOW);
  const total = windowCounts(history, Math.max(len, 1));
  const mean = (6 * len) / NUMBER_COUNT;

  const result: ScoreDetail[] = [];
  for (let n = 1; n <= NUMBER_COUNT; n++) {
    let gap = len;
    for (let i = len - 1; i >= 0; i--) {
      if (history[i].numbers.includes(n)) { gap = len - 1 - i; break; }
    }
    const delta: Record<RuleKey, number> = {
      lastDraw: lastSet.has(n) ? LAST_DRAW_DELTA : 0,
      recent5: c5[n] >= RECENT5_MIN_COUNT ? RECENT_BASE_DELTA + RECENT_STEP_DELTA * (c5[n] - RECENT5_MIN_COUNT) : 0,
      recent10: c10[n] >= RECENT10_MIN_COUNT ? RECENT_BASE_DELTA + RECENT_STEP_DELTA * (c10[n] - RECENT10_MIN_COUNT) : 0,
      gap: len === 0 ? 0 : Math.min(GAP_STEP * gap, GAP_CAP),
      lastDigit: lastDigits.has(n % 10) && !lastSet.has(n) ? LAST_DIGIT_DELTA : 0,
      frequency: len === 0 ? 0 : FREQUENCY_FACTOR * (total[n] / mean - 1),
    };
    const factors = {} as Record<RuleKey, number>;
    let product = 1;
    for (const k of Object.keys(delta) as RuleKey[]) {
      factors[k] = 1 + w[k] * delta[k];
      product *= factors[k];
    }
    result.push({ n, score: Math.max(MIN_SCORE, product), factors });
  }
  return result;
}
