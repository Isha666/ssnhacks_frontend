/** Guards for the Timeline machine: true gearing, true time, one-way motion, and a first frame that equals the still. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import * as T from 'three';
import { MILESTONES } from '../src/content/event';
import { materials } from '../src/scene/builders';
import { meshAngle } from '../src/scene/clockParts';
import { bindNodes, parseModel } from '../src/scene/models/loadModel';
import {
  createTimelineEngine,
  drumAngle,
  indiaClockAngles,
  STILL_TIME,
  TIMELINE_GEARS,
  TIMELINE_PARTS,
  type TimelineEngine,
} from '../src/scene/TimelineEngine';

const SRC = join(__dirname, '..', 'src');
const TURN = Math.PI * 2;
const load = () => {
  const b = readFileSync(join(SRC, 'assets/models/timeline.glb'));
  return parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
};
const wrapped = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const pose = (root: T.Object3D) => {
  const out: number[] = [];
  root.updateMatrixWorld(true);
  root.traverse((o) => out.push(...o.matrixWorld.elements));
  return out;
};
/** 0 = a tooth points along `at`, 0.5 = a gap does. */
const toothAt = (angle: number, teeth: number, at: number) => {
  const f = ((at - angle) * teeth) / TURN;
  return f - Math.floor(f);
};

describe('timeline machine', () => {
  let c: TimelineEngine;
  let model: T.Object3D;
  let ms: number;
  const run = (seconds: number, each?: () => void) => {
    for (let i = 0; i < seconds * 60; i++) {
      ms += 1000 / 60;
      c.update(1 / 60, ms);
      each?.();
    }
  };
  beforeEach(async () => {
    model = await load();
    c = createTimelineEngine(materials(), MILESTONES, model);
    ms = Date.UTC(2026, 11, 23, 13, 45, 10);
  });

  it('the first live frame has the pose of the still image', () => {
    const first = pose(c.root);
    c.setMilestone(0, true);
    c.setTime(STILL_TIME, true);
    pose(c.root).forEach((v, i) => expect(v).toBeCloseTo(first[i], 6));
    // Taking up the real time and a later milestone does not move anything yet.
    c.setTime(ms);
    c.setMilestone(4);
    pose(c.root).forEach((v, i) => expect(v).toBeCloseTo(first[i], 6));
  });

  it('settles with the chosen milestone in the window on every drum', () => {
    c.setTime(ms);
    for (const stop of [2, 5, 0, 3]) {
      c.setMilestone(stop);
      run(4);
      for (const drum of c.rollers) {
        expect(wrapped(drum.rotation.x - drumAngle(stop, MILESTONES.length))).toBeCloseTo(0, 2);
      }
    }
  });

  it('the hands show the time in India at rest, whatever the milestone', () => {
    c.setTime(ms);
    for (const stop of [3, 1]) {
      c.setMilestone(stop);
      run(8);
      const t = indiaClockAngles(ms);
      [t.hour, t.minute, t.second].forEach((a, i) => expect(wrapped(-c.hands[i].rotation.z - a)).toBeCloseTo(0, 2));
    }
  });

  it('hands and gear train only ever run one way', () => {
    c.setTime(ms);
    const parts = [...c.hands, ...c.rearGears];
    const last = parts.map((p) => p.rotation.z);
    const way = [-1, -1, -1, 1, -1, 1];
    for (const stop of [0, 4, 1, 5, 0]) {
      c.setMilestone(stop);
      run(2.5, () =>
        parts.forEach((p, i) => {
          // The clock angle wraps every full turn, so compare the short way.
          expect(wrapped(p.rotation.z - last[i]) * way[i]).toBeGreaterThanOrEqual(-1e-9);
          last[i] = p.rotation.z;
        }),
      );
    }
  });

  it('teeth meet gaps, at the true ratio, on every pair of wheels', () => {
    const n = bindNodes(model, TIMELINE_PARTS);
    const { ring, pinion, pinionAt, train } = TIMELINE_GEARS;
    c.setTime(ms);
    c.setMilestone(3);
    run(0.35); // caught in motion
    for (const i of [0, 1, 2] as const) {
      const d = n[`pinion_${i}`].position.clone().sub(n[`drum_${i}`].position);
      expect(Math.hypot(d.y, d.z)).toBeCloseTo((0.042 * (ring + pinion)) / 2, 3);
      expect(wrapped(Math.atan2(d.z, d.y) - pinionAt)).toBeCloseTo(0, 3);
      const sum = toothAt(n[`drum_${i}`].rotation.x, ring, pinionAt) + toothAt(n[`pinion_${i}`].rotation.x, pinion, pinionAt + Math.PI);
      expect(sum % 1).toBeCloseTo(0.5, 5);
    }
    for (const [a, b] of [[0, 1], [1, 2]]) {
      const [p, q] = [c.rearGears[a], c.rearGears[b]];
      const d = q.position.clone().sub(p.position);
      expect(Math.hypot(d.x, d.y)).toBeCloseTo((train.module * (train.teeth[a] + train.teeth[b])) / 2, 6);
      const at = Math.atan2(d.y, d.x);
      expect((toothAt(p.rotation.z, train.teeth[a], at) + toothAt(q.rotation.z, train.teeth[b], at + Math.PI)) % 1).toBeCloseTo(0.5, 5);
    }
    expect((meshAngle(1, 40, 20, 0.3) - meshAngle(0, 40, 20, 0.3)) / 1).toBeCloseTo(-2, 9);
  });

  it('costs less than the machine it replaced (105 draws, 43k triangles)', () => {
    let [draws, triangles] = [0, 0];
    c.root.traverse((o) => {
      const m = o as T.Mesh;
      if (!m.isMesh) return;
      const count = (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3;
      draws++;
      triangles += count * ((m as T.InstancedMesh).isInstancedMesh ? (m as T.InstancedMesh).count : 1);
    });
    expect(draws).toBeLessThanOrEqual(38);
    expect(triangles).toBeLessThanOrEqual(43_000);
  });

  it('the stand never sways, and motion runs on the prop clock, which starts from rest', () => {
    const code = readFileSync(join(SRC, 'scene/TimelineProp.tsx'), 'utf8');
    expect(code).not.toMatch(/Math\.sin|rotation\.y\s*=/);
    expect(code).toContain('usePropFrame(');
    expect(code).not.toMatch(/useFrame|getElapsedTime|performance\.now/);
  });
});
