import { useMemo } from 'react';
import { useFrame, type RootState } from '@react-three/fiber';

/** Seconds a prop takes to get up to speed once it is on screen. */
export const EASE_IN = 1.6;

/**
 * A prop's own clock. It stands at 0 until the prop has been drawn and shown, so
 * the first live frame is the pose of the still image, and then speeds up from rest.
 */
export function createPropClock() {
  let run = 0;
  let time = 0;
  return (frameDelta: number, shown: boolean) => {
    if (!shown) return { dt: 0, time };
    const delta = Math.min(frameDelta, 0.05);
    run += delta;
    const p = Math.min(1, run / EASE_IN);
    const dt = delta * p * p * (3 - 2 * p);
    time += dt;
    return { dt, time };
  };
}

/** Per-frame motion of a prop. Always use this, never useFrame with the scene clock. */
export function usePropFrame(move: (dt: number, time: number, state: RootState) => void) {
  const tick = useMemo(createPropClock, []);
  useFrame((state, delta) => {
    const { dt, time } = tick(delta, state.scene.userData.shown === true);
    move(dt, time, state);
  });
}
