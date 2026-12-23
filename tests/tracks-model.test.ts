/** Guards for the Tracks laboratory: the right bell at the front, one-way motion, and a first frame that equals the still. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import * as T from 'three';
import { TRACKS } from '../src/content/event';
import { bindNodes, parseModel } from '../src/scene/models/loadModel';
import { createTracks, ROTOR_AXIS, TRACKS_PARTS, type TracksLab } from '../src/scene/Tracks';

const SRC = join(__dirname, '..', 'src');
const load = () => {
  const b = readFileSync(join(SRC, 'assets/models/tracks.glb'));
  return parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
};
const pose = (root: T.Object3D) => {
  const out: number[] = [];
  root.updateMatrixWorld(true);
  root.traverse((o) => out.push(...o.matrixWorld.elements));
  return out;
};

describe('tracks laboratory', () => {
  let c: TracksLab;
  let n: Record<(typeof TRACKS_PARTS)[number], T.Object3D>;
  const run = (seconds: number, each?: () => void) => {
    for (let i = 0; i < seconds * 60; i++) {
      c.update(1 / 60);
      each?.();
    }
  };
  /** Each bay's own light sits in its instrument, so it says where that instrument stands. */
  const lamp = (i: number) => {
    c.root.updateMatrixWorld(true);
    return new T.Box3().setFromObject(c.root.getObjectByName(i === 2 ? 'chain_led_2' : `carousel_led_${i}`)!).getCenter(new T.Vector3());
  };
  const glow = (i: number) => {
    const m = c.root.getObjectByName(i === 2 ? 'chain_led_2' : `carousel_led_${i}`) as T.Mesh;
    return (m.material as T.MeshBasicMaterial).color.g;
  };
  beforeEach(async () => {
    const model = await load();
    c = createTracks(model);
    n = bindNodes(model, TRACKS_PARTS);
  });

  it('the first live frame has the pose of the still image, and a new choice starts from rest', () => {
    const first = pose(c.root);
    c.setTrack(0, true);
    pose(c.root).forEach((v, i) => expect(v).toBeCloseTo(first[i], 6));
    c.setTrack(3);
    pose(c.root).forEach((v, i) => expect(v).toBeCloseTo(first[i], 6));
    c.update(1 / 60);
    expect(Math.abs(n.carousel.rotation.y)).toBeLessThan(0.05);
  });

  it('every choice brings its own instrument to the front, and lights only that one', () => {
    for (const pick of [0, 3, 1, 4, 2]) {
      c.setTrack(pick);
      run(6);
      const depth = TRACKS.map((_, i) => lamp(i).z);
      expect(depth.indexOf(Math.max(...depth))).toBe(pick);
      expect(Math.abs(lamp(pick).x)).toBeLessThan(0.5);
      const light = TRACKS.map((_, i) => glow(i));
      expect(light.indexOf(Math.max(...light))).toBe(pick);
    }
  });

  it('snapping shows the same stop as travelling there', () => {
    c.setTrack(4);
    run(8);
    const there = lamp(4);
    c.setTrack(1, true);
    c.setTrack(4, true);
    expect(lamp(4).distanceTo(there)).toBeLessThan(0.01);
  });

  it('table, turbine and chain only ever turn one way, even when the choice changes on the move', () => {
    const parts = [
      { node: n.carousel, axis: new T.Vector3(0, 1, 0) },
      { node: n.chain, axis: new T.Vector3(0, 1, 0) },
      { node: n.rotor, axis: ROTOR_AXIS },
    ];
    const last = parts.map((p) => p.node.quaternion.clone());
    for (const pick of [4, 1, 0, 3, 3, 2]) {
      c.setTrack(pick);
      run(0.7, () =>
        parts.forEach(({ node, axis }, i) => {
          // Turn since the previous frame, measured about the part's own axis.
          const d = last[i].invert().multiply(node.quaternion);
          const turned = new T.Vector3(d.x, d.y, d.z).multiplyScalar(Math.sign(d.w) || 1);
          expect(turned.dot(axis)).toBeLessThanOrEqual(1e-9);
          expect(turned.clone().cross(axis).length()).toBeLessThan(1e-6);
          last[i].copy(node.quaternion);
        }),
      );
    }
    run(6);
    expect(c.turning()).toBe(false);
  });

  it('costs less than the gallery it replaced (154 draws, 89k triangles)', () => {
    let [draws, triangles] = [0, 0];
    c.root.traverse((o) => {
      const m = o as T.Mesh;
      if (!m.isMesh) return;
      draws++;
      triangles += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3;
    });
    expect(draws).toBeLessThanOrEqual(30);
    expect(triangles).toBeLessThanOrEqual(45_000);
  });

  it('the stand never sways, and motion runs on the prop clock, which starts from rest', () => {
    const code = readFileSync(join(SRC, 'scene/TracksProp.tsx'), 'utf8');
    expect(code).not.toMatch(/Math\.sin|rotation\.y\s*=/);
    expect(code).toContain('usePropFrame(');
    expect(code).not.toMatch(/useFrame|getElapsedTime|performance\.now/);
  });
});
