import './style.css';
import { DEFAULT_WEIGHTS, scoreNumbers } from './engine';
import type { BacktestResult, Draw, Recommendation, RuleKey, Weights } from './engine';
import { STR } from './strings/ko';
import { clear, el } from './ui/dom';
import { renderHeader } from './ui/header';
import { renderRecommend } from './ui/recommend';
import { renderScores } from './ui/scores';
import { renderWeights } from './ui/weights';
import { renderCounts } from './ui/counts';
import { renderRecords, PAGE_SIZE } from './ui/records';
import type { Source } from './ui/source';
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
  | { kind: 'records'; seq: number; result: number[][] }
  | { kind: 'search'; seq: number; result: { total: number; indices: number[] } }
  | { kind: 'csv'; seq: number; result: Blob }
  | { kind: 'recommend' | 'backtest' | 'records' | 'search' | 'csv'; seq: number; error: string };

type SimCtx = { source: Source; round: number; weights: Weights; counts: number[]; top10: number[] };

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

    let custom: { weights: Weights; counts: number[]; top10: number[]; round: number } | null = null;
    let source: Source = 'official';
    const simCtx = (): SimCtx | null => {
      if (source === 'custom' && custom) return { source, round: custom.round, weights: custom.weights, counts: custom.counts, top10: custom.top10 };
      if (official) return { source: 'official', round: official.targetRound, weights: DEFAULT_WEIGHTS, counts: official.counts, top10: official.top10 };
      return null;
    };
    const simRequest = (c: SimCtx) => ({
      history: draws.filter((d) => d.round < c.round),
      weights: c.weights,
      seed: c.round,
      iterations: ITERATIONS,
    });
    let lastFrom = 1;
    const sendSim = (m: { kind: 'records'; from: number; count: number } | { kind: 'search'; combo: number[] } | { kind: 'csv' }): void => {
      const c = simCtx();
      if (!c) return;
      if (m.kind === 'records') lastFrom = m.from;
      const seq = ++seqs[m.kind];
      worker.postMessage({ ...m, seq, ...simRequest(c) } as WorkerRequest);
    };
    const invalidateSim = (): void => { seqs.records++; seqs.search++; seqs.csv++; };
    let countsUi: ReturnType<typeof renderCounts>;
    let recordsUi: ReturnType<typeof renderRecords>;
    const applySource = (s: Source): void => {
      source = s;
      const c = simCtx();
      const avail = custom !== null;
      countsUi.toggle.set(source, avail);
      recordsUi.toggle.set(source, avail);
      countsUi.update(c ? c.counts : null, c ? c.round : null, c ? c.top10 : null);
      invalidateSim();
      recordsUi.setContext(c ? c.round : null);
      countsUi.toggle.setDisabled(false);
      if (c) { setSimBusy(STR.records.loading); sendSim({ kind: 'records', from: 1, count: PAGE_SIZE }); }
    };
    const setSimBusy = (t: string | null): void => {
      recordsUi.setBusy(t);
      countsUi.toggle.setDisabled(t !== null);
    };
    const onSource = (s: Source): void => applySource(s);
    countsUi = renderCounts(app, onSource);
    recordsUi = renderRecords(app, {
      onSource,
      onPage: (from) => { setSimBusy(STR.records.loading); sendSim({ kind: 'records', from, count: PAGE_SIZE }); },
      onSearch: (combo) => { setSimBusy(STR.records.searching); sendSim({ kind: 'search', combo }); },
      onCsv: () => { setSimBusy(STR.records.csvPreparing); sendSim({ kind: 'csv' }); },
    });

    let current: Weights = { ...DEFAULT_WEIGHTS };
    const countsFor = (w: Weights): number[] | null => {
      if (custom && sameWeights(custom.weights, w)) return custom.counts;
      if (official && sameWeights(w, DEFAULT_WEIGHTS)) return official.counts;
      return null;
    };
    const scoresUi = renderScores(app, scoreNumbers(draws, current), countsFor(current));
    const refreshScores = (): void => scoresUi.update(scoreNumbers(draws, current), countsFor(current));

    const seqs = { recommend: 0, backtest: 0, records: 0, search: 0, csv: 0 };
    const pendingWeights: Record<'recommend' | 'backtest', Weights> = { recommend: current, backtest: current };
    const send = (kind: 'recommend' | 'backtest', weights: Weights): void => {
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
        else if (m.kind === 'backtest') bt.showError();
        else { recordsUi.showError(); countsUi.toggle.setDisabled(false); }
        return;
      }
      if (m.kind === 'records') {
        recordsUi.showPage(m.result, lastFrom);
        setSimBusy(null);
      } else if (m.kind === 'search') {
        recordsUi.showSearch(m.result);
        setSimBusy(null);
      } else if (m.kind === 'csv') {
        const c = simCtx();
        const url = URL.createObjectURL(m.result);
        const a = el('a');
        a.href = url;
        a.download = `lotto-sim-${c ? c.round : 0}-${c ? c.source : 'official'}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        setSimBusy(null);
      } else if (m.kind === 'recommend') {
        weightsUi.setRunning(false);
        weightsUi.showResult(m.result, pendingWeights.recommend);
        custom = { weights: pendingWeights.recommend, counts: m.result.counts, top10: m.result.top10, round: m.result.targetRound };
        refreshScores();
        if (source === 'custom') applySource(source);
        else { countsUi.toggle.set(source, true); recordsUi.toggle.set(source, true); }
      } else {
        bt.show(m.result, pendingWeights.backtest);
      }
    };
    worker.onerror = () => {
      weightsUi.setRunning(false);
      weightsUi.showError();
      bt.showError();
      recordsUi.showError(); countsUi.toggle.setDisabled(false);
    };

    applySource('official');
    runBacktest(DEFAULT_WEIGHTS);
  } catch {
    clear(app);
    app.appendChild(el('p', 'status', STR.common.loadError));
  }
}

void main();
