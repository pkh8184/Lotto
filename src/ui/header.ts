import { STR } from '../strings/ko';
import type { Draw } from '../engine';
import { el } from './dom';

export function renderHeader(host: HTMLElement, draws: Draw[]): void {
  const last = draws[draws.length - 1];
  const h = el('header', 'page-header');
  h.appendChild(el('h1', undefined, STR.header.title));
  if (last) h.appendChild(el('p', 'muted', STR.header.latest(last.round, last.date.slice(0, 10))));
  host.appendChild(h);
}
