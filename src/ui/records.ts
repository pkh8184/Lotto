import { STR } from '../strings/ko';
import { balls, clear, el, section } from './dom';
import { renderSourceToggle } from './source';
import type { Source, SourceToggle } from './source';

export const SIM_TOTAL = 1_000_000;
export const PAGE_SIZE = 100;
const nf = new Intl.NumberFormat('ko-KR');

export const pageStart = (n: number): number => Math.floor((n - 1) / PAGE_SIZE) * PAGE_SIZE + 1;

/** Returns an integer clamped to 1..SIM_TOTAL, or null when the text is not a number. */
export function parseJump(text: string): number | null {
  const t = text.replace(/[,\s]/g, '');
  if (!/^-?\d+(\.\d+)?$/.test(t)) return null;
  const v = Math.trunc(Number(t));
  return Math.min(SIM_TOTAL, Math.max(1, v));
}

/** Returns six distinct integers 1..45, or null when the text is invalid. */
export function parseCombo(text: string): number[] | null {
  const parts = text.trim().split(/[\s,]+/).filter((p) => p !== '');
  if (parts.length !== 6 || !parts.every((p) => /^\d+$/.test(p))) return null;
  const nums = parts.map(Number);
  if (nums.some((n) => n < 1 || n > 45) || new Set(nums).size !== 6) return null;
  return nums;
}

export type RecordsHandlers = {
  onSource: (s: Source) => void;
  onPage: (from: number) => void;
  onSearch: (combo: number[]) => void;
  onCsv: () => void;
};

export type RecordsUi = {
  toggle: SourceToggle;
  /** Sets the active source label (null = no data) and clears results. */
  setContext: (round: number | null) => void;
  showPage: (draws: number[][], from: number) => void;
  showSearch: (res: { total: number; indices: number[] }) => void;
  setBusy: (text: string | null) => void;
  showError: () => void;
};

export function renderRecords(host: HTMLElement, h: RecordsHandlers): RecordsUi {
  const { root, body } = section(STR.records.title);
  body.appendChild(el('p', 'muted', STR.records.explain));
  const toggle = renderSourceToggle(h.onSource);
  body.appendChild(toggle.root);
  const ctxLine = el('p', 'note');
  body.appendChild(ctxLine);

  // Controls
  const controls = el('div', 'sim-controls');
  const jumpRow = el('div', 'inline-form');
  const jumpInput = el('input');
  jumpInput.type = 'text';
  jumpInput.inputMode = 'numeric';
  jumpInput.placeholder = STR.records.jumpPlaceholder;
  jumpInput.setAttribute('aria-label', STR.records.jumpLabel);
  const jumpBtn = el('button', 'btn small', STR.records.jumpGo);
  jumpBtn.type = 'button';
  jumpRow.appendChild(jumpInput);
  jumpRow.appendChild(jumpBtn);

  const comboRow = el('div', 'inline-form');
  const comboInput = el('input');
  comboInput.type = 'text';
  comboInput.inputMode = 'numeric';
  comboInput.placeholder = STR.records.comboPlaceholder;
  comboInput.setAttribute('aria-label', STR.records.comboLabel);
  const comboBtn = el('button', 'btn small', STR.records.comboSearch);
  comboBtn.type = 'button';
  comboRow.appendChild(comboInput);
  comboRow.appendChild(comboBtn);

  controls.appendChild(el('h3', undefined, STR.records.jumpLabel));
  controls.appendChild(jumpRow);
  controls.appendChild(el('h3', undefined, STR.records.comboLabel));
  controls.appendChild(comboRow);
  body.appendChild(controls);

  const hint = el('p', 'note hint');
  hint.setAttribute('aria-live', 'polite');
  body.appendChild(hint);
  const status = el('p', 'status');
  status.setAttribute('aria-live', 'polite');
  body.appendChild(status);

  const searchBox = el('div', 'search-result');
  body.appendChild(searchBox);

  // Pager
  const pager = el('div', 'pager');
  const prev = el('button', 'btn small', STR.records.prev);
  const next = el('button', 'btn small', STR.records.next);
  prev.type = 'button';
  next.type = 'button';
  const rangeText = el('span', 'pager-text');
  pager.appendChild(prev);
  pager.appendChild(rangeText);
  pager.appendChild(next);
  body.appendChild(pager);

  const list = el('ol', 'rows rec-rows');
  body.appendChild(list);

  const csv = el('button', 'btn', STR.records.csv);
  csv.type = 'button';
  csv.classList.add('csv-btn');
  body.appendChild(csv);
  host.appendChild(root);

  let from = 1;
  let hasData = false;
  let busy = false;
  let highlight = 0;

  const syncDisabled = (): void => {
    const off = busy || !hasData;
    jumpBtn.disabled = off;
    comboBtn.disabled = off;
    jumpInput.disabled = off;
    comboInput.disabled = off;
    csv.disabled = off;
    prev.disabled = off || from <= 1;
    next.disabled = off || from + PAGE_SIZE > SIM_TOTAL;
    toggle.setDisabled(busy);
    for (const b of searchBox.querySelectorAll('button')) (b as HTMLButtonElement).disabled = off;
  };

  const go = (idx: number): void => {
    highlight = 0;
    h.onPage(pageStart(idx));
  };

  jumpBtn.onclick = () => {
    const v = parseJump(jumpInput.value);
    if (v === null) { hint.textContent = STR.records.jumpInvalid; return; }
    hint.textContent = '';
    jumpInput.value = String(v);
    go(v);
  };
  jumpInput.onkeydown = (e) => { if (e.key === 'Enter') jumpBtn.click(); };
  comboBtn.onclick = () => {
    const combo = parseCombo(comboInput.value);
    if (!combo) { hint.textContent = STR.records.comboInvalid; return; }
    hint.textContent = '';
    h.onSearch(combo);
  };
  comboInput.onkeydown = (e) => { if (e.key === 'Enter') comboBtn.click(); };
  prev.onclick = () => { highlight = 0; h.onPage(Math.max(1, from - PAGE_SIZE)); };
  next.onclick = () => { highlight = 0; h.onPage(from + PAGE_SIZE); };
  csv.onclick = () => h.onCsv();

  const reset = (): void => {
    from = 1;
    highlight = 0;
    clear(list);
    clear(searchBox);
    hint.textContent = '';
    status.textContent = '';
    rangeText.textContent = '';
  };

  reset();
  syncDisabled();

  return {
    toggle,
    setContext: (round) => {
      reset();
      busy = false;
      hasData = round !== null;
      ctxLine.textContent = round === null ? STR.records.empty : STR.records.target(round);
      syncDisabled();
    },
    showPage: (draws, f) => {
      from = f;
      clear(list);
      draws.forEach((d, i) => {
        const idx = f + i;
        const li = el('li', idx === highlight ? 'row rec-row hl' : 'row rec-row');
        li.appendChild(el('span', 'rec-idx', nf.format(idx)));
        li.appendChild(balls(d));
        list.appendChild(li);
      });
      rangeText.textContent = STR.records.range(nf.format(f), nf.format(f + draws.length - 1), nf.format(SIM_TOTAL));
      syncDisabled();
    },
    showSearch: ({ total, indices }) => {
      clear(searchBox);
      if (total === 0) {
        searchBox.appendChild(el('p', 'note', STR.records.searchNone));
      } else {
        searchBox.appendChild(el('p', 'note', STR.records.searchTotal(nf.format(total))));
        if (total > indices.length) searchBox.appendChild(el('p', 'note', STR.records.searchLimited(nf.format(indices.length))));
        const chips = el('div', 'chips');
        for (const idx of indices) {
          const b = el('button', 'chip', nf.format(idx));
          b.type = 'button';
          b.onclick = () => { highlight = idx; h.onPage(pageStart(idx)); };
          chips.appendChild(b);
        }
        searchBox.appendChild(chips);
      }
      syncDisabled();
    },
    setBusy: (text) => {
      busy = text !== null;
      status.textContent = text ?? '';
      syncDisabled();
    },
    showError: () => {
      busy = false;
      status.textContent = STR.records.error;
      syncDisabled();
    },
  };
}
