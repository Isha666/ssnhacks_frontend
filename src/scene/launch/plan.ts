import { createBeamRoute } from '../beamPath';
import { createFlight, type Box } from './flight';

/** Everything the flight needs to know about the page, measured in page pixels. */
export interface PageLayout {
  viewWidth: number;
  viewHeight: number;
  nav: number;
  aboutTop: number;
  pad: { x: number; y: number; unit: number };
  /** The infinity sign's box. */
  sign: { left: number; top: number; width: number; height: number } | null;
  obstacles: readonly Box[];
}

export function planFlight(page: PageLayout, route: ReturnType<typeof createBeamRoute>) {
  const { pad, sign } = page;
  return createFlight({
    viewWidth: page.viewWidth,
    viewHeight: page.viewHeight,
    nav: page.nav,
    settled: page.aboutTop - page.nav,
    padX: pad.x,
    deckY: pad.y,
    unit: pad.unit,
    flightUnit: Math.min(pad.unit * 0.62, page.viewWidth <= 680 ? 21 : 44),
    route,
    // The lantern on top of the sign.
    goal: sign && { x: sign.left + sign.width / 2, y: sign.top + sign.height * 0.1 },
    obstacles: page.obstacles,
  });
}
