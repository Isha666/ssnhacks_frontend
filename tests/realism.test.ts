import { describe, expect, it } from 'vitest';
import * as T from 'three';
import {
  applyRealism,
  buildStudioScene,
  classifyMaterial,
  sceneLightColors,
} from '../src/scene/realism';
import { roundedDisc } from '../src/scene/builders';

const meshWith = (m: T.Material) => new T.Mesh(new T.BoxGeometry(), m);

describe('material realism pass', () => {
  it('metal gets surface detail and real reflection strength', () => {
    const m = new T.MeshStandardMaterial({ metalness: 0.9, roughness: 0.02 });
    applyRealism(meshWith(m));
    expect(m.roughnessMap).toBeTruthy();
    expect(m.bumpMap).toBeTruthy();
    expect(m.envMapIntensity).toBeGreaterThanOrEqual(1);
    // Perfect-mirror metal looks CG; the pass enforces a micro-roughness floor.
    expect(m.roughness).toBeGreaterThanOrEqual(0.14);
  });

  it('glow parts are never relit', () => {
    const glow = new T.MeshBasicMaterial({ color: '#ff0', toneMapped: false });
    const unlitStd = new T.MeshStandardMaterial({ toneMapped: false });
    applyRealism(new T.Group().add(meshWith(glow), meshWith(unlitStd)));
    expect(classifyMaterial(glow)).toBe('emissive');
    expect(unlitStd.roughnessMap).toBeNull();
    expect(unlitStd.envMapIntensity).toBe(1);
  });

  it('glass gets a clear coat and stays smooth', () => {
    const g = new T.MeshPhysicalMaterial({ transmission: 1, roughness: 0.4 });
    applyRealism(meshWith(g));
    expect(g.clearcoat).toBe(1);
    expect(g.roughness).toBeLessThanOrEqual(0.12);
  });

  it('a hand tuned reflection strength above the floor is kept', () => {
    const m = new T.MeshPhysicalMaterial({ metalness: 1, envMapIntensity: 1.55 });
    applyRealism(meshWith(m));
    expect(m.envMapIntensity).toBe(1.55);
  });

  it('running the pass twice changes nothing the second time', () => {
    const m = new T.MeshStandardMaterial({ metalness: 0.9, roughness: 0.3 });
    const root = meshWith(m);
    expect(applyRealism(root)).toBe(1);
    const after = m.roughness;
    expect(applyRealism(root)).toBe(0);
    expect(m.roughness).toBe(after);
  });
});

describe('studio environment', () => {
  it('is mostly dark so metal keeps contrast (a bright room washed every prop to grey)', () => {
    const { studio, dispose } = buildStudioScene(new T.Color('#fff'), new T.Color('#0af'));
    const walls = studio.children[0] as T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>;
    const hsl = { h: 0, s: 0, l: 0 };
    expect(walls.material.color.getHSL(hsl).l).toBeLessThan(0.08);
    dispose();
  });

  it('takes its tint from the scene lights so each section keeps its palette', () => {
    const scene = new T.Scene();
    const key = new T.DirectionalLight('#ffe2a0', 2.2);
    const fill = new T.DirectionalLight('#e6b35b', 1.1);
    scene.add(key, fill, new T.PointLight('#ffffff', 0.5));
    const picked = sceneLightColors(scene);
    expect(picked.key.getHexString()).toBe(key.color.getHexString());
    expect(picked.fill.getHexString()).toBe(fill.color.getHexString());
  });
});

describe('roundedDisc', () => {
  it('matches the cylinder it replaces in size', () => {
    const g = roundedDisc(2, 2, 0.28, 48, 0.06);
    g.computeBoundingBox();
    const b = g.boundingBox!;
    expect(b.max.y - b.min.y).toBeCloseTo(0.28, 5);
    expect(b.max.x).toBeCloseTo(2, 2);
  });

  it('never lets the bevel exceed half the height', () => {
    const g = roundedDisc(1, 1, 0.1, 16, 5);
    g.computeBoundingBox();
    expect(g.boundingBox!.max.y - g.boundingBox!.min.y).toBeCloseTo(0.1, 5);
    expect(g.boundingBox!.max.x).toBeLessThanOrEqual(1 + 1e-6);
  });
});
