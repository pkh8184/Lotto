import { STR } from '../strings/ko';
import type { BacktestResult, Weights } from '../engine';
import { weightsText } from './weights';
import { balls, clear, el, section } from './dom';

export type BacktestUi = {
  setRunning: () => void;
  show: (r: BacktestResult, used: Weights) => void;
  showError: () => void;
};

export function renderBacktest(host: HTMLElement): BacktestUi {
  const { root, body } = section(STR.backtest.title);
  body.appendChild(el('p', 'note', STR.backtest.explain));
  const out = el('div');
  out.setAttribute('aria-live', 'polite');
  body.appendChild(out);
  host.appendChild(root);
  return {
    setRunning: () => {
      clear(out);
      out.appendChild(el('p', 'status', STR.backtest.running));
    },
    showError: () => {
      clear(out);
      out.appendChild(el('p', 'status', STR.backtest.error));
    },
    show: (r, used) => {
      clear(out);
      const sum = el('div', 'summary');
      sum.appendChild(el('strong', undefined, STR.backtest.avg(r.avgHits)));
      sum.appendChild(el('span', undefined, STR.backtest.baseline(r.baseline)));
      sum.appendChild(el('span', undefined, STR.backtest.diff(r.avgHits - r.baseline)));
      out.appendChild(sum);
      out.appendChild(el('p', 'note', STR.backtest.noise));
      out.appendChild(el('p', 'note', STR.weights.usedWeights(weightsText(used))));
      const list = el('ul', 'rows');
      for (const row of [...r.rows].reverse()) {
        const li = el('li', 'row');
        const top = el('div', 'row-top');
        top.appendChild(el('strong', undefined, STR.common.round(row.round)));
        top.appendChild(el('span', row.hits > 0 ? 'badge on' : 'badge', STR.common.hits(row.hits)));
        li.appendChild(top);
        li.appendChild(balls(row.picks));
        list.appendChild(li);
      }
      out.appendChild(list);
    },
  };
}
