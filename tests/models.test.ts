/** Guards for the modelled props: files on disk, parts, limits, budgets, and use on the page. */
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import * as T from 'three';
import { bindNodes, parseModel } from '../src/scene/models/loadModel';
import { HERO_PARTS } from '../src/scene/models/hero';
import { createOracle, ORACLE_PARTS, RING_PUSH, RING_SPEED } from '../src/scene/models/oracle';
import { createPrinter, PRINTER_LIMITS, PRINTER_PARTS } from '../src/scene/models/printer';
import { createPrize, PRIZE_LIMITS, PRIZE_PARTS } from '../src/scene/models/prize';
import { createRocket, ROCKET_LIMITS, ROCKET_PARTS } from '../src/scene/models/rocket';
import { createSignal, SIGNAL_LIMITS, SIGNAL_PARTS } from '../src/scene/models/signal';
import { UPLINK_PARTS } from '../src/scene/models/uplink';
import { TIMELINE_PARTS } from '../src/scene/TimelineEngine';
import { TRACKS_PARTS } from '../src/scene/Tracks';

const SRC = join(__dirname, '..', 'src');
const MODELS = join(SRC, 'assets', 'models');
const files = readdirSync(MODELS).filter((f) => f.endsWith('.glb'));
const load = (name: string) => {
  const b = readFileSync(join(MODELS, `${name}.glb`));
  return parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
};
const triangles = (root: T.Object3D) => {
  let n = 0;
  root.traverse((o) => {
    const g = (o as T.Mesh).geometry;
    if ((o as T.Mesh).isMesh) n += (g.index ? g.index.count : g.attributes.position.count) / 3;
  });
  return n;
};
const settle = (c: { update(dt: number): void }, seconds = 6) => {
  for (let i = 0; i < seconds * 60; i++) c.update(1 / 60);
};

describe('model files', () => {
  const PARTS: Record<string, readonly string[]> = {
    'hero.glb': HERO_PARTS,
    'oracle.glb': ORACLE_PARTS,
    'signal.glb': SIGNAL_PARTS,
    'printer.glb': PRINTER_PARTS,
    'prize.glb': PRIZE_PARTS,
    'uplink.glb': UPLINK_PARTS,
    'rocket.glb': ROCKET_PARTS,
    'timeline.glb': TIMELINE_PARTS,
    'tracks.glb': TRACKS_PARTS,
  };

  it.each(files)('%s has every part its controller drives', async (f) => {
    expect(PARTS[f], `${f} has no controller`).toBeTruthy();
    const root = await load(f.replace('.glb', ''));
    expect(() => bindNodes(root, PARTS[f])).not.toThrow();
  });

  it.each(files)('%s stays under 1.5 MB and 80k triangles', async (f) => {
    expect(statSync(join(MODELS, f)).size).toBeLessThanOrEqual(1.5 * 1024 * 1024);
    expect(triangles(await load(f.replace('.glb', '')))).toBeLessThanOrEqual(80_000);
  });

  it('a missing part is reported by name', () => {
    expect(() => bindNodes(new T.Group(), ['lid'])).toThrow(/lid/);
  });
});

describe('every model is used by the page', () => {
  /** Files reachable from main.tsx through static or lazy imports. */
  const reachable = () => {
    const seen = new Set<string>();
    const visit = (file: string) => {
      if (seen.has(file)) return;
      seen.add(file);
      if (!/\.tsx?$/.test(file)) return;
      const code = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');
      for (const m of code.matchAll(/(?:from\s+|import\s*\(?\s*)['"](\.[^'"]+)['"]/g)) {
        const base = resolve(dirname(file), m[1].replace(/\?.*$/, ''));
        const hit = [base, `${base}.ts`, `${base}.tsx`].find((p) => existsSync(p) && statSync(p).isFile());
        if (hit) visit(hit);
      }
    };
    visit(join(SRC, 'main.tsx'));
    return seen;
  };

  it('no .glb or still image ships without being reachable from the page', () => {
    const used = reachable();
    const unused = readdirSync(MODELS).filter((f) => !used.has(join(MODELS, f)));
    expect(unused).toEqual([]);
  });

  /** The rocket is drawn by the page-wide launch canvas, not in a section's viewport. */
  const props = files.filter((f) => f !== 'rocket.glb');

  it.each(props)('%s is drawn by a component that App.tsx renders', (f) => {
    const app = readFileSync(join(SRC, 'App.tsx'), 'utf8');
    const owners = readdirSync(join(SRC, 'scene')).filter(
      (s) => /Prop\.tsx$/.test(s) && readFileSync(join(SRC, 'scene', s), 'utf8').includes(`assets/models/${f}?url`),
    );
    expect(owners).toHaveLength(1);
    expect(app).toMatch(new RegExp(`<${owners[0].replace('.tsx', '')}[\\s/>]`));
  });

  it('every modelled prop has a still image to show while loading or on failure', () => {
    const app = readFileSync(join(SRC, 'App.tsx'), 'utf8');
    for (const f of props) {
      const still = f.replace('.glb', '.webp');
      expect(readdirSync(MODELS)).toContain(still);
      expect(app).toContain(`assets/models/${still}?url`);
    }
  });
});

describe('rocket', () => {
  const src = (f: string) => readFileSync(join(SRC, f), 'utf8');

  it('the launch is on the page, with a still on the pad until it runs', () => {
    expect(src('App.tsx')).toMatch(/<BeamRocket[\s/>]/);
    expect(src('scene/launch/stage.ts')).toContain('assets/models/rocket.glb?url');
    expect(src('components/AboutSection.tsx')).toContain('assets/models/rocket.webp?url');
  });

  it('the launch scene and its model load after the first screen: on scroll, or once the page is idle on a computer', () => {
    const code = src('components/BeamRocket.tsx');
    expect(code).toMatch(/import type \{ LaunchStage \}/);
    expect(code).toContain("await import('../scene/launch/stage')");
    expect(code).toMatch(/addEventListener\('scroll', once/);
    for (const f of ['flight', 'route', 'pilot', 'vehicle', 'measure', 'plan']) expect(src(`scene/launch/${f}.ts`)).not.toMatch(/from 'three'/);
  });

  it('clamps swing outward, the engine stays within its gimbal, and the pad never flies', async () => {
    const m = await load('rocket');
    const n = bindNodes(m, ROCKET_PARTS);
    const c = createRocket(m);
    const reach = (o: T.Object3D) => {
      c.pad.updateMatrixWorld(true);
      const b = new T.Box3().setFromObject(o).getCenter(new T.Vector3());
      return Math.hypot(b.x, b.z);
    };
    const before = reach(n.clamp_0);
    c.setRelease(3);
    expect(reach(n.clamp_0)).toBeGreaterThan(before);
    expect(n.mast_left.rotation.z).toBeCloseTo(ROCKET_LIMITS.mast, 5);
    c.setGimbal(2, -2);
    expect(n.engine.rotation.x).toBeCloseTo(ROCKET_LIMITS.gimbal, 5);
    expect(c.pad.getObjectByName('vehicle')).toBeUndefined();
    expect(c.vehicle.getObjectByName('vehicle')).toBe(n.vehicle);
  });
});

describe('oracle controller', () => {
  let c: ReturnType<typeof createOracle>;
  let n: Record<string, T.Object3D>;
  beforeAll(async () => {
    const m = await load('oracle');
    c = createOracle(m);
    n = bindNodes(m, ORACLE_PARTS);
  });

  it('each ring turns only on the axis its bearings allow', () => {
    c.setPose({ outer: 0.7, mid: -0.4, inner: 1.1 });
    expect(n.gimbal_outer.rotation.toArray().slice(0, 3)).toEqual([0.7, 0, 0]);
    expect(n.gimbal_mid.rotation.toArray().slice(0, 3)).toEqual([0, -0.4, 0]);
    expect(n.gimbal_inner.rotation.toArray().slice(0, 3)).toEqual([1.1, 0, 0]);
  });

  it('rings are nested and never touch at any angle', () => {
    const reach = (name: string) => {
      const p = n.gimbal_outer.getWorldPosition(new T.Vector3());
      const g = (n.gimbal_outer.getObjectByName(name) as T.Mesh);
      const v = new T.Vector3();
      let min = Infinity;
      let max = 0;
      const pos = g.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const r = v.fromBufferAttribute(pos, i).applyMatrix4(g.matrixWorld).distanceTo(p);
        min = Math.min(min, r);
        max = Math.max(max, r);
      }
      return { min, max };
    };
    c.root.updateWorldMatrix(true, true);
    expect(reach('crystal').max).toBeLessThan(reach('inner_ring').min);
    expect(reach('inner_ring').max).toBeLessThan(reach('mid_ring').min);
    expect(reach('mid_ring').max).toBeLessThan(reach('outer_ring').min);
  });

  it('no part of the stand is within reach of the turning rings', () => {
    c.root.updateWorldMatrix(true, true);
    const centre = n.gimbal_outer.getWorldPosition(new T.Vector3());
    const v = new T.Vector3();
    let ring = 0;
    let stand = Infinity;
    c.root.traverse((o) => {
      const g = (o as T.Mesh).geometry;
      if (!g) return;
      let moving = false;
      for (let p: T.Object3D | null = o; p; p = p.parent) moving ||= p === n.gimbal_outer;
      if (/pins|bearing/.test(o.name)) return; // the axles themselves
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).sub(centre);
        if (moving) ring = Math.max(ring, v.length());
        // Close to the axle the bosses hold it, as they should.
        else if (Math.hypot(v.y, v.z) > 0.12) stand = Math.min(stand, v.length());
      }
    });
    expect(ring).toBeGreaterThan(0.5);
    expect(stand).toBeGreaterThan(ring);
  });

  it('rings never stop or turn back, whatever questions are opened', async () => {
    const o = createOracle(await load('oracle'));
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let last = o.getPose();
    for (let i = 0; i < 60 * 60; i++) {
      if (random() < 0.02) o.pulse(1);
      o.update(1 / 60);
      const now = o.getPose();
      for (const ring of ['outer', 'mid', 'inner'] as const) {
        const turn = Math.PI * 2;
        const step = ((((now[ring] - last[ring] + Math.PI) % turn) + turn) % turn) - Math.PI;
        const calm = RING_SPEED[ring] / 60;
        expect(step / calm).toBeGreaterThan(0.999);
        expect(step / calm).toBeLessThan(1 + RING_PUSH);
        expect(Math.abs(now[ring])).toBeLessThan(turn);
      }
      last = now;
    }
  });

  it('a push eases back to the calm speed', async () => {
    const o = createOracle(await load('oracle'));
    o.pulse(1);
    settle(o, 8);
    const a = o.getPose().outer;
    o.update(1 / 60);
    expect((o.getPose().outer - a) * 60).toBeCloseTo(RING_SPEED.outer, 2);
  });
});

describe('bases stand still', () => {
  it.each(['Oracle', 'Signal', 'Registration', 'Prize'])('%s does not sway its stand', (name) => {
    const code = readFileSync(join(SRC, 'scene', `${name}Prop.tsx`), 'utf8');
    expect(code).not.toMatch(/hostRef\.current\.rotation|Math\.sin/);
  });
});

describe('signal controller', () => {
  it('turns only the turntable, and stops at its limit', async () => {
    const m = await load('signal');
    const c = createSignal(m);
    const n = bindNodes(m, SIGNAL_PARTS);
    c.setPose({ yaw: 9 }, true);
    expect(n.turntable.rotation.y).toBeCloseTo(SIGNAL_LIMITS.yaw, 5);
    expect(m.getObjectByName('mast')!.parent).not.toBe(n.turntable);
    const before = n.lamp_rotor.rotation.y;
    c.setSpin(0.3, 2);
    c.update(0.1);
    expect(n.lamp_rotor.rotation.y - before).toBeCloseTo(0.2, 5);
  });

  it('the light pipe carries lap positions from 0 to 1', async () => {
    const pipe = (await load('signal')).getObjectByName('signal_front') as T.Mesh;
    const uv = pipe.geometry.attributes.uv;
    let min = 1;
    let max = 0;
    for (let i = 0; i < uv.count; i++) {
      min = Math.min(min, uv.getX(i));
      max = Math.max(max, uv.getX(i));
    }
    expect(min).toBeLessThan(0.02);
    expect(max).toBeGreaterThan(0.98);
  });
});

describe('printer controller', () => {
  let c: ReturnType<typeof createPrinter>;
  let n: Record<(typeof PRINTER_PARTS)[number], T.Object3D>;
  const slipHeight = () => {
    const g = (c.root.getObjectByName('receipt') as T.Mesh).geometry;
    g.computeBoundingBox();
    return g.boundingBox!.max.y;
  };
  beforeAll(async () => {
    const m = await load('printer');
    c = createPrinter(m);
    n = bindNodes(m, PRINTER_PARTS);
  });

  it('feeds the slip out and turns the rollers with it', () => {
    c.setProgress(0);
    const [low, roller] = [slipHeight(), n.platen.rotation.x];
    c.setProgress(1);
    expect(slipHeight()).toBeGreaterThan(low + 1.2);
    expect(slipHeight()).toBeLessThanOrEqual(PRINTER_LIMITS.paperOut[1]);
    expect(n.platen.rotation.x).toBeLessThan(roller);
    c.setProgress(5);
    expect(slipHeight()).toBeLessThanOrEqual(PRINTER_LIMITS.paperOut[1]);
  });

  it('neighbouring gears turn opposite ways at their tooth ratio', () => {
    c.setProgress(0);
    const [a, b] = [n.gear_a.rotation.z, n.gear_b.rotation.z];
    c.setProgress(0.5);
    const turn = (n.gear_b.rotation.z - b) / (n.gear_a.rotation.z - a);
    expect(turn).toBeCloseTo(-20 / 14, 4);
  });

  it('ink level scales the ink from its base and floats the gauge, within the jar', () => {
    c.setInk(0.2);
    const low = n.float.position.y;
    c.setInk(7);
    expect(n.ink.scale.y).toBe(1);
    expect(n.float.position.y).toBeGreaterThan(low);
  });

  it('the lid opens to its stop and the button springs back', () => {
    c.open(1, true);
    expect(n.lid.rotation.x).toBeCloseTo(-PRINTER_LIMITS.lid, 5);
    c.open(0, true);
    expect(n.lid.rotation.x).toBeCloseTo(0, 5);
    const rest = n.button.position.clone();
    c.press();
    expect(n.button.position.distanceTo(rest)).toBeCloseTo(PRINTER_LIMITS.buttonTravel, 4);
    settle(c, 3);
    expect(n.button.position.distanceTo(rest)).toBeLessThan(1e-3);
  });
});

describe('prize controller', () => {
  let c: ReturnType<typeof createPrize>;
  let n: Record<(typeof PRIZE_PARTS)[number], T.Object3D>;
  const centre = (o: T.Object3D) => {
    c.root.updateMatrixWorld(true);
    return new T.Box3().setFromObject(o).getCenter(new T.Vector3());
  };
  beforeAll(async () => {
    const m = await load('prize');
    c = createPrize(m, 6);
    n = bindNodes(m, PRIZE_PARTS);
  });

  it('starts shut and opens both lids outward to their stops', () => {
    expect(n.laurel.visible).toBe(false);
    c.open(4, true);
    expect(n.lid_right.rotation.z).toBeCloseTo(-PRIZE_LIMITS.lid, 5);
    expect(n.lid_left.rotation.z).toBeCloseTo(PRIZE_LIMITS.lid, 5);
    expect(n.laurel.scale.x).toBeCloseTo(1, 5);
    c.root.updateMatrixWorld(true);
    const lid = new T.Box3().setFromObject(n.lid_right);
    expect(lid.max.y - lid.min.y).toBeGreaterThan(1); // stands up, not down through the base
    expect(lid.max.y).toBeGreaterThan(n.lid_right.getWorldPosition(new T.Vector3()).y + 1);
  });

  it('lowers one numeral and leaves its neighbours alone', () => {
    for (let i = 0; i < 7; i++) c.setDrop(i, 1);
    const [a, b] = [centre(n.numeral_1_body), centre(n.numeral_2_body)];
    c.setDrop(1, 0);
    expect(centre(n.numeral_1_body).y).toBeGreaterThan(a.y + 0.3);
    expect(centre(n.numeral_2_body).y).toBeCloseTo(b.y, 5);
    c.setDrop(1, 1);
    expect(centre(n.numeral_1_body).y).toBeCloseTo(a.y, 5);
  });

  it('a numeral swings from its trolley and stops at the limit', () => {
    c.setSwing(2, 3);
    expect(n.numeral_2.rotation.z).toBeCloseTo(PRIZE_LIMITS.swing, 5);
    c.setSwing(2, 0);
    expect(n.numeral_1.rotation.z).toBe(0);
  });

  it('collision shapes come from the drawn numerals and hang apart at rest', () => {
    expect(c.colliders).toHaveLength(7);
    for (let i = 1; i < 7; i++) {
      const [a, b] = [c.colliders[i - 1], c.colliders[i]];
      expect(b.anchor - a.anchor).toBeGreaterThan((a.width + b.width) / 2 - 0.12);
      expect(b.length).toBeGreaterThan(0.5);
    }
  });

  it('numerals and coins are real gold, and the laurel stays satin', () => {
    const mat = (o: T.Object3D | undefined) => (o as T.Mesh).material as T.MeshPhysicalMaterial;
    const coin = mat(c.root.getObjectByName('coins_coin_disc'));
    expect(mat(n.numeral_0_body)).toBe(coin);
    expect(coin.metalness).toBe(1);
    expect(coin.emissive.getHex() * coin.emissiveIntensity).toBe(0);
    // Fully metallic leaves mirror the dark studio and turn black.
    expect(mat(c.root.getObjectByName('laurel_leaves')).metalness).toBeLessThan(1);
  });
});

describe('model downloads', () => {
  it('each model is fetched with its own section module, never by the page itself', () => {
    for (const s of readdirSync(join(SRC, 'scene')).filter((f) => /Prop\.tsx$/.test(f))) {
      const code = readFileSync(join(SRC, 'scene', s), 'utf8');
      if (code.includes('.glb?url')) expect(code, s).toContain('void preloadModel(modelUrl)');
    }
    for (const f of ['App.tsx', 'Root.tsx', 'main.tsx']) {
      const code = readFileSync(join(SRC, f), 'utf8');
      expect(code).not.toMatch(/\.glb|preloadModel/);
      expect(code).not.toMatch(/^import .*scene\/(?!Viewport)\w+Prop'/m);
    }
  });
});
