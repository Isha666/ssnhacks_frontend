import type { BeamRoute } from './beamPath';

/** Published by the backdrop that actually draws the beam, once per frame it draws. */
export type BeamFrame = {
  now: number;
  scrollY: number;
  /** Backdrop clock in seconds. */
  time: number;
  /** A new object whenever the page layout changed. */
  route: BeamRoute;
};
const listeners = new Set<(frame: BeamFrame) => void>();
export function subscribeBeam(listener: (frame: BeamFrame) => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
export function publishBeam(frame: BeamFrame) {
  for (const listener of listeners) listener(frame);
}
