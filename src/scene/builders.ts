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
