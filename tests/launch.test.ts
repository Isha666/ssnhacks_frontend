/** The launch, checked on layouts measured from the real page at six window sizes. */
import { describe, expect, it } from 'vitest';
import { createBeamRoute } from '../src/scene/beamPath';
import { clearance } from '../src/scene/launch/flight';
import { planFlight } from '../src/scene/launch/plan';
import layouts from './fixtures/launch-layouts.json';

type Raw = (typeof layouts)['1440x900'];
const flights = Object.entries(layouts as Record<string, Raw>).map(([size, raw]) => {
  const [viewWidth, viewHeight] = size.split('x').map(Number);
  const route = createBeamRoute(raw.centers, viewWidth, viewHeight, raw.centers.length, raw.pad);
  const [left, top, width, height] = raw.sign;
  const obstacles = raw.obstacles.map(([l, t, r, b]) => ({ left: l, top: t, right: r, bottom: b }));
  const flight = planFlight(
    { viewWidth, viewHeight, nav: raw.nav, aboutTop: raw.aboutTop, pad: raw.pad, sign: { left, top, width, height }, obstacles },
    route,
  );
  return { size, flight, route, obstacles, raw, sign: { left, top, right: left + width, bottom: top + height }, vh: viewHeight };
});
const range = (from: number, to: number, step: number) =>
  Array.from({ length: Math.max(0, Math.floor((to - from) / step)) }, (_, i) => from + i * step);

describe.each(flights)('launch at $size', ({ flight, route, obstacles, raw, sign, vh }) => {
  it('is a pure function of scroll: backwards is the same launch in reverse', () => {
    const steps = range(flight.ignite - 100, raw.scrollMax, 37);
    const down = steps.map((s) => flight.at(s));
    const up = [...steps].reverse().map((s) => flight.at(s)).reverse();
    expect(up).toEqual(down);
  });

  it('never jumps: a pixel of scroll never moves it more than a few pixels', () => {
    let last = flight.at(flight.ignite - 10);
    for (const s of range(flight.ignite - 9, raw.scrollMax, 1)) {
      const p = flight.at(s);
      expect(Math.hypot(p.x - last.x, p.y - last.y), `scroll ${s} ${p.phase}`).toBeLessThan(60);
      last = p;
    }
  });

  it('the nose always points along the path', () => {
    for (const s of range(flight.release + 4, raw.scrollMax, 23)) {
      const [a, p, b] = [flight.at(s - 0.5), flight.at(s), flight.at(s + 0.5)];
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      if (Math.hypot(dx, dy) < 0.05 || p.unit < 1 || a.phase !== b.phase) continue;
      const off = Math.sin(p.heading) * dx - Math.cos(p.heading) * dy;
      expect(off / Math.hypot(dx, dy), `scroll ${s} ${p.phase}`).toBeGreaterThan(0.99);
    }
  });

  it('stands on the beam at the pad and stays on it until the last approach', () => {
    expect(Math.abs(route.xAt(raw.pad.y) - raw.pad.x)).toBeLessThan(1);
    for (const s of range(flight.rejoin, raw.scrollMax, 29)) {
      const p = flight.at(s, 40);
      if (p.y < flight.goalFrom) expect(Math.abs(p.x - route.xAt(p.y, 40))).toBeLessThan(1);
    }
  });

  it('is clear of every word, card, label and prop whenever it can be seen', () => {
    for (const s of range(flight.rejoin, raw.scrollMax, 11)) {
      const p = flight.at(s);
      if (p.presence < 0.02 || p.unit < 0.5) continue;
      for (const box of obstacles) expect(clearance(p, box), `scroll ${s} ${JSON.stringify(box)}`).toBeGreaterThan(0);
      if (p.y > sign.top - vh) expect(clearance(p, { ...sign, top: sign.top + (sign.bottom - sign.top) * 0.1 }), `sign at ${s}`).toBeGreaterThan(0);
    }
  });

  it('is seen on the way, not only at the pad', () => {
    const seen = range(flight.rejoin, raw.scrollMax, 11).filter((s) => {
      const p = flight.at(s);
      return p.presence > 0.9 && p.unit > 10 && p.y > s + raw.nav && p.y < s + vh;
    });
    expect(seen.length * 11).toBeGreaterThan(vh * 0.25);
  });

  it('lifts off slowly, then faster, and is gone through the top', () => {
    const rise = (t: number) => flight.at(flight.release + (flight.gone - flight.release) * t).lift;
    expect(rise(0.25)).toBeLessThan(rise(0.99) * 0.08);
    expect(rise(0.75) - rise(0.5)).toBeGreaterThan(rise(0.5) - rise(0.25));
    const out = flight.at(flight.gone);
    expect(out.y + 1.9 * out.unit).toBeLessThan(flight.gone + raw.nav);
  });
});

describe('a visitor who arrives mid-launch', () => {
  it('sees it start from the still: same pose, and from rest', async () => {
    const { catchUp } = await import('../src/scene/launch/stage');
    expect(catchUp(100, 900, 0)).toBe(100);
    expect(catchUp(100, 900, 0.01) - 100).toBeLessThan(0.1);
    expect(catchUp(100, 900, 1)).toBe(900);
  });
});
