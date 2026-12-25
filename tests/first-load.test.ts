import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('first load', () => {
  it('the 3D code waits until the page itself has arrived', () => {
    const root = readFileSync('src/Root.tsx', 'utf8');
    const page = root.indexOf('page.then(');
    expect(page).toBeGreaterThan(0);
    for (const heavy of ["import('./scene/CanvasHost')", "import('./scene/HeroProp')"]) {
      expect(root.indexOf(heavy)).toBeGreaterThan(page);
    }
  });

  it('only the picture on the first screen loads at once, the others wait', () => {
    const app = readFileSync('src/App.tsx', 'utf8');
    expect(app).toMatch(/poster=\{heroStill\} first/);
    expect(app.match(/poster=\{\w+\} first/g)).toHaveLength(1);
  });
});
