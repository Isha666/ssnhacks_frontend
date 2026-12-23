/** Guards for the Uplink machine: what each step shows, one-way turning, a still stand, and its budget. */
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import * as T from 'three';
import { bindNodes, parseModel } from '../src/scene/models/loadModel';
import { createUplink, UPLINK_PARTS, UPLINK_STEPS } from '../src/scene/models/uplink';

const SRC = join(__dirname, '..', 'src');
const read = (f: string) => readFileSync(join(SRC, f), 'utf8');
const file = (f: string) => join(SRC, 'assets', 'models', f);
const load = () => {
  const b = readFileSync(file('uplink.glb'));
  return parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
};

describe('uplink machine', () => {
  let c: ReturnType<typeof createUplink>;
  let n: Record<(typeof UPLINK_PARTS)[number], T.Object3D>;
  const run = (seconds: number, each?: () => void) => {
    for (let i = 0; i < seconds * 60; i++) {
      c.update(1 / 60);
      each?.();
    }
  };
  const lit = () => ((n.still_pilot as T.Mesh).material as T.ShaderMaterial).uniforms.uLit.value as number;
  /** Everything that decides the picture. */
  const picture = () => {
    const out: unknown[] = [];
    c.root.updateMatrixWorld(true);
    c.root.traverse((o) => {
      out.push(o.name, o.visible, ...o.matrixWorld.elements.map((v) => Math.round(v * 1e5)));
      if ((o as T.PointLight).isPointLight) out.push((o as T.PointLight).intensity);
      const m = (o as T.Mesh).material as (T.ShaderMaterial & { color?: T.Color }) | undefined;
      if (m?.color) out.push(m.color.getHex());
      if (m?.uniforms) for (const u of Object.values(m.uniforms)) if (typeof u.value === 'number') out.push(u.value);
    });
    return JSON.stringify(out);
  };
  beforeEach(async () => {
    const m = await load();
    c = createUplink(m);
    n = bindNodes(m, UPLINK_PARTS);
  });

  it('its first live frame is the still: same pose, light and colours', () => {
    const still = picture();
    c.setStep(0, true);
    c.update(0);
    expect(picture()).toBe(still);
  });

  it('each step raises the charge, floats the idea higher and lights one more lamp', () => {
    let [level, idea] = [0, 0];
    for (let step = 0; step < UPLINK_STEPS; step++) {
      c.setStep(step);
      run(6);
      expect(c.getLevel()).toBeCloseTo((step + 1) / UPLINK_STEPS, 2);
      expect(lit()).toBeCloseTo(step + 1, 2);
      expect(c.getLevel()).toBeGreaterThan(level);
      expect(n.core.position.y).toBeGreaterThan(idea);
      [level, idea] = [c.getLevel(), n.core.position.y];
    }
    c.setStep(9, true);
    expect(c.getLevel()).toBe(1);
  });

  it('the idea stays between the liquid and the top flange', () => {
    c.root.updateMatrixWorld(true);
    c.setStep(3, true);
    run(12, () => {
      c.root.updateMatrixWorld(true);
      const idea = new T.Box3().setFromObject(n.core);
      expect(idea.max.y).toBeLessThan(3.5);
      expect(idea.max.y).toBeGreaterThan(new T.Box3().setFromObject(n.liquid).max.y + 0.1);
    });
  });

  it('only the last step keeps the horn open', () => {
    const beam = c.root.getObjectByName('beam')!;
    c.setStep(2);
    run(8);
    expect(beam.visible).toBe(false);
    c.setStep(3);
    run(8);
    expect(beam.visible).toBe(true);
  });

  it('every ring keeps turning its own way, through full turns, whatever step is picked', () => {
    let last = c.getTurns();
    const way = [0, 0, 0];
    const start = [...last];
    let at = 0;
    for (const step of [1, 3, 0, 2, 1, 3, 0, 0]) {
      c.setStep(step);
      run(8, () => {
        const now = c.getTurns();
        now.forEach((v, i) => {
          const speed = v - last[i];
          expect(Math.abs(speed)).toBeGreaterThan(0);
          way[i] ||= Math.sign(speed);
          expect(Math.sign(speed), `ring ${i} at frame ${at}`).toBe(way[i]);
        });
        last = now;
        at++;
      });
    }
    last.forEach((v, i) => expect(Math.abs(v - start[i])).toBeGreaterThan(Math.PI * 2));
  });

  it('a new step speeds the rings up for a moment, then they ease back', () => {
    const pace = () => {
      const a = c.getTurns()[0];
      c.update(1 / 60);
      return c.getTurns()[0] - a;
    };
    const rest = pace();
    c.pulse();
    const quick = pace();
    run(8);
    expect(quick).toBeGreaterThan(rest * 2);
    expect(pace()).toBeCloseTo(rest, 4);
  });

  it('the stand never sways: nothing outside the rings, the idea and the charge moves', () => {
    const fixed = c.root.getObjectByName('still_satin')!;
    c.root.updateMatrixWorld(true);
    const before = fixed.matrixWorld.toArray();
    c.setStep(3);
    run(5);
    c.root.updateMatrixWorld(true);
    expect(fixed.matrixWorld.toArray()).toEqual(before);
    expect(read('scene/UplinkProp.tsx')).not.toMatch(/Math\.(sin|cos)|rotation/);
  });

  it('the rings clear the chamber and each other', () => {
    const reach = (part: 'ring_a' | 'ring_b' | 'ring_c') => {
      let [min, max] = [Infinity, 0];
      const v = new T.Vector3();
      c.root.updateMatrixWorld(true);
      const centre = n[part].getWorldPosition(new T.Vector3());
      n[part].traverse((o) => {
        const p = (o as T.Mesh).geometry?.attributes.position;
        for (let i = 0; p && i < p.count; i++) {
          const r = v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).distanceTo(centre);
          [min, max] = [Math.min(min, r), Math.max(max, r)];
        }
      });
      return { min, max };
    };
    const [a, b, d] = [reach('ring_a'), reach('ring_b'), reach('ring_c')];
    expect(a.min).toBeGreaterThan(1.2); // the copper gasket is 1.03 wide, well above and below
    expect(a.max).toBeLessThan(b.min);
    expect(b.max).toBeLessThan(d.min);
  });

  it('stays lighter than the machine it replaced (37 draws) and draws its shadow only once', () => {
    let draws = 0;
    c.root.traverse((o) => {
      if (!(o as T.Mesh).isMesh) return;
      draws++;
      expect(((o as T.Mesh).material as T.MeshPhysicalMaterial).transmission ?? 0).toBe(0);
    });
    expect(draws).toBeLessThanOrEqual(19);
    const code = read('scene/UplinkProp.tsx');
    expect(code).toContain('<StillKeyLight');
    expect(code).toMatch(/<Fit width=/);
    expect(code).toContain('usePropFrame(');
    expect(code).not.toMatch(/useFrame|clock\.|getElapsedTime|performance\.now/);
    for (const part of ['ring_a', 'ring_b', 'ring_c', 'core', 'liquid'] as const)
      n[part].traverse((o) => expect(o.castShadow).toBe(false));
    expect(statSync(file('uplink.glb')).size).toBeLessThan(230 * 1024);
    expect(statSync(file('uplink.webp')).size).toBeLessThan(60 * 1024);
  });
});
