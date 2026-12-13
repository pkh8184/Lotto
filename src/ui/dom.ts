export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

export function ballClass(n: number): string {
  if (n <= 10) return 'ball b1';
  if (n <= 20) return 'ball b2';
  if (n <= 30) return 'ball b3';
  if (n <= 40) return 'ball b4';
  return 'ball b5';
}

export function ball(n: number): HTMLElement {
  return el('span', ballClass(n), String(n));
}

export function balls(nums: number[]): HTMLElement {
  const w = el('span', 'balls');
  for (const n of nums) w.appendChild(ball(n));
  return w;
}

export function section(title: string): { root: HTMLElement; body: HTMLElement } {
  const root = el('section', 'card');
  root.appendChild(el('h2', undefined, title));
  const body = el('div', 'card-body');
  root.appendChild(body);
  return { root, body };
}

export function clear(e: HTMLElement): void {
  while (e.firstChild) e.removeChild(e.firstChild);
}
