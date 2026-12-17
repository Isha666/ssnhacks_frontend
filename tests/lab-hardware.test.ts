import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { ShaderLib } from 'three';
import { boltRing, fresnelGlass, thickGlassTube } from '../src/scene/labHardware';

describe('lab hardware', () => {
  it('fresnel glass really hooks into the current three.js shader', () => {
    // If a three upgrade renames this chunk, the glass would silently go back
    // to flat film-like opacity. Fail loudly instead.
    expect(ShaderLib.physical.fragmentShader).toContain('#include <opaque_fragment>');
    const m = fresnelGlass('#fff', 0.07, 0.8);
    const shader = {
      uniforms: {} as Record<string, { value: unknown }>,
      vertexShader: ShaderLib.physical.vertexShader,
      fragmentShader: ShaderLib.physical.fragmentShader,
    };
    m.onBeforeCompile(shader as never, {} as never);
    expect(shader.fragmentShader).toContain('glassFresnel');
    expect(shader.uniforms.uEdgeOpacity.value).toBe(0.8);
  });

  it('glass is nearly clear face-on but solid at the edges', () => {
    const m = fresnelGlass('#fff', 0.07, 0.8);
    expect(m.opacity).toBeLessThan(0.15);
    expect(m.userData.fresnelGlass.edgeOpacity).toBeGreaterThan(0.6);
    // Must stay alpha-blended: transmission would hide the particles inside.
    expect(m.transmission).toBe(0);
    expect(m.transparent).toBe(true);
  });

  it('thick glass tube spans the requested size with a real wall', () => {
    const g = thickGlassTube(1.04, 0.06, -1.74, 1.68);
    g.computeBoundingBox();
    const b = g.boundingBox!;
    expect(b.max.x).toBeCloseTo(1.04, 2);
    expect(b.min.y).toBeCloseTo(-1.74, 2);
    expect(b.max.y).toBeCloseTo(1.68, 2);
    const pos = g.attributes.position;
    let minR = Infinity;
    for (let i = 0; i < pos.count; i++) minR = Math.min(minR, Math.hypot(pos.getX(i), pos.getZ(i)));
    expect(minR).toBeCloseTo(0.98, 2);
  });

  it('bolt ring places every bolt on the circle', () => {
    const ring = boltRing(new T.MeshStandardMaterial(), 10, 1.065, -1.745, 0.032);
    const m = new T.Matrix4();
    const p = new T.Vector3();
    for (let i = 0; i < 10; i++) {
      ring.getMatrixAt(i, m);
      p.setFromMatrixPosition(m);
      expect(Math.hypot(p.x, p.z)).toBeCloseTo(1.065, 4);
      expect(p.y).toBeCloseTo(-1.745, 4);
    }
  });
});
