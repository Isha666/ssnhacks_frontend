import * as T from 'three';

export function random(seed = 147) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

export const mesh = (
  geometry: T.BufferGeometry,
  material: T.Material,
  parent: T.Object3D,
  x = 0,
  y = 0,
  z = 0,
) => {
  const object = new T.Mesh(geometry, material);
  object.position.set(x, y, z);
  parent.add(object);
  return object;
};

/**
 * A disc / short cylinder with rounded (filleted) edges, like a machined part.
 * Drop-in for `new T.CylinderGeometry(rTop, rBottom, height, segments)` where
 * a sharp CG edge looks fake. `bevel` is the fillet radius (clamped so it
 * never exceeds half the height or the radius).
 */
export function roundedDisc(
  rTop: number,
  rBottom: number,
  height: number,
  segments = 48,
  bevel = Math.min(height * 0.3, 0.06),
  arcSteps = 5,
) {
  const b = Math.max(0, Math.min(bevel, height / 2 - 1e-4, rTop, rBottom));
  const h = height / 2;
  const pts: T.Vector2[] = [new T.Vector2(0, -h)];
  const arc = (cx: number, cy: number, from: number, to: number) => {
    for (let i = 0; i <= arcSteps; i++) {
      const a = from + ((to - from) * i) / arcSteps;
      pts.push(new T.Vector2(cx + Math.cos(a) * b, cy + Math.sin(a) * b));
    }
  };
  // Bottom edge fillet, side wall, top edge fillet.
  arc(rBottom - b, -h + b, -Math.PI / 2, 0);
  arc(rTop - b, h - b, 0, Math.PI / 2);
  pts.push(new T.Vector2(0, h));
  const geometry = new T.LatheGeometry(pts, segments);
  geometry.computeVertexNormals();
  return geometry;
}

export function materials() {
  const chrome = new T.MeshPhysicalMaterial({
    color: '#ddd7ed',
    metalness: 0.8,
    roughness: 0.28,
    clearcoat: 0.55,
    envMapIntensity: 0.9,
  });
  const dark = new T.MeshStandardMaterial({
    color: '#2a233d',
    metalness: 0.85,
    roughness: 0.28,
  });
  const pearl = new T.MeshPhysicalMaterial({
    color: '#bcb0d8',
    metalness: 0.65,
    roughness: 0.22,
    clearcoat: 1,
  });
  const glow = (color: string, power = 1.5) =>
    new T.MeshBasicMaterial({
      color: new T.Color(color).multiplyScalar(Math.min(power, 1.15)),
      toneMapped: false,
    });
  return { chrome, dark, pearl, glow };
}

export type Finishes = ReturnType<typeof materials>;
