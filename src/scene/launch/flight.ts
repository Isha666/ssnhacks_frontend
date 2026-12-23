import { planRoute, type Box } from './route';
import { TILT, VEHICLE } from './vehicle';

/** One of the two pads: the launch pad in About, the dock on the moon. Page pixels. */
export interface Pad {
  x: number;
  /** Middle of the deck. */
  y: number;
  /** Pixels per model unit. */
  unit: number;
}

export interface FlightLayout {
  viewWidth: number;
  viewHeight: number;
  /** Height of the fixed navigation bar. */
  nav: number;
  /** Scroll position at which the About section is settled under the bar. */
  settled: number;
  /** Furthest the page scrolls. */
  end: number;
  pad: Pad;
  dock: Pad;
  /** Size while travelling, pixels per model unit. */
  unit: number;
  beamAt: (page: number) => number;
  obstacles: readonly Box[];
}

/** Centre of the vehicle when it stands on a pad. */
export const standing = (pad: Pad) => pad.y - (VEHICLE.nozzle + VEHICLE.centre) * pad.unit * Math.cos(TILT);

/** The plan for a page: when to leave, when to land, and where to be in between. */
export function createFlight(l: FlightLayout) {
  const vh = l.viewHeight;
  // Settled in the window, the engine has only just lit. It leaves on the next bit of scroll.
  const release = Math.max(l.settled + 0.07 * vh, l.pad.y - 0.86 * vh);
  const ignite = release - 0.09 * vh;
  // It comes down as soon as the dock is in the window with room above it for the landing.
  const land = Math.min(l.end - 4, l.dock.y + 0.6 * l.dock.unit - vh);
  const route = planRoute({
    viewWidth: l.viewWidth,
    viewHeight: vh,
    nav: l.nav,
    unit: l.unit,
    beamAt: l.beamAt,
    obstacles: l.obstacles,
    from: release,
    to: Math.max(release + 200, land),
  });
  return {
    layout: l,
    ignite,
    release,
    land,
    route,
    /** What the pilot should aim for at this scroll position. */
    goal(scroll: number): 'ready' | 'ignition' | 'cruise' | 'docked' {
      if (scroll < ignite) return 'ready';
      if (scroll < release) return 'ignition';
      return scroll < land ? 'cruise' : 'docked';
    },
  };
}
export type Flight = ReturnType<typeof createFlight>;
