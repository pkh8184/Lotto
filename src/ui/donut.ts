import { STR } from '../strings/ko';
import { el } from './dom';

const NS = 'http://www.w3.org/2000/svg';
const SIZE = 200;
const THICK = 28;
const GAP_PX = 2;
const R = (SIZE - THICK) / 2;
const C = SIZE / 2;
const TOP_COLOR = '#3182F6';
const REST_COLOR = '#D1D6DB';
const EXPECTED_PCT = (10 / 45) * 100;
const nf = new Intl.NumberFormat('ko-KR');

export type DonutShare = { top: number; rest: number; topPct: number; expectedPct: number };

export function donutShare(counts: number[], top10: number[]): DonutShare {
  const total = counts.reduce((a, b) => a + b, 0);
  const top = top10.reduce((a, n) => a + (counts[n - 1] ?? 0), 0);
  const rest = total - top;
  return { top, rest, topPct: total > 0 ? (top / total) * 100 : 0, expectedPct: EXPECTED_PCT };
}

const pt = (a: number): [number, number] => [C + R * Math.sin(a), C - R * Math.cos(a)];

function arcPath(a0: number, a1: number): string {
  if (a1 - a0 >= Math.PI * 2 - 1e-9) {
    const [x, y] = pt(0);
    const [x2, y2] = pt(Math.PI);
    return `M${x} ${y} A${R} ${R} 0 1 1 ${x2} ${y2} A${R} ${R} 0 1 1 ${x} ${y}`;
  }
  const [x0, y0] = pt(a0);
  const [x1, y1] = pt(a1);
  return `M${x0} ${y0} A${R} ${R} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1} ${y1}`;
}

function svg<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string>): SVGElementTagNameMap[K] {
  const e = document.createElementNS(NS, tag);
  for (const k of Object.keys(attrs)) e.setAttribute(k, attrs[k]);
  return e;
}

export function renderDonut(host: HTMLElement): { update(counts: number[], top10: number[]): void } {
  const root = el('div', 'donut');
  const wrap = el('div', 'donut-chart');
  const s = svg('svg', { viewBox: `0 0 ${SIZE} ${SIZE}`, class: 'donut-svg', role: 'img' });
  const centerBox = el('div', 'donut-center');
  const centerPct = el('div', 'donut-pct');
  centerBox.appendChild(centerPct);
  centerBox.appendChild(el('div', 'donut-cap', STR.counts.donut.centerLabel));
  const tip = el('div', 'donut-tip');
  tip.hidden = true;
  wrap.appendChild(s);
  wrap.appendChild(centerBox);
  wrap.appendChild(tip);
  root.appendChild(wrap);

  const legend = el('ul', 'donut-legend');
  const mkLegend = (color: string, name: string): HTMLElement => {
    const li = el('li', 'donut-leg');
    const dot = el('span', 'donut-dot');
    dot.style.background = color;
    const label = el('span', 'donut-leg-name', name);
    const val = el('span', 'donut-leg-val');
    li.appendChild(dot);
    li.appendChild(label);
    li.appendChild(val);
    legend.appendChild(li);
    return val;
  };
  const topVal = mkLegend(TOP_COLOR, STR.counts.donut.topName);
  const restVal = mkLegend(REST_COLOR, STR.counts.donut.restName);
  root.appendChild(legend);
  const base = el('p', 'note donut-base');
  root.appendChild(base);
  host.appendChild(root);

  const showTip = (text: string, e: PointerEvent): void => {
    const r = wrap.getBoundingClientRect();
    tip.textContent = text;
    tip.hidden = false;
    const x = Math.min(Math.max(e.clientX - r.left, 0), r.width);
    tip.style.left = `${x}px`;
    tip.style.top = `${e.clientY - r.top - 12}px`;
  };
  let pinned: SVGElement | null = null;

  const bind = (path: SVGElement, text: string): void => {
    path.addEventListener('pointerenter', (e) => showTip(text, e));
    path.addEventListener('pointermove', (e) => showTip(text, e));
    path.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'touch') return;
      tip.hidden = true;
      pinned = null;
    });
    path.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return;
      if (pinned === path && !tip.hidden) { tip.hidden = true; pinned = null; return; }
      pinned = path;
      showTip(text, e);
    });
  };

  return {
    update(counts, top10) {
      const d = donutShare(counts, top10);
      const total = d.top + d.rest;
      const pctRest = total > 0 ? 100 - d.topPct : 0;
      const topP = d.topPct.toFixed(1);
      const restP = pctRest.toFixed(1);
      const diff = d.topPct - d.expectedPct;
      centerPct.textContent = `${topP}%`;
      topVal.textContent = STR.counts.donut.legend(nf.format(d.top), topP);
      restVal.textContent = STR.counts.donut.legend(nf.format(d.rest), restP);
      base.textContent = STR.counts.donut.baseline(d.expectedPct.toFixed(1), `${diff > 0 ? '+' : ''}${diff.toFixed(1)}`);
      s.setAttribute('aria-label', STR.counts.donut.aria(topP, d.expectedPct.toFixed(1)));
      while (s.firstChild) s.removeChild(s.firstChild);
      tip.hidden = true;
      pinned = null;
      if (total <= 0) return;
      const full = Math.PI * 2;
      const gap = (GAP_PX / R);
      const slices = [
        { frac: d.top / total, color: TOP_COLOR, name: STR.counts.donut.topName, count: d.top, pct: topP },
        { frac: d.rest / total, color: REST_COLOR, name: STR.counts.donut.restName, count: d.rest, pct: restP },
      ].filter((x) => x.frac > 0);
      let a = 0;
      for (const sl of slices) {
        const span = sl.frac * full;
        const single = slices.length === 1;
        const a0 = single ? 0 : a + gap / 2;
        const a1 = single ? full : a + span - gap / 2;
        const p = svg('path', {
          d: arcPath(a0, Math.max(a1, a0 + 1e-4)),
          fill: 'none',
          stroke: sl.color,
          'stroke-width': String(THICK),
          'pointer-events': 'stroke',
        });
        bind(p, STR.counts.donut.tip(sl.name, nf.format(sl.count), sl.pct));
        s.appendChild(p);
        a += span;
      }
    },
  };
}
