import { STR } from '../strings/ko';
import type { RuleKey, ScoreDetail } from '../engine';
import { ball, clear, el, section } from './dom';

const RULE_KEYS: RuleKey[] = ['lastDraw', 'recent5', 'recent10', 'gap', 'lastDigit', 'frequency'];
const TOP_ROWS = 10;

type SortKey = 'n' | 'score' | 'share' | RuleKey;

export type ScoresUi = { update: (details: ScoreDetail[], counts: number[] | null) => void };

export function renderScores(host: HTMLElement, details: ScoreDetail[], counts: number[] | null): ScoresUi {
  const { root, body } = section(STR.scores.title);
  body.appendChild(el('p', 'muted', STR.scores.explain));
  const factorToggle = el('button', 'btn link factor-toggle', STR.scores.showFactors);
  body.appendChild(factorToggle);
  const wrap = el('div', 'table-wrap');
  body.appendChild(wrap);
  host.appendChild(root);

  let data = details;
  let cnt = counts;
  let sortKey: SortKey = 'score';
  let desc = true;
  let expanded = false;
  let factorsOn = false;
  factorToggle.onclick = () => {
    factorsOn = !factorsOn;
    wrap.classList.toggle('show-factors', factorsOn);
    factorToggle.textContent = factorsOn ? STR.scores.hideFactors : STR.scores.showFactors;
  };

  const shareOf = (n: number): number | null => {
    if (!cnt) return null;
    const total = cnt.reduce((a, b) => a + b, 0);
    return total > 0 ? (cnt[n - 1] / total) * 100 : null;
  };
  const value = (d: ScoreDetail, k: SortKey): number =>
    k === 'n' ? d.n : k === 'score' ? d.score : k === 'share' ? (shareOf(d.n) ?? -1) : d.factors[k];

  const draw = (): void => {
    clear(wrap);
    const table = el('table');
    const head = el('tr');
    const cols: { key: SortKey; label: string; factor: boolean }[] = [
      { key: 'n', label: STR.scores.number, factor: false },
      { key: 'score', label: STR.scores.score, factor: false },
      ...RULE_KEYS.map((k) => ({ key: k as SortKey, label: STR.rules[k].label, factor: true })),
      { key: 'share', label: STR.scores.share, factor: false },
    ];
    for (const c of cols) {
      const th = el('th', 'sortable' + (c.factor ? ' factor' : ''), c.label);
      th.tabIndex = 0;
      th.title = STR.scores.sortedBy(c.label);
      const act = (): void => {
        if (sortKey === c.key) desc = !desc;
        else { sortKey = c.key; desc = c.key !== 'n'; }
        draw();
      };
      th.onclick = act;
      th.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } };
      if (sortKey === c.key) th.classList.add(desc ? 'desc' : 'asc');
      head.appendChild(th);
    }
    const thead = el('thead');
    thead.appendChild(head);
    table.appendChild(thead);
    const tbody = el('tbody');
    const rows = [...data].sort((a, b) => (value(a, sortKey) - value(b, sortKey)) * (desc ? -1 : 1) || a.n - b.n);
    for (const d of expanded ? rows : rows.slice(0, TOP_ROWS)) {
      const tr = el('tr');
      const td0 = el('td');
      td0.appendChild(ball(d.n));
      tr.appendChild(td0);
      tr.appendChild(el('td', 'num', d.score.toFixed(3)));
      for (const k of RULE_KEYS) tr.appendChild(el('td', 'num factor', d.factors[k].toFixed(2)));
      const sh = shareOf(d.n);
      tr.appendChild(el('td', 'num', sh === null ? STR.scores.noShare : STR.common.percent(sh)));
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    wrap.appendChild(table);
    const toggle = el('button', 'btn link', expanded ? STR.scores.showLess : STR.scores.showAll);
    toggle.onclick = () => { expanded = !expanded; draw(); };
    wrap.appendChild(toggle);
  };
  draw();
  return { update: (d, c) => { data = d; cnt = c; draw(); } };
}
