import { STR } from '../strings/ko';
import { el } from './dom';

export type Source = 'official' | 'custom';

export type SourceToggle = {
  root: HTMLElement;
  set: (source: Source, customAvailable: boolean) => void;
  setDisabled: (disabled: boolean) => void;
};

export function renderSourceToggle(onChange: (s: Source) => void): SourceToggle {
  const root = el('div', 'seg');
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', STR.sim.sourceLabel);
  const official = el('button', 'seg-btn', STR.sim.official);
  const custom = el('button', 'seg-btn', STR.sim.custom);
  official.type = 'button';
  custom.type = 'button';
  root.appendChild(official);
  root.appendChild(custom);
  let customAvailable = false;
  let locked = false;
  const apply = (): void => {
    official.disabled = locked;
    custom.disabled = locked || !customAvailable;
  };
  official.onclick = () => onChange('official');
  custom.onclick = () => onChange('custom');
  return {
    root,
    set: (source, avail) => {
      customAvailable = avail;
      official.setAttribute('aria-pressed', String(source === 'official'));
      custom.setAttribute('aria-pressed', String(source === 'custom'));
      official.classList.toggle('on', source === 'official');
      custom.classList.toggle('on', source === 'custom');
      apply();
    },
    setDisabled: (d) => {
      locked = d;
      apply();
    },
  };
}
