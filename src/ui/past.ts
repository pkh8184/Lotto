import { STR } from '../strings/ko';
import type { Recommendation } from '../engine';
import { balls, el, section } from './dom';

export function renderPast(host: HTMLElement, recs: Recommendation[]): void {
  const { root, body } = section(STR.past.title);
  if (recs.length === 0) {
    body.appendChild(el('p', 'muted', STR.past.empty));
  } else {
    const list = el('ul', 'rows');
    for (const r of [...recs].reverse()) {
      const li = el('li', 'row');
      const top = el('div', 'row-top');
      top.appendChild(el('strong', undefined, STR.common.round(r.targetRound)));
      top.appendChild(el('span', r.hits === null ? 'badge' : 'badge on', r.hits === null ? STR.common.pending : STR.common.hits(r.hits)));
      li.appendChild(top);
      li.appendChild(el('div', 'row-label', STR.past.top10));
      li.appendChild(balls(r.top10));
      li.appendChild(el('div', 'row-label', STR.past.actual));
      if (r.actual) li.appendChild(balls(r.actual));
      else li.appendChild(el('div', 'muted', STR.common.pending));
      list.appendChild(li);
    }
    body.appendChild(list);
  }
  host.appendChild(root);
}
