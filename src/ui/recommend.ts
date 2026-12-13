import { STR } from '../strings/ko';
import type { Recommendation } from '../engine';
import { balls, el, section } from './dom';

export function renderCombos(host: HTMLElement, combos: number[][]): void {
  if (combos.length === 0) {
    host.appendChild(el('p', 'muted', STR.recommend.noCombos));
    return;
  }
  const list = el('ol', 'combos');
  combos.forEach((c) => {
    const li = el('li');
    li.appendChild(balls(c));
    list.appendChild(li);
  });
  host.appendChild(list);
}

export function renderRecommend(host: HTMLElement, rec: Recommendation | undefined): void {
  const { root, body } = section(STR.recommend.title);
  if (!rec) {
    body.appendChild(el('p', 'muted', STR.recommend.empty));
  } else {
    body.appendChild(el('p', 'muted', STR.recommend.target(rec.targetRound)));
    body.appendChild(el('h3', undefined, STR.recommend.top10));
    body.appendChild(balls(rec.top10));
    body.appendChild(el('h3', undefined, STR.recommend.combosTitle));
    body.appendChild(el('p', 'note', STR.recommend.combosExplain));
    renderCombos(body, rec.combos);
  }
  host.appendChild(root);
}
