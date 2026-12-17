// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { materials } from '../src/scene/builders';
import { createFloatingCoins, createPrizeMechanism } from '../src/scene/PrizeMechanism';

const litMaterials = (root: T.Object3D) => {
  const out: T.MeshStandardMaterial[] = [];
  root.traverse((o) => {
    const m = (o as T.Mesh).material;
    for (const x of Array.isArray(m) ? m : m ? [m] : []) {
      if (x instanceof T.MeshStandardMaterial && x.toneMapped !== false) out.push(x);
    }
  });
  return out;
};

describe('prize finishes', () => {
  it('the laurel stays satin so it does not turn black in the dark studio', () => {
    const prize = createPrizeMechanism(materials());
    // Leaves are the silver finish; the thin gold stem is meant to be mirror metal.
    const leaves = litMaterials(prize.laurel).filter(
      (m) => m.color.getHexString() === 'd8d2e2',
    );
    expect(leaves.length).toBeGreaterThan(0);
    for (const m of leaves) expect(m.metalness).toBeLessThan(1);
  });

  it('coins are real metal, not glowing orange plastic', () => {
    const coins = createFloatingCoins(4);
    const mats = litMaterials(coins.root);
    expect(mats.length).toBeGreaterThan(0);
    for (const m of mats) {
      expect(m.metalness).toBe(1);
      expect(m.emissiveIntensity).toBeLessThanOrEqual(0.1);
    }
  });
});
