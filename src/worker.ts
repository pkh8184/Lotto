import { backtest, recommend } from './engine';
import type { Draw, Weights } from './engine';

export type WorkerRequest = {
  seq: number;
  kind: 'recommend' | 'backtest';
  history: Draw[];
  weights: Weights;
  iterations: number;
};

self.onmessage = (e: MessageEvent<WorkerRequest>) => {
  const { kind, seq, history, weights, iterations } = e.data;
  try {
    if (kind === 'backtest') {
      (self as unknown as Worker).postMessage({ kind, seq, result: backtest(history, weights, 100) });
    } else {
      (self as unknown as Worker).postMessage({ kind, seq, result: recommend(history, weights, iterations) });
    }
  } catch (err) {
    (self as unknown as Worker).postMessage({ kind, seq, error: String(err) });
  }
};
