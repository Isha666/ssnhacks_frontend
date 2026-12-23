import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('the repository works on any computer', () => {
  it('no script or source file points at a folder on one person\'s computer', () => {
    const files = execFileSync('git', ['ls-files', 'scripts', 'src', 'tests'], { encoding: 'utf8' })
      .split('\n').filter((f) => /\.(m?js|tsx?|py|sh|json|css)$/.test(f));
    expect(files.length).toBeGreaterThan(20);
    const local = /\b[A-Za-z]:[\\/]+(projects|Users)[\\/]|\/c\/(projects|Users)\/|\/(home|Users)\/\w+\//;
    expect(files.filter((f) => !f.endsWith('portable-scripts.test.ts') && local.test(readFileSync(f, 'utf8')))).toEqual([]);
  });
});
