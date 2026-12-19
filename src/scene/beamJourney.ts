/** Coordinates published by the backdrop that actually draws the beam. */
export type BeamFrame = { x: number; y: number; angle: number; scrollY: number; reducedMotion: boolean };
const listeners = new Set<(frame: BeamFrame) => void>();
export function subscribeBeam(listener: (frame: BeamFrame) => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
export function publishBeam(frame: BeamFrame) {
  for (const listener of listeners) listener(frame);
}
