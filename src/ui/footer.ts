import { STR } from '../strings/ko';
import { el } from './dom';

export function renderFooter(host: HTMLElement): void {
  const f = el('footer', 'disclaimer', STR.footer.disclaimer);
  host.appendChild(f);
}
