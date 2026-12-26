import { routePlan, type Box, type Route } from './route';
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
  beamAt: (page: number, time?: number) => number;
  obstacles: readonly Box[];
}

/** Centre of the vehicle when it stands on a pad. */
export const standing = (pad: Pad) => pad.y - (VEHICLE.nozzle + VEHICLE.centre) * pad.unit * Math.cos(TILT);

/** The plan for a page: when to leave, when to land, and where to be in between. */
export function* flightPlan(l: FlightLayout): Generator<void, Flight> {
  const vh = l.viewHeight;
  // While About is being read the rocket stands quietly. It lights and leaves on the next bit of scroll.
  // Where the pad stands high in the window (phones), it goes while the pad is still near center screen.
  const inSight = l.pad.y - l.nav - Math.max(4.3 * l.pad.unit, 0.42 * vh);
  const release = Math.max(Math.min(l.settled - 0.04 * vh, inSight), l.pad.y - 0.78 * vh);
  const ignite = release - 0.14 * vh;
  // It comes down as soon as the dock is in the window with room above it for the landing.
  const land = Math.min(l.end - 4, l.dock.y + 0.6 * l.dock.unit - vh);
  const route = yield* routePlan({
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
    goal(scroll) {
      if (scroll < ignite) return 'ready';
      if (scroll < release) return 'ignition';
      return scroll < land ? 'cruise' : 'docked';
    },
  };
}
export interface Flight {
  layout: FlightLayout;
  ignite: number;
  release: number;
  land: number;
  route: Route;
  goal(scroll: number): 'ready' | 'ignition' | 'cruise' | 'docked';
}
