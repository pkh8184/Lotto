import './style.css';
import { DEFAULT_WEIGHTS, scoreNumbers } from './engine';
import type { BacktestResult, Draw, Recommendation, RuleKey, Weights } from './engine';
import { STR } from './strings/ko';
import { clear, el } from './ui/dom';
import { renderHeader } from './ui/header';
import { renderRecommend } from './ui/recommend';
import { renderScores } from './ui/scores';
import { renderWeights } from './ui/weights';
import { renderPast } from './ui/past';
import { renderBacktest } from './ui/backtest';
import { renderFooter } from './ui/footer';
import type { WorkerRequest } from './worker';

const ITERATIONS = 1_000_000;
const KEYS = Object.keys(DEFAULT_WEIGHTS) as RuleKey[];
const sameWeights = (a: Weights, b: Weights): boolean => KEYS.every((k) => Math.abs(a[k] - b[k]) < 1e-9);

document.title = STR.meta.title;
document.querySelector('meta[name="description"]')?.setAttribute('content', STR.meta.description);

async function loadJson<T>(name: string): Promise<T> {
  const res = await fetch(import.meta.env.BASE_URL + 'data/' + name);
  if (!res.ok) throw new Error(name);
  return (await res.json()) as T;
}

type WorkerReply =
  | { kind: 'recommend'; seq: number; result: Recommendation }
  | { kind: 'backtest'; seq: number; result: BacktestResult }
  | { kind: 'recommend' | 'backtest'; seq: number; error: string };

async function main(): Promise<void> {
  const app = document.getElementById('app') as HTMLElement;
  app.className = 'container';
  const loading = el('p', 'status', STR.common.loading);
  loading.setAttribute('aria-live', 'polite');
  app.appendChild(loading);

  try {
    const [draws, recs] = await Promise.all([
      loadJson<Draw[]>('draws.json'),
      loadJson<Recommendation[]>('recommendations.json'),
    ]);
    const official = recs[recs.length - 1];
    const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });

    clear(app);
    renderHeader(app, draws);
    renderRecommend(app, official);

    let custom: { weights: Weights; counts: number[] } | null = null;
    let current: Weights = { ...DEFAULT_WEIGHTS };
    const countsFor = (w: Weights): number[] | null => {
      if (custom && sameWeights(custom.weights, w)) return custom.counts;
      if (official && sameWeights(w, DEFAULT_WEIGHTS)) return official.counts;
      return null;
    };
    const scoresUi = renderScores(app, scoreNumbers(draws, current), countsFor(current));
    const refreshScores = (): void => scoresUi.update(scoreNumbers(draws, current), countsFor(current));

    const seqs = { recommend: 0, backtest: 0 };
    const pendingWeights: Record<'recommend' | 'backtest', Weights> = { recommend: current, backtest: current };
    const send = (kind: WorkerRequest['kind'], weights: Weights): void => {
      const seq = ++seqs[kind];
      pendingWeights[kind] = weights;
      worker.postMessage({ kind, seq, history: draws, weights, iterations: ITERATIONS } satisfies WorkerRequest);
    };

    let backtestTimer: number | undefined;
    let bt: ReturnType<typeof renderBacktest>;
    const runBacktest = (w: Weights): void => {
      bt.setRunning();
      send('backtest', w);
    };
    const weightsUi = renderWeights(
      app,
      (w) => {
        weightsUi.setRunning(true);
        send('recommend', w);
      },
      (w) => {
        current = w;
        refreshScores();
        window.clearTimeout(backtestTimer);
        backtestTimer = window.setTimeout(() => runBacktest(w), 400);
      },
    );
    renderPast(app, recs);
    bt = renderBacktest(app);
    renderFooter(app);

    worker.onmessage = (e: MessageEvent<WorkerReply>) => {
      const m = e.data;
      if (m.seq !== seqs[m.kind]) return;
      if ('error' in m) {
        if (m.kind === 'recommend') { weightsUi.setRunning(false); weightsUi.showError(); }
        else bt.showError();
        return;
      }
      if (m.kind === 'recommend') {
        weightsUi.setRunning(false);
        weightsUi.showResult(m.result, pendingWeights.recommend);
        custom = { weights: pendingWeights.recommend, counts: m.result.counts };
        refreshScores();
      } else {
        bt.show(m.result, pendingWeights.backtest);
      }
    };
    worker.onerror = () => {
      weightsUi.setRunning(false);
      weightsUi.showError();
      bt.showError();
    };

    runBacktest(DEFAULT_WEIGHTS);
  } catch {
    clear(app);
    app.appendChild(el('p', 'status', STR.common.loadError));
  }
}

void main();
