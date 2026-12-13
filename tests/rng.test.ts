import { describe, it, expect } from 'vitest';
import { mulberry32 } from '../src/engine/rng';

describe('mulberry32', () => {
  it('same seed gives same sequence', () => {
    const a = mulberry32(1), b = mulberry32(1);
    for (let i = 0; i < 100; i++) expect(a()).toBe(b());
  });
  it('values in [0,1)', () => {
    const r = mulberry32(42);
    for (let i = 0; i < 1000; i++) { const x = r(); expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThan(1); }
  });
  it('different seeds differ', () => {
    expect(mulberry32(1)()).not.toBe(mulberry32(2)());
  });
  it('pinned regression values for seed 1', () => {
    const r = mulberry32(1);
    expect(r()).toBe(0.6270739405881613);
    expect(r()).toBe(0.002735721180215478);
    expect(r()).toBe(0.5274470399599522);
  });
});
