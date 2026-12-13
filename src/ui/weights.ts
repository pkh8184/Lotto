import { STR } from '../strings/ko';
import { DEFAULT_WEIGHTS } from '../engine';
import type { Recommendation, RuleKey, Weights } from '../engine';
import { balls, clear, el, section } from './dom';
import { renderCombos } from './recommend';

const RULE_KEYS: RuleKey[] = ['lastDraw', 'recent5', 'recent10', 'gap', 'lastDigit', 'frequency'];

export function weightsText(w: Weights): string {
  return RULE_KEYS.map((k) => `${STR.rules[k].label} ${w[k].toFixed(1)}`).join(', ');
}

export type WeightsUi = {
  getWeights: () => Weights;
  setRunning: (running: boolean) => void;
  showResult: (rec: Recommendation, used: Weights) => void;
  showError: () => void;
};

export function renderWeights(
  host: HTMLElement,
  onRun: (w: Weights) => void,
  onChange: (w: Weights) => void,
): WeightsUi {
  const { root, body } = section(STR.weights.title);
  body.appendChild(el('p', 'muted', STR.weights.explain));
  const current: Weights = { ...DEFAULT_WEIGHTS };
  const inputs = {} as Record<RuleKey, { input: HTMLInputElement; out: HTMLElement }>;

  for (const k of RULE_KEYS) {
    const row = el('div', 'slider-row');
    const id = `w-${k}`;
    const label = el('label', undefined, STR.rules[k].label);
    label.htmlFor = id;
    const out = el('span', 'slider-value', current[k].toFixed(1));
    const top = el('div', 'slider-top');
    top.appendChild(label);
    top.appendChild(out);
    const input = el('input');
    input.type = 'range';
    input.id = id;
    input.min = '0';
    input.max = '2';
    input.step = '0.1';
    input.value = String(current[k]);
    input.oninput = () => {
      current[k] = Number(input.value);
      out.textContent = current[k].toFixed(1);
      onChange({ ...current });
    };
    row.appendChild(top);
    row.appendChild(input);
    row.appendChild(el('p', 'note', STR.rules[k].desc));
    body.appendChild(row);
    inputs[k] = { input, out };
  }

  const actions = el('div', 'actions');
  const run = el('button', 'btn primary', STR.weights.rerun);
  const reset = el('button', 'btn', STR.weights.reset);
  actions.appendChild(run);
  actions.appendChild(reset);
  body.appendChild(actions);
  const status = el('p', 'status');
  status.setAttribute('aria-live', 'polite');
  body.appendChild(status);
  const result = el('div', 'result');
  body.appendChild(result);
  host.appendChild(root);

  run.onclick = () => onRun({ ...current });
  reset.onclick = () => {
    for (const k of RULE_KEYS) {
      current[k] = DEFAULT_WEIGHTS[k];
      inputs[k].input.value = String(current[k]);
      inputs[k].out.textContent = current[k].toFixed(1);
    }
    onChange({ ...current });
  };

  return {
    getWeights: () => ({ ...current }),
    setRunning: (running) => {
      run.disabled = running;
      status.textContent = running ? STR.weights.running : '';
    },
    showError: () => { status.textContent = STR.weights.error; },
    showResult: (rec, used) => {
      clear(result);
      result.appendChild(el('h3', undefined, STR.weights.resultTitle));
      result.appendChild(el('p', 'muted', STR.weights.target(rec.targetRound)));
      result.appendChild(el('p', 'note', STR.weights.usedWeights(weightsText(used))));
      result.appendChild(el('h4', undefined, STR.weights.resultTop10));
      result.appendChild(balls(rec.top10));
      result.appendChild(el('h4', undefined, STR.weights.resultCombos));
      renderCombos(result, rec.combos);
    },
  };
}
