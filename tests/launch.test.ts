/** The rocket's trip, flown on layouts measured from the real page at seven window sizes. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createBeamRoute } from '../src/scene/beamPath';
import { createPilot, JITTER, type Pose } from '../src/scene/launch/pilot';
import { planFlight } from '../src/scene/launch/plan';
import { standing } from '../src/scene/launch/flight';
import { extent, finish, touches, workFor, type Box } from '../src/scene/launch/route';
import layouts from './fixtures/launch-layouts.json';

interface Raw {
  nav: number;
  centers: number[];
  aboutTop: number;
  end: number;
  pad: { x: number; y: number; unit: number };
  dock: { x: number; y: number; unit: number };
  obstacles: number[][];
}
const DT = 1 / 60;
const pages = Object.entries(layouts as unknown as Record<string, Raw>).map(([size, raw]) => {
  const [viewWidth, viewHeight] = size.split('x').map(Number);
  const beam = createBeamRoute(raw.centers, viewWidth, viewHeight, raw.centers.length, raw.pad, raw.dock);
  const obstacles: Box[] = raw.obstacles.map(([left, top, right, bottom, from, travel]) => ({
    left, top, right, bottom, ...(from === undefined ? {} : { pin: { from, travel } }),
  }));
  const flight = finish(planFlight({ viewWidth, viewHeight, ...raw, obstacles }, beam));
  return { size, raw, beam, obstacles, flight, vw: viewWidth, vh: viewHeight };
});
type Page = (typeof pages)[number];
const fly = (page: Page) => {
  const pilot = createPilot();
  pilot.setFlight(page.flight);
  let scroll = 0;
  return {
    pilot,
    /** Stay here for some seconds; returns every pose. */
    wait(seconds: number, at = scroll) {
      scroll = at;
      return Array.from({ length: Math.round(seconds / DT) }, () => pilot.step(DT, scroll)!);
    },
    /** Scroll there at this many pixels a second. */
    go(to: number, speed: number) {
      const poses: { pose: Pose; scroll: number }[] = [];
      while (scroll !== to) {
        const left = to - scroll;
        scroll = Math.abs(left) <= speed * DT ? to : scroll + Math.sign(left) * speed * DT;
        poses.push({ pose: pilot.step(DT, scroll)!, scroll });
      }
      return poses;
    },
  };
};
const degrees = (a: number) => ((((a * 180) / Math.PI) % 360) + 360) % 360;
const fromUp = (a: number) => Math.min(degrees(a), 360 - degrees(a));

describe.each(pages)('the trip at $size', (page) => {
  const { flight, raw, obstacles, vw, vh } = page;

  it('wherever the visitor stops, it is whole in the window and off all words, controls and props', () => {
    for (let s = Math.ceil(flight.release); s < flight.land; s += 17) {
      const p = flight.route.at(s);
      const e = extent(p.unit);
      expect(p.x - e.x, `left at ${s}`).toBeGreaterThanOrEqual(0);
      expect(p.x + e.x, `right at ${s}`).toBeLessThanOrEqual(vw);
      expect(p.y - e.y, `top at ${s}`).toBeGreaterThanOrEqual(raw.nav);
      expect(p.y + e.y, `bottom at ${s}`).toBeLessThanOrEqual(vh);
      for (const box of obstacles) expect(touches(p, box, s), `at ${s} ${JSON.stringify(box)}`).toBe(false);
    }
  });

  it('settles on that place within three seconds of stopping', () => {
    const f = fly(page);
    f.wait(1);
    for (const k of [0.2, 0.45, 0.7, 0.93]) {
      const at = flight.release + (flight.land - flight.release) * k;
      f.go(at, 4000);
      const pose = f.wait(3).at(-1)!;
      const spot = flight.route.at(at);
      expect(Math.hypot(pose.x - spot.x, pose.y - spot.y)).toBeLessThan(1);
      expect(pose.unit).toBeCloseTo(spot.unit, 1);
    }
  });

  it('stays in the window for the whole trip, both ways', () => {
    const f = fly(page);
    f.wait(1);
    for (const to of [raw.end, 0]) {
      for (const { pose, scroll } of f.go(to, 2600)) {
        if (scroll < flight.release || pose.at !== 'air') continue;
        const e = extent(pose.unit);
        expect(pose.y - e.y).toBeGreaterThanOrEqual(raw.nav - 1);
        expect(pose.y + e.y).toBeLessThanOrEqual(vh + 1);
        expect(pose.x - e.x).toBeGreaterThanOrEqual(-1);
        expect(pose.x + e.x).toBeLessThanOrEqual(vw + 1);
        expect(pose.unit).toBeGreaterThan(4);
      }
      f.wait(5);
    }
  });

  it('stands exactly on the dock at the end and exactly on its first pad at the start', () => {
    const f = fly(page);
    f.wait(1);
    f.go(raw.end, 3000);
    const docked = f.wait(7).at(-1)!;
    expect(docked).toMatchObject({ at: 'dock', heading: 0, x: raw.dock.x, unit: raw.dock.unit, throttle: 0, lift: 0, smoke: 0 });
    expect(docked.y).toBeCloseTo(standing(raw.dock) - raw.end, 6);
    expect(docked.open.dock).toBe(0);
    expect(f.wait(4).every((p) => p.throttle === 0 && p.lift === 0)).toBe(true);
    f.go(0, 3000);
    const home = f.wait(7).at(-1)!;
    expect(home).toMatchObject({ at: 'pad', heading: 0, x: raw.pad.x, unit: raw.pad.unit, throttle: 0, lift: 0, smoke: 0 });
    expect(home.y).toBeCloseTo(standing(raw.pad), 6);
  });

  it('points down the page on the way down, up on the way up, and lands on its tail', () => {
    const f = fly(page);
    f.wait(1);
    const middle = (flight.release + flight.land) / 2;
    f.go(middle, 900);
    expect(fromUp(f.wait(1.5).at(-1)!.heading)).toBeGreaterThan(178);
    f.go(middle - 400, 900);
    expect(fromUp(f.wait(1.5).at(-1)!.heading)).toBeLessThan(2);
    f.go(raw.end, 2500);
    const landing = f.wait(5).filter((p) => p.at === 'dock');
    expect(landing.length).toBeGreaterThan(20);
    for (const p of landing) expect(fromUp(p.heading)).toBeLessThan(25);
    for (const p of landing.filter((q) => q.lift < 0.6)) expect(fromUp(p.heading)).toBeLessThan(6);
  });

  it('never snaps: position and nose move smoothly even when the visitor keeps changing their mind', () => {
    const f = fly(page);
    f.wait(1);
    const middle = (flight.release + flight.land) / 2;
    const poses = [
      ...f.go(middle, 2500), ...f.go(middle - 300, 1500), ...f.go(middle + 200, 1500), ...f.go(middle - 100, 1500),
      ...f.go(raw.end, 2500), ...f.go(0, 5000),
    ];
    for (let i = 1; i < poses.length; i++) {
      const [a, b] = [poses[i - 1].pose, poses[i].pose];
      if (a.at !== 'air' || b.at !== 'air') continue;
      expect(Math.abs(b.heading - a.heading), `turn at ${poses[i].scroll}`).toBeLessThan(0.3);
      expect(Math.hypot(b.x - a.x, b.y - a.y), `move at ${poses[i].scroll}`).toBeLessThan(Math.max(80, vh * 0.17));
    }
  });

  it('the beam runs through the launch pad and ends on the dock', () => {
    expect(Math.abs(page.beam.xAt(raw.pad.y) - raw.pad.x)).toBeLessThan(2);
    expect(Math.abs(page.beam.xAt(raw.dock.y) - raw.dock.x)).toBeLessThan(2);
    expect(page.beam.headAt(raw.end)).toBeLessThanOrEqual(raw.dock.y + 2);
  });
});

describe('small things about the flight', () => {
  const page = pages.find((p) => p.size === '1440x900')!;
  const middle = (page.flight.release + page.flight.land) / 2;

  it('a trembling hand does not turn it', () => {
    const f = fly(page);
    f.wait(1);
    f.go(middle, 1200);
    f.wait(2);
    for (let i = 0; i < 12; i++) f.go(middle + (i % 2 ? 0 : -(JITTER - 6)), 400);
    expect(f.pilot.state().travel).toBe(1);
    expect(fromUp(f.wait(1).at(-1)!.heading)).toBeGreaterThan(178);
  });

  it('turning round takes about half a second', () => {
    const f = fly(page);
    f.wait(1);
    f.go(middle, 1200);
    f.wait(2);
    f.go(middle - JITTER - 10, 6000);
    const poses = f.wait(2);
    const done = poses.findIndex((p) => fromUp(p.heading) < 18) * DT;
    expect(done).toBeGreaterThan(0.35);
    expect(done).toBeLessThan(0.65);
  });

  it('climbs heavily: slow off the clamps, then faster', () => {
    const f = fly(page);
    f.wait(1);
    f.go(page.flight.release + 2, 3000);
    const climb = f.wait(3).filter((p) => p.at === 'pad' && p.lift > 0.001).map((p) => p.lift);
    const at = (t: number) => climb[Math.floor((climb.length - 1) * t)];
    expect(climb.length).toBeGreaterThan(25);
    expect(at(0.3)).toBeLessThan(at(1) * 0.2);
  });

  it('a jump from the menu ends in flight or on a pad, never lost', () => {
    const f = fly(page);
    f.wait(1);
    const far = f.wait(4, middle).at(-1)!;
    expect(far.at).toBe('air');
    expect(f.wait(6, page.raw.end).at(-1)!.at).toBe('dock');
    expect(f.wait(6, 0).at(-1)!.at).toBe('pad');
  });

  it('layers: ground, sections, rocket, bar; clicks go through', () => {
    const css = (f: string) => readFileSync(join(__dirname, '..', 'src', f), 'utf8');
    const launch = css('scene/launch/launch.css');
    expect(launch).toMatch(/\.launch-canvas \{[^}]*pointer-events: none/);
    const z = (name: string) => Number(launch.match(new RegExp(`\\.${name} \\{[^}]*z-index: (\\d+)`))![1]);
    expect(z('launch-ground')).toBeLessThan(z('about-section'));
    expect(z('launch-sky')).toBeGreaterThan(z('about-section'));
    expect(css('styles.css')).toMatch(/\.page-main \{[^}]*z-index: 1;/);
    expect(css('styles.css')).toMatch(/\.site-nav \{z-index:1000/);
    const app = css('App.tsx');
    expect(app.indexOf('<BeamRocket')).toBeGreaterThan(app.indexOf('<main'));
    expect(app.indexOf('<BeamRocket')).toBeLessThan(app.indexOf('</main>'));
  });

  it('the moon never makes the page wider than the window', () => {
    const css = readFileSync(join(__dirname, '..', 'src/scene/launch/launch.css'), 'utf8');
    expect(css).toMatch(/\.moon \{[^}]*overflow-x: clip;/);
  });

  it('with reduced motion both pads keep their still picture', () => {
    const css = readFileSync(join(__dirname, '..', 'src/scene/launch/launch.css'), 'utf8');
    expect(css).toMatch(/prefers-reduced-motion: reduce\) \{ \.launch-canvas \{ display: none/);
    const code = readFileSync(join(__dirname, '..', 'src/components/BeamRocket.tsx'), 'utf8');
    expect(code).toMatch(/motion\.matches\) return/);
  });
});

describe('planning the trip', () => {
  it('a plan made in small slices is the same plan, and one slice is never the whole of it', () => {
    const { vw, vh, raw, obstacles, beam, flight } = pages.find((p) => p.size === '390x844')!;
    const work = planFlight({ viewWidth: vw, viewHeight: vh, ...raw, obstacles }, beam);
    let now = 0;
    let slices = 0;
    // A clock on which every step of the work takes a millisecond.
    let sliced = null as ReturnType<typeof workFor<typeof flight>>;
    while (!sliced) {
      sliced = workFor(work, 4, () => now++);
      slices++;
    }
    expect(slices).toBeGreaterThan(50);
    for (let s = 0; s <= raw.end; s += 25) expect(sliced.route.at(s)).toEqual(flight.route.at(s));
  });
  it('the first plan is sliced, so the first scroll does not stop; a changed page is planned at once', () => {
    const code = readFileSync(join(__dirname, '../src/components/BeamRocket.tsx'), 'utf8');
    expect(code).toContain('planned ? finish(planning) : workFor(planning, 4)');
  });
});
