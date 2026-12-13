import { describe, expect, it } from 'vitest';
import { pageStart, parseCombo, parseJump } from '../src/ui/records';

describe('records ui helpers', () => {
  it('clamps jump input', () => {
    expect(parseJump('0')).toBe(1);
    expect(parseJump('2000000')).toBe(1_000_000);
    expect(parseJump('12.9')).toBe(12);
    expect(parseJump('1,000')).toBe(1000);
    expect(parseJump(' 1 000 ')).toBe(1000);
    expect(parseJump('abc')).toBeNull();
    expect(pageStart(250)).toBe(201);
    expect(pageStart(100)).toBe(1);
  });
  it('validates combos', () => {
    expect(parseCombo('1 2 3 4 5 6')).toEqual([1, 2, 3, 4, 5, 6]);
    expect(parseCombo('1,2,3,4,5,5')).toBeNull();
    expect(parseCombo('1 2 3 4 5 46')).toBeNull();
    expect(parseCombo('1 2 3')).toBeNull();
  });
});
