import * as T from 'three';

/**
 * Pure geometry for the Timeline clock head (no DOM): domed crystal, tapered
 * hands, and gear wheels whose teeth really mesh. Its case is in timeline.glb.
 * All clock parts face +Z (dial normal).
 */

/**
 * Domed glass crystal over the dial: spherical cap of `rim` radius rising
 * `sag` above `baseZ`.
 */
export function crystalDome(rim: number, sag: number, baseZ: number, segments = 64) {
  const R = (rim * rim + sag * sag) / (2 * sag);
  const theta = Math.asin(rim / R);
  const g = new T.SphereGeometry(R, segments, 6, 0, Math.PI * 2, 0, theta);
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

const PRESSURE = (20 * Math.PI) / 180;
const involute = (a: number) => Math.tan(a) - a;

/** Tip radius of a gearWheel cut with this module, so wheels that share it mesh. */
export const outerRadius = (teeth: number, module: number) => module * (teeth / 2 + 1);

/**
 * Angle of a driven wheel whose teeth fall into the gaps of its driver.
 * Tooth 0 of both points along +X at angle 0; `toward` is the direction from
 * the driver's axle to the driven axle. The ratio follows from the tooth counts.
 */
export function meshAngle(driver: number, driverTeeth: number, teeth: number, toward: number) {
  return toward + Math.PI + Math.PI / teeth - ((driver - toward) * driverTeeth) / teeth;
}

/**
 * Involute gear wheel with a hub bore and crossed-out spokes, like a real
 * clock train wheel. `radius` is the tip radius; tooth 0 points along +X.
 */
export function gearWheel(teeth: number, radius: number, depth: number, spokes = 5) {
  const m = radius / (teeth / 2 + 1);
  const pitch = (m * teeth) / 2;
  const root = pitch - 1.25 * m;
  const base = pitch * Math.cos(PRESSURE);
  // Half the tooth's width as an angle, at distance r; a little backlash at the pitch line.
  const half = (r: number) =>
    (Math.PI / 2 / teeth) * 0.96 + involute(PRESSURE) - involute(Math.acos(Math.min(1, base / r)));
  const flank = [Math.max(base, root), radius];
  const s = new T.Shape();
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const pts: [number, number][] = [
      [root, -half(flank[0]) * 1.1],
      ...flank.map((r): [number, number] => [r, -half(r)]),
      ...[...flank].reverse().map((r): [number, number] => [r, half(r)]),
      [root, half(flank[0]) * 1.1],
    ];
    pts.forEach(([r, t], k) => {
      const [x, y] = [Math.cos(a + t) * r, Math.sin(a + t) * r];
      if (i === 0 && k === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    });
  }
  s.closePath();
  const bore = new T.Path();
  bore.absarc(0, 0, radius * 0.09, 0, Math.PI * 2, true);
  s.holes.push(bore);
  const [inner, outer, arm] = [root * 0.34, root * 0.8, root * 0.055];
  for (let h = 0; h < spokes; h++) {
    const [from, to] = [(h / spokes) * Math.PI * 2, ((h + 1) / spokes) * Math.PI * 2];
    const window = new T.Path();
    window.absarc(0, 0, outer, from + arm / outer, to - arm / outer, false);
    window.absarc(0, 0, inner, to - arm / inner, from + arm / inner, true);
    window.closePath();
    s.holes.push(window);
  }
  const bevel = Math.min(0.012, depth * 0.15, m * 0.3);
  const g = new T.ExtrudeGeometry(s, {
    depth: depth - bevel * 2,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelThickness: bevel,
    curveSegments: 5,
  });
  g.translate(0, 0, bevel - depth / 2);
  g.computeVertexNormals();
  return g;
}
