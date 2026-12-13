import { backtest, drawRange, findCombo, recommend, recordsCsv, scoreNumbers } from './engine';
import type { Draw, Weights } from './engine';

type Base = { seq: number; history: Draw[]; weights: Weights; iterations: number };
export type WorkerRequest =
  | (Base & { kind: 'recommend' | 'backtest' })
  | (Base & { kind: 'records'; seed: number; from: number; count: number })
  | (Base & { kind: 'search'; seed: number; combo: number[] })
  | (Base & { kind: 'csv'; seed: number });

self.onmessage = (e: MessageEvent<WorkerRequest>) => {
  const req = e.data;
  const { kind, seq, history, weights, iterations } = req;
  try {
    if (req.kind === 'records') {
      const scores = scoreNumbers(history, weights).map((d) => d.score);
      (self as unknown as Worker).postMessage({ kind, seq, result: drawRange(scores, req.seed, req.from, req.count) });
    } else if (req.kind === 'search') {
      const scores = scoreNumbers(history, weights).map((d) => d.score);
      (self as unknown as Worker).postMessage({ kind, seq, result: findCombo(scores, req.seed, iterations, req.combo) });
    } else if (req.kind === 'csv') {
      const scores = scoreNumbers(history, weights).map((d) => d.score);
      const blob = new Blob(recordsCsv(scores, req.seed, iterations), { type: 'text/csv' });
      (self as unknown as Worker).postMessage({ kind, seq, result: blob });
    } else if (kind === 'backtest') {
      (self as unknown as Worker).postMessage({ kind, seq, result: backtest(history, weights, 100) });
    } else {
      (self as unknown as Worker).postMessage({ kind, seq, result: recommend(history, weights, iterations) });
    }
  } catch (err) {
    (self as unknown as Worker).postMessage({ kind, seq, error: String(err) });
  }
};
