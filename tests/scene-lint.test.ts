/**
 * Lints for the 3D realism decisions (Dec 2026). Each fails the build if a
 * later change quietly brings back the flat, CG look.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const SCENE = join(__dirname, '..', 'src', 'scene');
const read = (f: string) => readFileSync(join(SCENE, f), 'utf8');
const sceneFiles = readdirSync(SCENE).filter((f) => /\.tsx?$/.test(f));
// SectionProps.tsx is an unused legacy file, not rendered by App.
const propFiles = sceneFiles.filter((f) => /Prop\.tsx$/.test(f) && f !== 'ViewportProp.tsx');

describe('scene realism lints', () => {
  it('every canvas mounts the realism pass', () => {
    expect(read('CanvasHost.tsx')).toMatch(/<SceneRealism onShown=\{onShown\} \/>/);
  });

  it('no prop floods its scene with flat ambient light (max 0.4)', () => {
    expect(propFiles.length).toBeGreaterThanOrEqual(7);
    for (const f of propFiles) {
      for (const m of read(f).matchAll(/<ambientLight intensity=\{([\d.]+)\}/g)) {
        expect(Number(m[1]), `${f} ambientLight`).toBeLessThanOrEqual(0.4);
      }
    }
  });

  it('pedestal tiers use rounded discs, not sharp cylinders', () => {
    for (const f of sceneFiles) {
      expect(read(f), f).not.toMatch(/new T\.CylinderGeometry\(r, r \* 1\.03, h/);
    }
  });

  it('no scene loads textures or HDRIs over the network', () => {
    for (const f of sceneFiles) {
      // (SVG xmlns strings are fine; only real fetches are banned.)
      expect(read(f), f).not.toMatch(/RGBELoader|HDRLoader|EXRLoader|\.load\(\s*['"`]https?:|fetch\(/);
    }
  });
});
