/** Guards for the Hero chandelier: budget, controls, and the hand-over from the still image. */
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import * as T from 'three';
import { createHero, HERO_LIMITS, HERO_PARTS, heroPose } from '../src/scene/models/hero';
import { bindNodes, parseModel } from '../src/scene/models/loadModel';

const SRC = join(__dirname, '..', 'src');
const read = (f: string) => readFileSync(join(SRC, f), 'utf8');
const file = (f: string) => join(SRC, 'assets', 'models', f);
const load = (name: string) => {
  const b = readFileSync(file(`${name}.glb`));
  return parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
};
/** Everything that decides the picture: poses, visibility, colours, shader numbers. */
const picture = (root: T.Object3D) => {
  const out: unknown[] = [];
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if ((o as T.PointLight).isPointLight && !(o as T.PointLight).intensity) return; // unlit: its place shows nothing
    out.push(o.name, o.visible, o.matrixWorld.elements.map((v) => Math.round(v * 1e5)));
    if ((o as T.PointLight).isPointLight) out.push((o as T.PointLight).intensity);
    const m = (o as T.Mesh).material as (T.ShaderMaterial & { color?: T.Color }) | undefined;
    if (m?.color) out.push(m.color.getHex());
    if (m?.uniforms) for (const [k, u] of Object.entries(m.uniforms)) if (typeof u.value === 'number' && !/uAt|uWeaveY/.test(k)) out.push(k, u.value);
  });
  return JSON.stringify(out);
};

describe('hero chandelier', () => {
  let c: ReturnType<typeof createHero>;
  let n: Record<(typeof HERO_PARTS)[number], T.Object3D>;
  let still: string;
  beforeAll(async () => {
    const m = await load('hero');
    c = createHero(m);
    n = bindNodes(m, HERO_PARTS);
    still = picture(c.root);
  });

  it('its first live frame is the still: same pose, light and colours', () => {
    const pose = heroPose(0);
    c.setWeave(pose.weave);
    c.setCity(pose.city);
    c.setPulse(pose.pulse);
    c.setYaw(0);
    expect(picture(c.root)).toBe(still);
  });

  it('is whole before and after the trail of light, and woven in between', () => {
    const weave = (n.still_thread as T.Mesh<T.BufferGeometry, T.ShaderMaterial>).material.uniforms;
    c.setWeave(0.5);
    expect(weave.uWeave.value).toBe(1);
    expect(c.root.getObjectByName('light_trail')!.visible).toBe(true);
    c.setWeave(1);
    expect(weave.uWeave.value).toBe(0);
    expect(c.root.getObjectByName('light_trail')!.visible).toBe(false);
  });

  it('the city keeps turning one way, full turns, and nothing sways on its own', () => {
    let last = heroPose(0);
    for (let t = 0.1; t < 120; t += 0.1) {
      const now = heroPose(t);
      expect(now.city).toBeGreaterThan(last.city);
      expect(now.pulse).toBeGreaterThan(last.pulse);
      expect(now.weave).toBeGreaterThanOrEqual(last.weave);
      last = now;
    }
    expect(last.city).toBeGreaterThan(Math.PI * 2);
    expect(read('scene/HeroProp.tsx')).not.toMatch(/Math\.(sin|cos)/);
  });

  it('moves on the prop clock only, and fits every canvas', () => {
    const code = read('scene/HeroProp.tsx');
    expect(code).toContain('usePropFrame(');
    expect(code).toMatch(/<Fit width=/);
    expect(code).not.toMatch(/useFrame|clock\.|getElapsedTime|performance\.now/);
  });

  it('follows the pointer only as far as its hook allows', () => {
    c.setYaw(9);
    expect(c.root.rotation.y).toBe(HERO_LIMITS.yaw);
    c.setYaw(0);
  });

  it('stays lighter than the chandelier it replaced (36 draws), with no transmission or shadow pass', () => {
    let draws = 0;
    c.root.traverse((o) => {
      if (!(o as T.Mesh).isMesh && !(o as T.Points).isPoints) return;
      draws++;
      expect(((o as T.Mesh).material as T.MeshPhysicalMaterial).transmission ?? 0).toBe(0);
    });
    expect(draws).toBeLessThanOrEqual(14);
    expect(read('scene/HeroProp.tsx')).not.toContain('KeyLight');
    expect(statSync(file('hero.glb')).size).toBeLessThan(280 * 1024);
    expect(statSync(file('hero.webp')).size).toBeLessThan(60 * 1024);
  });

  it('the page itself loads first: the model waits for the load event', () => {
    expect(read('scene/HeroProp.tsx')).toMatch(/addEventListener\('load', fetchModel, \{ once: true \}\)/);
  });
});
