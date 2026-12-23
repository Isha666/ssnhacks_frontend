/** Model facts, in model units (see rocket.sculta). */
export const VEHICLE = {
  nozzle: 0.34,
  /** From the nozzle to the point the vehicle turns about. */
  centre: 1.6,
  /** Half its width over the fins, and half its height with the short cruising flame. */
  halfWidth: 1.02,
  halfHeight: 2.3,
} as const;

/** How far the pads are tipped towards the viewer, so the decks show. */
export const TILT = 0.25;
/** A little yaw, so two fins and the side ports are always visible. */
export const BASE_ROLL = 0.32;
