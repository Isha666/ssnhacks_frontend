import * as T from 'three';
import { applyFinishes, makeGlow } from './finishes';
import { bindNodes, disposeTree } from './loadModel';

const CLAMPS = [0, 1, 2, 3] as const;
export const ROCKET_PARTS = [
  'vehicle',
  'engine',
  'throat',
  'trench_floor',
  'mast_left',
  'mast_right',
  'clamp_0',
  'clamp_1',
  'clamp_2',
  'clamp_3',
] as const;

export const ROCKET_LIMITS = { mast: 0.5, clamp: 0.85, gimbal: 0.12 } as const;

/**
 * The launch vehicle and its pad. They are separate objects, so one can fly
 * while the other stays. `centre`: how far above the nozzle the vehicle turns.
 */
export function createRocket(model: T.Object3D, centre = 1.6) {
  const n = bindNodes(model, ROCKET_PARTS);
  const seams = makeGlow('#cbb8ff', 0.9);
  const heat = makeGlow('#2a1d4d');
  applyFinishes(model, { glow: seams, heat });

  const pad = new T.Group();
  const vehicle = new T.Group();
  vehicle.add(n.vehicle);
  n.vehicle.position.set(0, -centre, 0);
  pad.add(model);

  const cold = new T.Color('#2a1d4d');
  const hot = new T.Color('#fff4ff');
  const axis = new T.Vector3();
  return {
    pad,
    vehicle,
    /** Hold-down clamps and service masts: 0 gripping, 1 swung clear. */
    setRelease(progress: number) {
      const p = T.MathUtils.clamp(progress, 0, 1);
      n.mast_left.rotation.z = p * ROCKET_LIMITS.mast;
      n.mast_right.rotation.z = -p * ROCKET_LIMITS.mast;
      for (const i of CLAMPS) {
        const clamp = n[`clamp_${i}`];
        // Each swings straight out from the middle of the pad.
        const out = Math.atan2(clamp.position.z, clamp.position.x);
        axis.set(Math.sin(out), 0, -Math.cos(out));
        clamp.quaternion.setFromAxisAngle(axis, p * ROCKET_LIMITS.clamp);
      }
    },
    /** Swivel the main engine, in radians, within its gimbal range. */
    setGimbal(x: number, z: number) {
      const l = ROCKET_LIMITS.gimbal;
      n.engine.rotation.set(T.MathUtils.clamp(x, -l, l), 0, T.MathUtils.clamp(z, -l, l));
    },
    /** Glow of the engine throat and flame trench: 0 cold, 1 full. */
    setHeat(level: number) {
      heat.color.copy(cold).lerp(hot, T.MathUtils.clamp(level, 0, 1));
    },
    /** Colour of the light strips, portholes and badge. */
    setColor(color: T.ColorRepresentation) {
      seams.color.set(color);
    },
    dispose() {
      disposeTree(vehicle);
      disposeTree(pad);
    },
  };
}
export type Rocket = ReturnType<typeof createRocket>;
