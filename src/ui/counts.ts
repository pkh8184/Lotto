import { STR } from '../strings/ko';
import { ball, clear, el, section } from './dom';
import { SIM_TOTAL } from './records';
import { renderDonut } from './donut';
import { renderSourceToggle } from './source';
import type { Source, SourceToggle } from './source';

const TOTAL_PICKS = SIM_TOTAL * 6;
const nf = new Intl.NumberFormat('ko-KR');

export type CountsUi = {
  toggle: SourceToggle;
  update: (counts: number[] | null, targetRound: number | null, top10?: number[] | null) => void;
};

export function renderCounts(host: HTMLElement, onSource: (s: Source) => void): CountsUi {
  const { root, body } = section(STR.counts.title);
  body.appendChild(el('p', 'muted', STR.counts.explain(nf.format(TOTAL_PICKS))));
  const toggle = renderSourceToggle(onSource);
  body.appendChild(toggle.root);

  const donut = renderDonut(body);
  const donutBox = body.lastElementChild as HTMLElement;

  const sortBar = el('div', 'seg');
  sortBar.setAttribute('role', 'group');
  sortBar.setAttribute('aria-label', STR.counts.sortLabel);
  const byNum = el('button', 'seg-btn', STR.counts.sortNumber);
  const byCnt = el('button', 'seg-btn', STR.counts.sortCount);
  byNum.type = 'button';
  byCnt.type = 'button';
  sortBar.appendChild(byNum);
  sortBar.appendChild(byCnt);
  body.appendChild(sortBar);

  const info = el('p', 'note');
  body.appendChild(info);
  const list = el('ol', 'rows count-rows');
  body.appendChild(list);
  host.appendChild(root);

  let data: number[] | null = null;
  let round: number | null = null;
  let sort: 'number' | 'count' = 'number';

  const render = (): void => {
    clear(list);
    byNum.classList.toggle('on', sort === 'number');
    byCnt.classList.toggle('on', sort === 'count');
    byNum.setAttribute('aria-pressed', String(sort === 'number'));
    byCnt.setAttribute('aria-pressed', String(sort === 'count'));
    if (!data) {
      info.textContent = STR.counts.empty;
      return;
    }
    info.textContent = STR.counts.info(round ?? 0, nf.format(TOTAL_PICKS), nf.format(Math.round(TOTAL_PICKS / data.length)));
    const expected = TOTAL_PICKS / data.length;
    const max = Math.max(...data, 1);
    const order = data.map((c, i) => ({ n: i + 1, c }));
    if (sort === 'count') order.sort((a, b) => b.c - a.c || a.n - b.n);
    for (const { n, c } of order) {
      const li = el('li', 'row count-row');
      li.setAttribute('aria-label', STR.counts.rowLabel(n, nf.format(c)));
      const main = el('div', 'count-main');
      main.appendChild(ball(n));
      const track = el('div', 'bar-track');
      const fill = el('div', 'bar-fill');
      fill.style.width = `${(c / max) * 100}%`;
      track.appendChild(fill);
      main.appendChild(track);
      main.appendChild(el('span', 'count-val', nf.format(c)));
      li.appendChild(main);
      const diff = Math.round(c - expected);
      const pct = ((c / TOTAL_PICKS) * 100).toFixed(2);
      li.appendChild(el('div', 'count-sub', STR.counts.sub(pct, `${diff > 0 ? '+' : ''}${nf.format(diff)}`)));
      list.appendChild(li);
    }
  };

  byNum.onclick = () => { sort = 'number'; render(); };
  byCnt.onclick = () => { sort = 'count'; render(); };
  render();

  return {
    toggle,
    update: (counts, targetRound, top10) => {
      data = counts;
      donutBox.hidden = !(counts && top10);
      if (counts && top10) donut.update(counts, top10);
      round = targetRound;
      render();
    },
  };
}
