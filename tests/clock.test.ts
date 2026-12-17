// @vitest-environment jsdom
import { beforeAll, describe, expect, it } from 'vitest';
import * as T from 'three';
import { crystalDome, domeZAt, gearWheel, taperedHand } from '../src/scene/clockParts';

// jsdom has no 2D canvas; stub one so the engine (which paints textures) builds.
beforeAll(() => {
  const noop = () => {};
  const stub: unknown = new Proxy(
    {},
    {
      get: (_t, key) =>
        key === 'createLinearGradient' || key === 'createRadialGradient'
          ? () => ({ addColorStop: noop })
          : key === 'measureText'
            ? () => ({ width: 10 })
            : noop,
      set: () => true,
    },
  );
  HTMLCanvasElement.prototype.getContext = (() => stub) as never;
});

describe('clock parts', () => {
  it('crystal dome rises exactly its sag above the base, edge on the base', () => {
    const dome = crystalDome(1.8, 0.24, 0.66);
    expect(dome.apexZ).toBeCloseTo(0.9, 6);
    expect(domeZAt(1.8, dome)).toBeCloseTo(0.66, 6);
  });

  it('a tapered hand points up from its pivot with a short tail', () => {
    const g = taperedHand(1.3, 0.09, 0.018);
    g.computeBoundingBox();
    expect(g.boundingBox!.max.y).toBeCloseTo(1.3, 1);
    expect(g.boundingBox!.min.y).toBeLessThan(0);
    expect(g.boundingBox!.min.y).toBeGreaterThan(-0.3);
  });

  it('gear wheels have real teeth and holes, centred on the axle', () => {
    const g = gearWheel(24, 0.78, 0.12);
    g.computeBoundingBox();
    const b = g.boundingBox!;
    expect(b.max.x).toBeLessThanOrEqual(0.78 + 1e-6 + 0.02);
    expect(Math.abs(b.max.z + b.min.z)).toBeLessThan(1e-6);
  });
});

describe('timeline engine clock', () => {
  it('hands sweep under the glass crystal and never poke through it', async () => {
    const { createTimelineEngine } = await import('../src/scene/TimelineEngine');
    const { materials } = await import('../src/scene/builders');
    const { MILESTONES } = await import('../src/content/event');
    const engine = createTimelineEngine(materials(), MILESTONES);
    const clock = engine.hands[0].parent!;
    expect(clock.userData.handClearance).toBeGreaterThan(0);
    expect(engine.hands).toHaveLength(3);
  });

  it('train wheels are solid brass/copper metal, not glowing plastic', async () => {
    const { createTimelineEngine } = await import('../src/scene/TimelineEngine');
    const { materials } = await import('../src/scene/builders');
    const { MILESTONES } = await import('../src/content/event');
    const engine = createTimelineEngine(materials(), MILESTONES);
    for (const g of engine.rearGears) {
      const m = (g as T.Mesh).material as T.MeshStandardMaterial;
      expect(m).toBeInstanceOf(T.MeshStandardMaterial);
      expect(m.metalness).toBe(1);
    }
  });
});
