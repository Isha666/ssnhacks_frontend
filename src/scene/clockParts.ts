import * as T from 'three';

/**
 * Pure geometry for a realistic clock head (no DOM): turned case + bezel,
 * domed crystal, tapered hands and proper gear wheels.
 * All clock parts face +Z (dial normal).
 */

/** Lathe a (radius, z) profile around the Z axis so it faces +Z. */
export function turnedZ(profile: [number, number][], segments = 96) {
  const g = new T.LatheGeometry(
    profile.map(([r, z]) => new T.Vector2(r, z)),
    segments,
  );
  g.rotateX(Math.PI / 2);
  g.computeVertexNormals();
  return g;
}

/** Case with rounded back and a stepped, raised bezel around the dial. */
export function clockCase(dialZ: number) {
  return turnedZ([
    [0, -0.45], [1.88, -0.45], [1.98, -0.43], [2.05, -0.38], [2.08, -0.3],
    [2.08, 0.3], [2.06, 0.38], [2.01, 0.43],
    // bezel: rises, rounded crown, steps down to the dial
    [1.99, 0.5], [2.0, 0.58], [1.98, 0.66], [1.94, 0.71], [1.88, 0.73],
    [1.83, 0.72], [1.8, 0.68], [1.79, 0.63], [1.76, 0.6], [1.75, dialZ],
    [0, dialZ],
  ]);
}

/**
 * Domed glass crystal over the dial: spherical cap of `rim` radius rising
 * `sag` above `baseZ`.
 */
export function crystalDome(rim: number, sag: number, baseZ: number) {
  const R = (rim * rim + sag * sag) / (2 * sag);
  const theta = Math.asin(rim / R);
  const g = new T.SphereGeometry(R, 96, 10, 0, Math.PI * 2, 0, theta);
  g.rotateX(Math.PI / 2); // cap now points toward +Z
  g.translate(0, 0, baseZ + sag - R);
  return { geometry: g, apexZ: baseZ + sag, radius: R };
}

/** Height of the crystal's inner surface at distance r from the centre. */
export function domeZAt(r: number, dome: { apexZ: number; radius: number }) {
  return dome.apexZ - (dome.radius - Math.sqrt(dome.radius ** 2 - r * r));
}

/**
 * Tapered clock hand pointing +Y from the pivot, with a short tail and an
 * optional round counterweight (for the seconds hand).
 */
export function taperedHand(
  length: number,
  width: number,
  thickness: number,
  counterweight = 0,
) {
  const s = new T.Shape();
  const tail = length * 0.18;
  s.moveTo(-width * 0.35, -tail);
  s.lineTo(-width * 0.5, 0);
  s.lineTo(-width * 0.32, length * 0.82);
  s.lineTo(0, length);
  s.lineTo(width * 0.32, length * 0.82);
  s.lineTo(width * 0.5, 0);
  s.lineTo(width * 0.35, -tail);
  s.closePath();
  const parts: T.Shape[] = [s];
  if (counterweight > 0) {
    const cw = new T.Shape();
    cw.absarc(0, -tail - counterweight * 0.6, counterweight, 0, Math.PI * 2, false);
    parts.push(cw);
  }
  const bevel = Math.min(thickness * 0.3, width * 0.15);
  const g = new T.ExtrudeGeometry(parts, {
    depth: thickness,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 16,
  });
  g.computeVertexNormals();
  return g;
}

/**
 * Gear wheel with trapezoid teeth, a hub bore and round lightening holes,
 * like a real clock train wheel (not a sawtooth star).
 */
export function gearWheel(teeth: number, radius: number, depth: number, holes = 5) {
  const root = radius * 0.86;
  const s = new T.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const pts: [number, number][] = [
      [a, root],
      [a + step * 0.18, root],
      [a + step * 0.3, radius],
      [a + step * 0.62, radius],
      [a + step * 0.74, root],
    ];
    pts.forEach(([ang, r], k) => {
      const x = Math.cos(ang) * r;
      const y = Math.sin(ang) * r;
      if (i === 0 && k === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    });
  }
  s.closePath();
  const bore = new T.Path();
  bore.absarc(0, 0, radius * 0.12, 0, Math.PI * 2, true);
  s.holes.push(bore);
  for (let h = 0; h < holes; h++) {
    const a = (h / holes) * Math.PI * 2;
    const hole = new T.Path();
    hole.absarc(
      Math.cos(a) * root * 0.55,
      Math.sin(a) * root * 0.55,
      root * 0.2,
      0,
      Math.PI * 2,
      true,
    );
    s.holes.push(hole);
  }
  const g = new T.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: Math.min(0.02, depth * 0.15),
    bevelThickness: Math.min(0.02, depth * 0.15),
    curveSegments: 12,
  });
  g.translate(0, 0, -depth / 2);
  g.computeVertexNormals();
  return g;
}
