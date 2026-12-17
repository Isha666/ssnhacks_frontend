import * as T from 'three';

/**
 * Real-looking lab hardware built in code: thick borosilicate glass and
 * turned (lathe-profiled) metal parts. Used by the Tracks capsules.
 */

/**
 * Glass that behaves like glass when alpha-blended: nearly clear when you
 * look straight through it, more reflective and opaque at grazing angles
 * (Fresnel). A flat low opacity everywhere is what made it look like film.
 * Avoids `transmission`, which would hide the glowing particles inside.
 */
export function fresnelGlass(tint: T.ColorRepresentation, faceOpacity = 0.08, edgeOpacity = 0.85) {
  const m = new T.MeshPhysicalMaterial({
    color: tint,
    metalness: 0,
    roughness: 0.04,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    ior: 1.5,
    specularIntensity: 1,
    envMapIntensity: 1.6,
    transparent: true,
    opacity: faceOpacity,
    depthWrite: false,
  });
  m.userData.fresnelGlass = { faceOpacity, edgeOpacity };
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uEdgeOpacity = { value: edgeOpacity };
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform float uEdgeOpacity;\nvoid main() {')
      .replace(
        '#include <opaque_fragment>',
        `float glassFacing = abs(dot(normalize(normal), normalize(vViewPosition)));
        float glassFresnel = pow(1.0 - glassFacing, 3.0);
        diffuseColor.a = mix(diffuseColor.a, uEdgeOpacity, glassFresnel);
        #include <opaque_fragment>`,
      );
  };
  m.customProgramCacheKey = () => 'fresnelGlass';
  return m;
}

/** Lathe a profile given as [radius, y] pairs, with smooth normals. */
export function turned(profile: [number, number][], segments = 64) {
  const g = new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    segments,
  );
  g.computeVertexNormals();
  return g;
}

/**
 * A thick glass tube with rounded lips: outer wall up, rounded top lip,
 * inner wall down, rounded bottom lip. The two walls give the double edge
 * line that reads as real thick glass.
 */
export function thickGlassTube(rOuter: number, wall: number, y0: number, y1: number, segments = 64) {
  const rIn = rOuter - wall;
  const mid = (rOuter + rIn) / 2;
  const lip = wall / 2;
  const pts: [number, number][] = [];
  const arc = (cy: number, from: number, to: number) => {
    for (let i = 0; i <= 6; i++) {
      const a = from + ((to - from) * i) / 6;
      pts.push([mid + Math.cos(a) * lip, cy + Math.sin(a) * lip]);
    }
  };
  arc(y0 + lip, Math.PI, Math.PI * 2); // bottom lip, inner -> outer
  arc(y1 - lip, 0, Math.PI); // top lip, outer -> inner
  pts.push(pts[0]);
  return turned(pts, segments);
}

/** Ring of hex bolt heads (one InstancedMesh). */
export function boltRing(
  material: T.Material,
  count: number,
  radius: number,
  y: number,
  size = 0.05,
  flip = false,
) {
  const geo = new T.CylinderGeometry(size, size, size * 0.8, 6);
  const crown = new T.CylinderGeometry(size * 0.7, size, size * 0.25, 6);
  crown.translate(0, size * 0.52, 0);
  const merged = new T.BufferGeometry();
  // Merge by hand to avoid an extra import: two index ranges in one buffer.
  const parts = [geo.toNonIndexed(), crown.toNonIndexed()];
  const pos = new Float32Array(parts.reduce((n, p) => n + p.attributes.position.array.length, 0));
  let o = 0;
  for (const p of parts) {
    pos.set(p.attributes.position.array as Float32Array, o);
    o += p.attributes.position.array.length;
  }
  merged.setAttribute('position', new T.BufferAttribute(pos, 3));
  merged.computeVertexNormals();
  if (flip) merged.rotateX(Math.PI);
  const bolts = new T.InstancedMesh(merged, material, count);
  const d = new T.Object3D();
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + Math.PI / count;
    d.position.set(Math.cos(a) * radius, y, Math.sin(a) * radius);
    d.rotation.set(0, -a, 0);
    d.updateMatrix();
    bolts.setMatrixAt(i, d.matrix);
  }
  bolts.instanceMatrix.needsUpdate = true;
  return bolts;
}
