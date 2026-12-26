import type { Flight, Pad } from './flight';
import { standing } from './flight';
import { extent, leanAt } from './route';
import { BASE_ROLL } from './vehicle';

export interface Pose {
  /** Which pad it belongs to right now, or none in free flight. */
  at: 'pad' | 'dock' | 'air';
  /** Centre of the vehicle in the window. */
  x: number;
  y: number;
  /** Direction of the nose, radians clockwise from straight up. */
  heading: number;
  roll: number;
  /** Pixels per model unit. */
  unit: number;
  throttle: number;
  /** Height above the pad or dock, in that pad's units. */
  lift: number;
  /** Shaking against the clamps, 0..1. */
  shake: number;
  /** Clamps and masts of the pad and the dock: 0 gripping, 1 swung clear. */
  open: { pad: number; dock: number };
  /** Age of the smoke cloud: 0 none, 1 gone. */
  smoke: number;
  /** Words or controls lie under it here. */
  over: boolean;
}

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (v: number) => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Scroll the other way by this much before the rocket believes it. */
export const JITTER = 42;
/** Seconds from the clamps to free flight, and back. */
export const CLIMB = 1.7;
const IGNITION = 0.72;
/** How high above a pad it climbs before it turns, in pad units. */
const HEIGHT = 2.6;

/** Curve from a pad straight up and over into free flight. t: 0 on the pad, 1 flying. */
function arc(pad: { x: number; y: number; unit: number }, over: number, to: { x: number; y: number }, t: number) {
  const top = { x: pad.x, y: over };
  // First straight up, then a bend that leaves upwards and arrives at the travelling spot.
  const k = 0.52;
  if (t < k) return { x: pad.x, y: mix(pad.y, top.y, (t / k) ** 2) };
  const q = (t - k) / (1 - k);
  const s = 1 - q;
  // Leaves with the speed it had and stops gently.
  const speed = ((2 * (pad.y - top.y)) / k) * (1 - k);
  const c1 = { x: top.x, y: top.y - speed / 3 };
  return {
    x: s ** 3 * top.x + 3 * s * s * q * c1.x + (3 * s * q * q + q ** 3) * to.x,
    y: s ** 3 * top.y + 3 * s * s * q * c1.y + (3 * s * q * q + q ** 3) * to.y,
  };
}

/**
 * Flies the plan in real time. Where the rocket rests depends only on the scroll
 * position; how it gets there, and which way it points, depends on how it travelled.
 */
export function createPilot() {
  let flight: Flight | null = null;
  /** 0 on the pad .. 1 ignited .. 2 flying. The same for the dock, from the other side. */
  let launch = 0;
  let landing = 0;
  let travel: 1 | -1 = 1;
  let mark = NaN;
  let angle = 0;
  let turning = 0;
  /** Lean along the beam, added to the turn. */
  let lean = 0;
  const off = { x: 0, y: 0, vx: 0, vy: 0, unit: 0 };
  let last: { y: number; unit: number } | null = null;
  let smoke = 0;
  let source: 'pad' | 'dock' = 'pad';
  let pace = 0;
  let previous: { x: number; page: number } | null = null;
  let drawn: { x: number; y: number; unit: number } | null = null;
  let replanned = false;

  const step = (dt: number, scroll: number, time = 0): Pose | null => {
    if (!flight) return null;
    const l = flight.layout;
    const goal = flight.goal(scroll);

    // ---- which way is the visitor going? Small wobbles do not count. ----
    if (Number.isNaN(mark)) {
      mark = scroll;
      // Arriving mid-page starts flying/docked, but while the pad is still clearly in view let ignition run.
      const padOnScreen = l.pad.y - scroll > l.nav + 1.5 * l.pad.unit && l.pad.y - scroll < l.viewHeight + 3 * l.pad.unit;
      launch = goal === 'ready' || goal === 'ignition' || (goal === 'cruise' && padOnScreen) ? 0 : 2;
      landing = goal === 'docked' ? 1 : 0;
      angle = goal === 'cruise' ? Math.PI : 0;
    }
    if (travel === 1) mark = Math.max(mark, scroll);
    else mark = Math.min(mark, scroll);
    if ((mark - scroll) * travel > JITTER) {
      travel = travel === 1 ? -1 : 1;
      mark = scroll;
    }

    // ---- progress on the pad and at the dock ----
    const padTop = l.pad.y - scroll;
    const padSeen = padTop > -l.pad.unit && padTop < l.viewHeight + 5 * l.pad.unit;
    const want = goal === 'ready' ? 0 : goal === 'ignition' ? 1 : 2;
    const rate = dt / (launch < 1 || (launch === 1 && want < 1) ? IGNITION : CLIMB);
    const before = launch;
    launch = want > launch ? Math.min(want, launch + rate) : Math.max(want, launch - rate);
    const wasLanding = landing;
    // Its pad has left the window: no climb to show, it flies on from where it was last seen.
    let fromHere = false;
    if (!padSeen && want === 2 && launch < 2) {
      launch = 2;
      fromHere = true;
    }
    const wantDock = goal === 'docked' ? 1 : 0;
    const dockTop = l.dock.y - scroll;
    if (landing > 0 && !wantDock && (dockTop > l.viewHeight + 3 * l.dock.unit || dockTop < 0)) {
      landing = 0;
      fromHere = true;
    }
    // The first climb has to be over before the landing starts.
    if (launch === 2 || wantDock < landing) {
      const r = dt / CLIMB;
      landing = wantDock > landing ? Math.min(1, landing + r) : Math.max(wantDock, landing - r);
    }

    // ---- free flight: on the beam, always. Only its height in the window and its size ease. ----
    const spot = flight.route.at(scroll, time);
    if (last && replanned) {
      off.y += last.y - spot.y;
      off.unit += last.unit - spot.unit;
    }
    replanned = false;
    if (fromHere && drawn) {
      const e = extent(spot.unit);
      off.y = clamp(drawn.y, l.nav + e.y, l.viewHeight - e.y) - spot.y;
      off.x = clamp(drawn.x, e.x, l.viewWidth - e.x) - l.beamAt(scroll + spot.y + off.y, time);
      off.unit = drawn.unit - spot.unit;
      off.vx = off.vy = 0;
    }
    last = { y: spot.y, unit: spot.unit };
    const w = 10;
    for (const [p, v] of [['x', 'vx'], ['y', 'vy']] as const) {
      const a = off[v] + w * off[p];
      const e = Math.exp(-w * dt);
      const now = (off[p] + a * dt) * e;
      off[v] = (off[v] - w * a * dt) * e;
      off[p] = now;
    }
    off.unit *= Math.exp(-w * dt);
    const height = spot.y + off.y;
    const cruise = { x: l.beamAt(scroll + height, time) + off.x, y: height, unit: Math.max(4, spot.unit + off.unit) };

    // ---- compose ----
    const over = (pad: Pad) => {
      const y = standing(pad) - scroll;
      // As high as the window allows: the whole vehicle stays in sight under the bar.
      return Math.min(y, Math.max(l.nav + extent(pad.unit).y * 0.92, y - HEIGHT * pad.unit));
    };
    let { x, y, unit } = cruise;
    let at: Pose['at'] = 'air';
    let lift = Infinity;
    let upright = 0;
    const dock = 1 - landing;
    if (launch < 2) {
      const t = smoothstart(clamp(launch - 1));
      const foot = { x: l.pad.x, y: standing(l.pad) - scroll, unit: l.pad.unit };
      ({ x, y } = arc(foot, over(l.pad), cruise, t));
      unit = mix(l.pad.unit, cruise.unit, smooth((t - 0.25) / 0.6));
      lift = (foot.y - y) / l.pad.unit;
      upright = 1 - smooth((t - 0.5) / 0.12);
      if (t < 0.5) at = 'pad';
    } else if (landing > 0) {
      const t = smoothstart(dock);
      const foot = { x: l.dock.x, y: standing(l.dock) - scroll, unit: l.dock.unit };
      ({ x, y } = arc(foot, over(l.dock), cruise, t));
      unit = mix(l.dock.unit, cruise.unit, smooth((t - 0.25) / 0.6));
      lift = (foot.y - y) / l.dock.unit;
      upright = 1;
      if (t < 0.5) at = 'dock';
    }
    const free = launch === 2 && landing === 0;
    // In free flight it never leaves the window, however fast the page moves.
    if (at === 'air') {
      // Above the launch pad's place on the page it may follow the pad out below.
      const below = Math.max(0, flight.ignite - scroll) * 0.6;
      const e = extent(unit);
      x = clamp(x, e.x + 2, l.viewWidth - e.x - 2);
      y = clamp(y, l.nav + e.y + 2, l.viewHeight - e.y - 2 + below);
    }

    drawn = { x, y, unit };

    // ---- nose: along the beam, the way it travels; turned by hand, never flipped ----
    const page = y + scroll;
    if (previous && dt > 0) {
      const speed = Math.hypot(x - previous.x, page - previous.page) / dt;
      pace += (clamp(speed / 1400) - pace) * (1 - Math.exp(-dt * 5));
    }
    previous = { x, page };
    // Down the beam the nose points at its lower end, up the beam at its upper end: the same line.
    const along = free ? -leanAt(l.beamAt, page, time) : 0;
    lean += (along - lean) * (1 - Math.exp(-dt * 18));
    const aim = upright > 0.5 || travel === -1 ? 0 : Math.PI;
    // The nearest equal angle, so it turns the short way and can change its mind half way.
    const target = angle + Math.atan2(Math.sin(aim - angle), Math.cos(aim - angle));
    const k = 9;
    const a = turning + k * (angle - target);
    const e = Math.exp(-k * dt);
    const nextAngle = target + (angle - target + a * dt) * e;
    turning = (turning - k * a * dt) * e;
    angle = nextAngle;
    const parked = launch <= 1 || landing === 1;
    if (parked) {
      angle = 0;
      turning = 0;
      lean = 0;
    }

    // ---- fire and smoke ----
    const lit = launch < 1 ? smooth(launch / 0.8) : landing === 1 ? 0 : 1;
    const flying = 0.42 + 0.5 * pace;
    const throttle = free ? flying : launch < 2 ? lit * mix(1, flying, smooth((launch - 1.6) / 0.4)) : lit * mix(0.95, flying, smooth((dock - 0.6) / 0.4));
    const burst = (from: 'pad' | 'dock', age: number) => {
      source = from;
      smoke = age;
    };
    if (before === 0 && launch > 0) burst('pad', 0.08);
    if (before > 1.45 && launch <= 1.45 && want < 2) burst('pad', 0.05);
    if (wasLanding < 0.5 && landing >= 0.5) burst('dock', 0.05);
    if (wasLanding === 1 && landing < 1) burst('dock', 0.05);
    if (smoke > 0) {
      // Held against the clamps, the cloud keeps rolling; otherwise it thins out and is gone.
      const hold = launch === 1 && want === 1 ? 0.34 : 1.2;
      smoke = Math.min(hold, smoke + dt * 0.42);
      if (smoke >= 1.2) smoke = 0;
    }

    return {
      at,
      x,
      y,
      heading: angle + lean,
      roll: BASE_ROLL + (free ? clamp(turning * 0.12, -0.7, 0.7) : 0),
      unit,
      throttle,
      lift,
      shake: launch > 0 && launch < 1.25 ? lit * (1 - smooth((launch - 1) / 0.25)) : 0,
      open: { pad: smooth((launch - 0.75) / 0.25), dock: 1 - smooth((landing - 0.72) / 0.28) },
      smoke,
      over: at === 'air' && !spot.clear,
    };
  };

  return {
    /** A new page layout. Keeps what the rocket was doing. */
    setFlight(next: Flight) {
      flight = next;
      replanned = true;
    },
    step,
    smokeAt: () => source,
    state: () => ({ launch, landing, travel }),
  };
}
export type Pilot = ReturnType<typeof createPilot>;

/** Heavy at first. */
function smoothstart(t: number) {
  return t * t * (2 - t) ** 0.6;
}
