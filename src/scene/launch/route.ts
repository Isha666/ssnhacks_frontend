import { VEHICLE } from './vehicle';

/** Something the rocket prefers not to cover, in page pixels. */
export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
  /** A pinned stage: from this scroll position the box travels with the window, this far. */
  pin?: { from: number; travel: number };
}

export interface RouteLayout {
  viewWidth: number;
  viewHeight: number;
  nav: number;
  /** Size in flight, pixels per model unit. */
  unit: number;
  /** x of the light beam at a page height. The beam shimmers a little with time. */
  beamAt: (page: number, time?: number) => number;
  obstacles: readonly Box[];
  /** Scroll positions between which a route is wanted. */
  from: number;
  to: number;
}

export interface Spot {
  x: number;
  /** Window coordinate. */
  y: number;
  unit: number;
  /** Lean of the beam here, radians: 0 straight down the page, positive towards the right. */
  lean: number;
  /** Nothing to read or press lies under it. */
  clear: boolean;
}

const SIZES = [1, 0.8, 0.62];
/** Scroll distance between two planned places, and the furthest it drifts in the window meanwhile. */
const STEP = 32;
export const DRIFT = 8;

/** Half width and half height of the vehicle, nose up or down, with its short flame. */
export const extent = (unit: number, lean = 0) => {
  const [c, s] = [Math.abs(Math.cos(lean)), Math.abs(Math.sin(lean))];
  const [w, h] = [VEHICLE.halfWidth * unit, VEHICLE.halfHeight * unit];
  return { x: w * c + h * s, y: h * c + w * s };
};

/** Which way the beam runs at a page height. */
export function leanAt(beamAt: RouteLayout['beamAt'], page: number, time = 0) {
  return Math.atan2(beamAt(page + 12, time) - beamAt(page - 12, time), 24);
}

/** Where a box is in the window at a scroll position. */
export function boxAt(box: Box, scroll: number) {
  const slide = box.pin ? Math.max(0, Math.min(box.pin.travel, scroll - box.pin.from)) : 0;
  return { left: box.left, right: box.right, top: box.top + slide - scroll, bottom: box.bottom + slide - scroll };
}

export function touches(spot: { x: number; y: number; unit: number; lean?: number }, box: Box, scroll: number, margin = 0) {
  const e = extent(spot.unit, spot.lean);
  const b = boxAt(box, scroll);
  return (
    spot.x + e.x + margin > b.left &&
    spot.x - e.x - margin < b.right &&
    spot.y + e.y + margin > b.top &&
    spot.y - e.y - margin < b.bottom
  );
}

/**
 * Plans the whole trip in advance. The rocket rides the light beam: its x and its lean are
 * always the beam's. The plan only chooses how high in the window it rides and how big it
 * is, so that it covers as few words and controls as it can. It drifts at most a quarter as
 * fast as the page scrolls, so it always travels down the page when the visitor does.
 * Dynamic programming; every `yield` is a place to pause.
 */
export function* routePlan(l: RouteLayout): Generator<void, Route> {
  const half = extent(l.unit).y;
  const top = l.nav + half + 4;
  const rows = Math.max(1, Math.floor((l.viewHeight - half - 4 - top) / DRIFT) + 1);
  const count = rows * SIZES.length;
  const steps = Math.max(2, Math.ceil((l.to - l.from) / STEP) + 1);
  const gap = (l.to - l.from) / (steps - 1);
  const scrollAt = (i: number) => l.from + i * gap;
  const favourite = Math.max(0, Math.min(1, (l.viewHeight * 0.54 - top) / Math.max(1, (rows - 1) * DRIFT))) * (rows - 1);

  const back = new Int32Array(steps * count);
  let cost = new Float32Array(count);
  let next = new Float32Array(count);
  const price = (i: number, n: number, near: readonly Box[]) => {
    const row = n % rows;
    const size = Math.floor(n / rows);
    const s = scrollAt(i);
    const y = top + row * DRIFT;
    const spot = { x: l.beamAt(s + y), y, unit: l.unit * SIZES[size], lean: leanAt(l.beamAt, s + y) };
    let under = 0;
    for (const b of near) if (touches(spot, b, s, 6)) under++;
    return Math.min(under, 3) + (under ? 1 : 0) + (Math.abs(row - favourite) / rows) * 0.9 + size * 0.16;
  };
  for (let i = 0; i < steps; i++) {
    if (i) yield;
    const near = l.obstacles.filter((b) => {
      const at = boxAt(b, scrollAt(i));
      return at.bottom > 0 && at.top < l.viewHeight;
    });
    for (let n = 0; n < count; n++) {
      let from = n;
      if (i) {
        const row = n % rows;
        const size = Math.floor(n / rows);
        let best = cost[n];
        for (let k = Math.max(0, size - 1); k <= Math.min(SIZES.length - 1, size + 1); k++)
          for (let r = Math.max(0, row - 1); r <= Math.min(rows - 1, row + 1); r++) {
            const m = k * rows + r;
            const c = cost[m] + (r === row ? 0 : 0.12) + (k === size ? 0 : 0.35);
            if (c < best) [best, from] = [c, m];
          }
      }
      next[n] = (i ? cost[from] + (from % rows === n % rows ? 0 : 0.12) + (Math.floor(from / rows) === Math.floor(n / rows) ? 0 : 0.35) : 0) + price(i, n, near);
      back[i * count + n] = from;
    }
    [cost, next] = [next, cost];
  }

  // Walk back from the cheapest end.
  let ys = new Float64Array(steps);
  let us = new Float64Array(steps);
  let n = 0;
  for (let m = 1; m < count; m++) if (cost[m] < cost[n]) n = m;
  for (let i = steps - 1; i >= 0; i--) {
    ys[i] = top + (n % rows) * DRIFT;
    us[i] = l.unit * SIZES[Math.floor(n / rows)];
    n = back[i * count + n];
  }
  // Averaging neighbours never makes the steepest drift steeper, and x is taken from the beam afterwards.
  const even = (a: Float64Array) =>
    a.map((v, i) => (a[Math.max(0, i - 1)] + 2 * v + a[Math.min(steps - 1, i + 1)]) / 4);
  for (let pass = 0; pass < 24; pass++) [ys, us] = [even(ys), even(us)];

  const clear = new Uint8Array(steps);
  for (let i = 0; i < steps; i++) {
    if (i % 16 === 0) yield;
    const s = scrollAt(i);
    const spot = { x: l.beamAt(s + ys[i]), y: ys[i], unit: us[i], lean: leanAt(l.beamAt, s + ys[i]) };
    clear[i] = l.obstacles.some((b) => touches(spot, b, s)) ? 0 : 1;
  }

  return {
    at(scroll: number, time = 0): Spot {
      const t = Math.max(0, Math.min(steps - 1, (scroll - l.from) / gap));
      const i = Math.min(steps - 2, Math.floor(t));
      const mix = (a: Float64Array) => a[i] + (a[i + 1] - a[i]) * (t - i);
      const y = mix(ys);
      return {
        x: l.beamAt(scroll + y, time),
        y,
        unit: mix(us),
        lean: leanAt(l.beamAt, scroll + y, time),
        clear: clear[i] === 1 && clear[i + 1] === 1,
      };
    },
  };
}
export interface Route {
  at(scroll: number, time?: number): Spot;
}

/** Does all of it now. */
export function finish<T>(work: Generator<void, T>): T {
  for (;;) {
    const { done, value } = work.next();
    if (done) return value;
  }
}

/** Works on it for this many milliseconds. Gives the result once there is one. */
export function workFor<T>(work: Generator<void, T>, ms: number, clock = () => performance.now()): T | null {
  const start = clock();
  do {
    const { done, value } = work.next();
    if (done) return value;
  } while (clock() - start < ms);
  return null;
}
