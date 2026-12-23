import type { BeamRoute } from '../beamPath';

/**
 * Where the rocket is for a given page scroll. Pure maths: no clock, no
 * history, so scrolling back plays the launch exactly in reverse.
 *
 * Everything is in page pixels (y down). The vehicle climbs up the beam, off
 * the pad and out of the top of the window, turns over up there, and comes
 * back in at the top on the same beam once the pad and its labels have
 * scrolled away. From then on it rides the beam into the infinity sign,
 * waiting in the clear gaps and crossing quickly behind cards and props.
 */
export interface FlightLayout {
  viewWidth: number;
  viewHeight: number;
  /** Height of the fixed navigation bar. */
  nav: number;
  /** Scroll position at which the About section is settled under the bar. */
  settled: number;
  /** Middle of the pad deck. */
  padX: number;
  deckY: number;
  /** Pixels per model unit on the pad, and in flight. */
  unit: number;
  flightUnit: number;
  route: BeamRoute;
  /** The lantern on top of the infinity sign, where the journey ends. */
  goal: { x: number; y: number } | null;
  /** Words, cards and props the vehicle must not touch. */
  obstacles: readonly Box[];
}

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Model facts, in model units (see rocket.sculta). */
export const VEHICLE = {
  nozzle: 0.34,
  /** From the nozzle to the point the vehicle turns about. */
  centre: 1.6,
} as const;

/** How far the scene is tipped towards the viewer, so the deck shows. */
export const TILT = 0.25;
/** A little yaw, so two fins and the side ports are always visible. */
export const BASE_ROLL = 0.32;

export type Phase = 'ready' | 'ignition' | 'liftoff' | 'turn' | 'beam' | 'done';

export interface FlightPose {
  phase: Phase;
  /** Centre of the vehicle on the page. */
  x: number;
  y: number;
  /** Direction of the nose, radians clockwise from straight up. */
  heading: number;
  /** Turn about its own long axis. */
  roll: number;
  /** Pixels per model unit. */
  unit: number;
  /** Engine power 0..1. */
  throttle: number;
  /** Height above the pad in model units. */
  lift: number;
  /** Window heights scrolled since ignition; drives the smoke. */
  clock: number;
  /** 0 none .. 1 strongest, while the engine runs against the clamps. */
  shake: number;
  /** 1 solid .. 0 dissolved into the beam, before it can touch anything. */
  presence: number;
}

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (v: number) => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** The body as a chain of circles [along the axis, radius]: slim nose, wide fins, start of the flame. */
const BODY = [[2, 0.12], [1.5, 0.32], [0.8, 0.48], [0.1, 0.5], [-0.5, 0.6], [-1.1, 0.98], [-1.5, 0.98], [-2.1, 0.45]] as const;

/** Smallest gap between the vehicle and a box, in page pixels. 0 or less means they touch. */
export function clearance(pose: Pick<FlightPose, 'x' | 'y' | 'heading' | 'unit'>, box: Box) {
  const [sx, sy] = [Math.sin(pose.heading), -Math.cos(pose.heading)];
  let best = Infinity;
  for (const [along, radius] of BODY) {
    const px = pose.x + sx * along * pose.unit;
    const py = pose.y + sy * along * pose.unit;
    const dx = Math.max(box.left - px, 0, px - box.right);
    const dy = Math.max(box.top - py, 0, py - box.bottom);
    best = Math.min(best, Math.hypot(dx, dy) - radius * pose.unit);
  }
  return best;
}

export function createFlight(l: FlightLayout) {
  const vh = l.viewHeight;
  const startY = l.deckY - (VEHICLE.nozzle + VEHICLE.centre) * l.unit * Math.cos(TILT);

  // Scroll positions of each event.
  // Settled, the vehicle has only just lit; it goes while the pad is well in view.
  const headroom = l.deckY - l.settled - l.nav;
  const release = Math.max(l.settled + Math.min(0.14 * vh, 0.35 * headroom), l.deckY - 0.8 * vh);
  const ignite = release - 0.22 * vh;
  const gone = release + 0.26 * vh;
  const topY = gone + l.nav - 3.4 * l.unit;
  const climb = Math.max(l.unit * 2, startY - topY);
  // The pad has to be behind the bar before the vehicle flies past that spot.
  const rejoin = Math.max(gone + 0.1 * vh, l.deckY + 0.55 * l.unit - l.nav);
  const rejoinY = rejoin + l.nav - 2.3 * l.flightUnit;
  const caught = rejoin + 0.42 * vh;

  // The last stretch leaves the beam's centre line for the middle of the sign.
  const goalFrom = l.goal ? l.goal.y - 0.5 * vh : Infinity;
  const onBeam = (y: number, time = 0) => {
    const x = l.route.xAt(y, time);
    return l.goal ? mix(x, l.goal.x, smooth((y - goalFrom) / (l.goal.y - goalFrom))) : x;
  };
  const slope = (y: number) => (onBeam(y + 1) - onBeam(y - 1)) / 2;
  /** The beam always runs down the page. */
  const beamHeading = (y: number) => {
    const a = Math.atan2(slope(y), -1);
    return a < 0 ? a + 2 * Math.PI : a;
  };
  const gapAt = (y: number) => {
    const pose = { x: onBeam(y), y, heading: beamHeading(y), unit: l.flightUnit };
    let gap = Infinity;
    for (const box of l.obstacles) {
      if (box.top > y + 5 * l.flightUnit || box.bottom < y - 5 * l.flightUnit) continue;
      gap = Math.min(gap, clearance(pose, box));
      if (gap <= 0) return 0;
    }
    return gap;
  };
  const presenceAt = (y: number) => smooth((gapAt(y) - 2) / 26);

  // ---- how far along the beam it is, for each scroll position ----
  const STEP = 8;
  const lastScroll = (l.goal?.y ?? rejoin + vh) + vh;
  const count = Math.max(2, Math.ceil((lastScroll - rejoin) / STEP));
  const pace = new Float64Array(count + 1);
  {
    const finalY = l.goal?.y ?? Infinity;
    const blocked = new Map<number, boolean>();
    const isBlocked = (y: number) => {
      const k = Math.round(y / STEP);
      let b = blocked.get(k);
      if (b === undefined) blocked.set(k, (b = gapAt(k * STEP) < 28));
      return b;
    };
    let y = -Infinity;
    const raw = new Float64Array(count + 1);
    for (let i = 0; i <= count; i++) {
      const s = rejoin + i * STEP;
      const low = s + l.nav + 2.6 * l.flightUnit + 0.04 * vh;
      const high = s + vh - 2.6 * l.flightUnit;
      let next = Math.max(y, l.route.headAt(s));
      if (isBlocked(next)) {
        // Wait at the near side of the blocked stretch while that is on screen ...
        let near = next;
        while (isBlocked(near) && near > Math.max(low, y)) near -= STEP;
        // ... then cross to the far side as soon as there is somewhere to come out.
        let far = next;
        while (isBlocked(far) && far < high) far += STEP;
        if (!isBlocked(near) && near >= Math.max(low, y)) next = near;
        else if (!isBlocked(far) && far <= high) next = far;
      }
      raw[i] = y = Math.min(finalY, Math.max(y, next));
    }
    // Ease every wait and dash. Averaging a rising line keeps it rising.
    const reach = Math.max(1, Math.round((0.07 * vh) / STEP));
    let from: Float64Array = raw;
    for (let pass = 0; pass < 2; pass++) {
      const to = pass ? pace : new Float64Array(count + 1);
      for (let i = 0; i <= count; i++) {
        let sum = 0;
        for (let k = -reach; k <= reach; k++) {
          const j = i + k;
          sum += j < 0 ? from[0] + j * STEP : from[Math.min(count, j)];
        }
        to[i] = sum / (reach * 2 + 1);
      }
      from = to;
    }
  }
  const along = (scroll: number) => {
    const t = clamp((scroll - rejoin) / STEP, 0, count);
    const i = Math.min(count - 1, Math.floor(t));
    return mix(pace[i], pace[i + 1], t - i);
  };
  const lag = along(rejoin) - rejoinY;

  // The turn, above the window: leaves going up, arrives along the beam.
  const from = { x: l.padX, y: startY - climb };
  const to = { x: onBeam(rejoinY), y: rejoinY };
  const pull = 0.3 * vh;
  const len = Math.hypot(slope(rejoinY), 1);
  const b1 = { x: from.x, y: from.y - pull };
  const b2 = { x: to.x - (slope(rejoinY) / len) * pull, y: to.y - pull / len };
  const bez = (a: number, b: number, c: number, d: number, t: number) => {
    const s = 1 - t;
    return s * s * s * a + 3 * s * s * t * b + 3 * s * t * t * c + t * t * t * d;
  };
  const dbez = (a: number, b: number, c: number, d: number, t: number) => {
    const s = 1 - t;
    return 3 * (s * s * (b - a) + 2 * s * t * (c - b) + t * t * (d - c));
  };
  // Turn towards the side the beam arrives from, and never through zero.
  const arrive = beamHeading(rejoinY);

  const at = (scroll: number, time = 0): FlightPose => {
    const clock = (scroll - ignite) / vh;
    const base = {
      x: l.padX, y: startY, heading: 0, roll: BASE_ROLL, unit: l.unit, lift: 0, clock, shake: 0, presence: 1,
    };
    if (scroll < ignite) return { ...base, phase: 'ready', throttle: 0 };
    if (scroll < release) {
      const throttle = smooth((scroll - ignite) / (release - ignite) / 0.75);
      return { ...base, phase: 'ignition', throttle, shake: throttle };
    }
    if (scroll < gone) {
      const t = (scroll - release) / (gone - release);
      // Heavy: almost nothing at first, then faster and faster.
      const rise = climb * t ** 2.3;
      return {
        ...base, phase: 'liftoff', y: startY - rise, lift: rise / l.unit, throttle: 1,
        shake: 1 - smooth(t / 0.7), roll: BASE_ROLL + 0.5 * t * t,
      };
    }
    if (scroll < rejoin) {
      const t = (scroll - gone) / (rejoin - gone);
      const dx = dbez(from.x, b1.x, b2.x, to.x, t);
      const dy = dbez(from.y, b1.y, b2.y, to.y, t);
      let heading = Math.atan2(dx, -dy);
      if (heading < 0 && arrive >= Math.PI / 2) heading += t > 0 ? 2 * Math.PI : 0;
      return {
        ...base, phase: 'turn', throttle: mix(1, 0.6, t), lift: climb / l.unit,
        x: bez(from.x, b1.x, b2.x, to.x, t),
        y: bez(from.y, b1.y, b2.y, to.y, t),
        heading,
        roll: BASE_ROLL + 0.5 * (1 - t),
        unit: mix(l.unit, l.flightUnit, smooth(t)),
      };
    }
    const settle = clamp((scroll - rejoin) / (caught - rejoin));
    const s5 = settle ** 3 * (settle * (settle * 6 - 15) + 10);
    const y = along(scroll) - lag * (1 - s5);
    // Lean into the bend: roll follows how fast the heading turns.
    const step = 0.06 * vh;
    const bend = beamHeading(y + step) - beamHeading(y - step);
    // It shrinks into the lantern's light and is gone before it can touch the sign.
    const end = l.goal ? clamp((l.goal.y - 0.02 * vh - y) / (0.24 * vh)) : 1;
    return {
      phase: end > 0 ? 'beam' : 'done',
      x: onBeam(y, time),
      y,
      heading: beamHeading(y),
      roll: BASE_ROLL + clamp(bend * 2.4, -0.9, 0.9) * settle,
      unit: l.flightUnit * smooth(end),
      throttle: 0.6 * Math.min(1, end * 2),
      lift: climb / l.unit,
      clock,
      shake: 0,
      presence: presenceAt(y),
    };
  };

  return { at, onBeam, ignite, release, gone, rejoin, caught, goalFrom, layout: l };
}
export type Flight = ReturnType<typeof createFlight>;
