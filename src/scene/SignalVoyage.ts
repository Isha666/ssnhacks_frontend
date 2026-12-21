import * as T from 'three';

const R = 2.7;
export function lemniscatePoint(a: number, target = new T.Vector3()) {
  const d = 1 + Math.sin(a) ** 2;
  return target.set((R * Math.cos(a)) / d, (R * Math.sin(a) * Math.cos(a)) / d + 1.35, 0.55 * Math.sin(a));
}

export const TUBE_RADIUS = 0.32;
/** Highest point of the right lobe: dy/da = 0 where sin²a = 1/3. */
export const CREST = Math.asin(Math.sqrt(1 / 3));
const JOIN = CREST + 0.34;
const END = Math.PI * 2.5; // one full figure eight, docking at the front crossing

class LoopArc extends T.Curve<T.Vector3> {
  constructor() { super(); }
  getPoint(t: number, target = new T.Vector3()) {
    return lemniscatePoint(JOIN + (END - JOIN) * t, target);
  }
}

export const MOUTH = lemniscatePoint(CREST).add(new T.Vector3(0, 0.68, 0));
const join = lemniscatePoint(JOIN);
const joinTangent = lemniscatePoint(JOIN + 0.001).sub(join).normalize();
export const intake = new T.CubicBezierCurve3(
  MOUTH,
  MOUTH.clone().add(new T.Vector3(0, -0.46, 0)),
  join.clone().addScaledVector(joinTangent, -0.42),
  join,
);
export const voyage = new T.CurvePath<T.Vector3>();
voyage.add(intake);
voyage.add(new LoopArc());
