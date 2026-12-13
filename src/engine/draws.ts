import type { Draw } from './types';

type RawDraw = { draw_no: number; numbers: number[]; bonus_no: number; date: string };

export function normalizeDraws(raw: unknown[]): Draw[] {
  const byRound = new Map<number, Draw>();
  for (const item of raw) {
    const r = item as RawDraw;
    if (byRound.has(r.draw_no)) continue;
    byRound.set(r.draw_no, {
      round: r.draw_no,
      date: r.date,
      numbers: [...r.numbers].sort((a, b) => a - b),
      bonus: r.bonus_no,
    });
  }
  return [...byRound.values()].sort((a, b) => a.round - b.round);
}
