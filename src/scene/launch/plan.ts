import type { createBeamRoute } from '../beamPath';
import { createFlight, type Pad } from './flight';
import type { Box } from './route';

/** Everything the flight needs to know about the page, measured in page pixels. */
export interface PageLayout {
  viewWidth: number;
  viewHeight: number;
  nav: number;
  aboutTop: number;
  end: number;
  pad: Pad;
  dock: Pad;
  obstacles: readonly Box[];
}

export function planFlight(page: PageLayout, route: ReturnType<typeof createBeamRoute>) {
  return createFlight({
    viewWidth: page.viewWidth,
    viewHeight: page.viewHeight,
    nav: page.nav,
    settled: page.aboutTop - page.nav,
    end: page.end,
    pad: page.pad,
    dock: page.dock,
    unit: Math.min(page.pad.unit * 0.66, page.viewWidth <= 680 ? 23 : 44),
    beamAt: route.xAt,
    obstacles: page.obstacles,
  });
}
