import { VEHICLE } from './vehicle';

/** Something the rocket may not rest on, in page pixels. */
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
  /** x of the light beam at a page height. */
  beamAt: (page: number) => number;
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
  /** Changes where the way is blocked: the rocket hops to the next clear spot. */
  leg: number;
}

/** Free space kept around the vehicle, flame included. */
export const MARGIN = 10;
const SIZES = [1, 0.76, 0.56, 0.4];
const STEP = 32;

/** Half width and half height of the vehicle at rest, nose up or down, with its short flame. */
export const extent = (unit: number) => ({ x: VEHICLE.halfWidth * unit, y: VEHICLE.halfHeight * unit });

/** Where a box is in the window at a scroll position. */
export function boxAt(box: Box, scroll: number) {
  const slide = box.pin ? Math.max(0, Math.min(box.pin.travel, scroll - box.pin.from)) : 0;
  return { left: box.left, right: box.right, top: box.top + slide - scroll, bottom: box.bottom + slide - scroll };
}

export function touches(spot: { x: number; y: number; unit: number }, box: Box, scroll: number, margin = 0) {
  const e = extent(spot.unit);
  const b = boxAt(box, scroll);
  return (
    spot.x + e.x + margin > b.left &&
    spot.x - e.x - margin < b.right &&
    spot.y + e.y + margin > b.top &&
    spot.y - e.y - margin < b.bottom
  );
}

/**
 * Plans the whole trip in advance: for every scroll position a spot in the window
 * that is clear of words, controls and props, near the beam, and as close as
 * possible to the previous one. Dynamic programming over a grid of places and sizes.
 * It is a lot of arithmetic, so it can be done a bit at a time: every `yield` is a place to pause.
 */
export function* routePlan(l: RouteLayout): Generator<void, Route> {
  const cell = Math.max(13, Math.min(48, l.viewWidth / 26));
  const big = extent(l.unit * SIZES[SIZES.length - 1]);
  const x0 = big.x + 4;
  const y0 = l.nav + big.y + 4;
  const cols = Math.max(2, Math.floor((l.viewWidth - 2 * x0) / cell) + 1);
  const rows = Math.max(2, Math.floor((l.viewHeight - big.y - 4 - y0) / cell) + 1);
  const layer = cols * rows;
  const count = layer * SIZES.length;
  const steps = Math.max(2, Math.ceil((l.to - l.from) / STEP) + 1);
  const scrollAt = (i: number) => l.from + (i * (l.to - l.from)) / (steps - 1);
  const X = (c: number) => x0 + c * cell;
  const Y = (r: number) => y0 + r * cell;

  const back = new Int32Array(steps * count);
  let cost = new Float32Array(count);
  let next = new Float32Array(count);
  const source = new Int32Array(count);
  const place = new Float32Array(count);
  const crowd = new Uint8Array(count);

  // What is in or just outside the window at each step. Asked thousands of times below.
  const reach = MARGIN + STEP / 2;
  const nearby = Array.from({ length: steps }, (_, i) =>
    l.obstacles.filter((b) => {
      const at = boxAt(b, scrollAt(i));
      return at.bottom > -reach && at.top < l.viewHeight + reach;
    }),
  );

  const price = (i: number) => {
    const s = scrollAt(i);
    crowd.fill(0);
    const near = nearby[i].filter((b) => {
      const at = boxAt(b, s);
      return at.bottom > 0 && at.top < l.viewHeight;
    });
    const beams = Array.from({ length: rows }, (_, r) => l.beamAt(s + Y(r)));
    SIZES.forEach((size, k) => {
      const e = extent(l.unit * size);
      // Between two steps the page slides by half a step at most.
      const [mx, my] = [e.x + MARGIN, e.y + MARGIN + STEP / 2];
      for (const box of near) {
        const b = boxAt(box, s);
        const c1 = Math.max(0, Math.ceil((b.left - mx - x0) / cell));
        const c2 = Math.min(cols - 1, Math.floor((b.right + mx - x0) / cell));
        const r1 = Math.max(0, Math.ceil((b.top - my - y0) / cell));
        const r2 = Math.min(rows - 1, Math.floor((b.bottom + my - y0) / cell));
        for (let r = r1; r <= r2; r++)
          for (let c = c1; c <= c2; c++) {
            const n = k * layer + r * cols + c;
            if (crowd[n] < 255) crowd[n]++;
          }
      }
      for (let r = 0; r < rows; r++) {
        const y = Y(r);
        const beam = beams[r];
        for (let c = 0; c < cols; c++) {
          const x = X(c);
          const n = k * layer + r * cols + c;
          const outside =
            x < e.x + 4 || x > l.viewWidth - e.x - 4 || y < l.nav + e.y + 4 || y > l.viewHeight - e.y - 4;
          place[n] =
            (Math.abs(x - beam) / l.viewWidth) * 5 +
            Math.abs(y / l.viewHeight - 0.56) * 1.6 +
            k * 0.55 +
            (outside ? 5000 : crowd[n] * 1000);
        }
      }
    });
  };

  price(0);
  cost.set(place);
  for (let i = 1; i < steps; i++) {
    yield;
    let best = 0;
    for (let n = 1; n < count; n++) if (cost[n] < cost[best]) best = n;
    for (let n = 0; n < count; n++) source[n] = n;
    next.set(cost);
    const pull = (n: number, m: number, w: number) => {
      const v = next[m] + w;
      if (v < next[n]) {
        next[n] = v;
        source[n] = source[m];
      }
    };
    const MOVE = 0.16;
    for (let k = 0, n = 0; k < SIZES.length; k++)
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++, n++) {
          if (c) pull(n, n - 1, MOVE);
          if (r) pull(n, n - cols, MOVE);
          if (k) pull(n, n - layer, 0.3);
        }
    for (let k = SIZES.length - 1, n = count - 1; k >= 0; k--)
      for (let r = rows - 1; r >= 0; r--)
        for (let c = cols - 1; c >= 0; c--, n--) {
          if (c < cols - 1) pull(n, n + 1, MOVE);
          if (r < rows - 1) pull(n, n + cols, MOVE);
          if (k < SIZES.length - 1) pull(n, n + layer, 0.3);
        }
    price(i);
    const hop = cost[best] + 3.2;
    for (let n = 0; n < count; n++) {
      if (hop < next[n]) {
        next[n] = hop;
        source[n] = best;
      }
      next[n] += place[n];
    }
    back.set(source, i * count);
    [cost, next] = [next, cost];
  }

  // Walk back from the cheapest end.
  const xs = new Float64Array(steps);
  const ys = new Float64Array(steps);
  const us = new Float64Array(steps);
  const legs = new Int32Array(steps);
  let n = 0;
  for (let m = 1; m < count; m++) if (cost[m] < cost[n]) n = m;
  for (let i = steps - 1; i >= 0; i--) {
    xs[i] = X((n % layer) % cols);
    ys[i] = Y(Math.floor((n % layer) / cols));
    us[i] = l.unit * SIZES[Math.floor(n / layer)];
    if (i) n = back[i * count + n];
  }
  for (let i = 1; i < steps; i++) {
    const far = Math.max(Math.abs(xs[i] - xs[i - 1]), Math.abs(ys[i] - ys[i - 1])) > cell * 1.5;
    legs[i] = legs[i - 1] + (far ? 1 : 0);
  }

  // Iron out the grid inside each leg, as long as the spot stays clear.
  const clear = (i: number, spot: { x: number; y: number; unit: number }) => {
    const s = scrollAt(i);
    const e = extent(spot.unit);
    if (spot.x < e.x + 4 || spot.x > l.viewWidth - e.x - 4) return false;
    if (spot.y < l.nav + e.y + 4 || spot.y > l.viewHeight - e.y - 4) return false;
    return !nearby[i].some((b) => touches(spot, b, s, reach));
  };
  const same = (i: number, j: number) => j >= 0 && j < steps && legs[i] === legs[j];
  for (let pass = 0; pass < 40; pass++) {
    yield;
    for (const start of [pass % 2]) {
      for (let i = start; i < steps; i += 2) {
        if (!same(i, i - 1) || !same(i, i + 1)) continue;
        const spot = {
          x: (xs[i - 1] + 2 * xs[i] + xs[i + 1]) / 4,
          y: (ys[i - 1] + 2 * ys[i] + ys[i + 1]) / 4,
          unit: (us[i - 1] + 2 * us[i] + us[i + 1]) / 4,
        };
        if (!clear(i, spot)) continue;
        xs[i] = spot.x;
        ys[i] = spot.y;
        us[i] = spot.unit;
      }
    }
  }

  return {
    legs: legs[steps - 1] + 1,
    at(scroll: number): Spot {
      const t = Math.max(0, Math.min(steps - 1, ((scroll - l.from) / (l.to - l.from)) * (steps - 1)));
      const i = Math.min(steps - 2, Math.floor(t));
      const f = t - i;
      if (legs[i] !== legs[i + 1]) {
        const j = f < 0.5 ? i : i + 1;
        return { x: xs[j], y: ys[j], unit: us[j], leg: legs[j] };
      }
      const mix = (a: Float64Array) => a[i] + (a[i + 1] - a[i]) * f;
      return { x: mix(xs), y: mix(ys), unit: mix(us), leg: legs[i] };
    },
  };
}
export interface Route {
  legs: number;
  at(scroll: number): Spot;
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
