import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';

const root = resolve(__dirname, '..');

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

describe('strings', () => {
  it('STR has required top-level keys', async () => {
    const { STR } = await import('../src/strings/ko');
    for (const k of ['meta', 'header', 'recommend', 'scores', 'weights', 'past', 'backtest', 'footer', 'rules', 'common']) {
      expect(STR, k).toHaveProperty(k);
    }
  });

  it('no Korean characters outside src/strings and in index.html', () => {
    const stringsDir = join(root, 'src', 'strings') + sep;
    const files = walk(join(root, 'src')).filter((f) => !f.startsWith(stringsDir));
    files.push(join(root, 'index.html'));
    expect(files.length).toBeGreaterThan(1);
    for (const f of files) {
      expect(/[가-힣]/.test(readFileSync(f, 'utf8')), f).toBe(false);
    }
  });
});
