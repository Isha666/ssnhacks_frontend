/** The rocket's trip, flown on layouts measured from the real page at seven window sizes. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createBeamRoute } from '../src/scene/beamPath';
import { createPilot, JITTER, type Pose } from '../src/scene/launch/pilot';
import { planFlight } from '../src/scene/launch/plan';
import { standing } from '../src/scene/launch/flight';
import { extent, finish, leanAt, touches, workFor, type Box } from '../src/scene/launch/route';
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

  it('rides the light beam everywhere, whole in the window, and says when words lie under it', () => {
    let covered = 0;
    let all = 0;
    for (let s = Math.ceil(flight.release); s < flight.land; s += 17) {
      const p = flight.route.at(s);
      const e = extent(p.unit);
      expect(p.x, `on the beam at ${s}`).toBeCloseTo(page.beam.xAt(p.y + s), 6);
      expect(p.x - e.x, `left at ${s}`).toBeGreaterThanOrEqual(0);
      expect(p.x + e.x, `right at ${s}`).toBeLessThanOrEqual(vw);
      expect(p.y - e.y, `top at ${s}`).toBeGreaterThanOrEqual(raw.nav);
      expect(p.y + e.y, `bottom at ${s}`).toBeLessThanOrEqual(vh);
      all++;
      // Half a planning step either way is as exact as the plan is.
      if (p.clear) for (const box of obstacles) expect(touches(p, box, s, -20), `at ${s} ${JSON.stringify(box)}`).toBe(false);
      else covered++;
    }
    // A phone is nearly all words. Where there is room, the plan finds it.
    if (vw >= 1440) expect(covered / all).toBeLessThan(0.55);
  });

  it('goes down the page when the visitor does, without bouncing in the window', () => {
    let before = flight.route.at(flight.release);
    for (let s = flight.release + 8; s < flight.land; s += 8) {
      const p = flight.route.at(s);
      expect(Math.abs(p.y - before.y), `drift at ${s}`).toBeLessThanOrEqual(8 * 0.26);
      before = p;
    }
  });

  it('flown for real, up or down, it stays on the beam and its nose lies along it', () => {
    const f = fly(page);
    f.wait(1);
    const [a, b] = [0.12, 0.9].map((k) => flight.release + (flight.land - flight.release) * k);
    f.go(a, 1500);
    f.wait(3);
    for (const [to, way] of [[b, Math.PI], [a, 0]] as const) {
      const poses = f.go(to, 500).slice(90);
      for (const { pose, scroll } of poses) {
        expect(pose.at).toBe('air');
        expect(Math.abs(pose.x - page.beam.xAt(pose.y + scroll)), `at ${scroll}`).toBeLessThan(2);
        const nose = way - leanAt(page.beam.xAt, pose.y + scroll);
        expect(fromUp(pose.heading - nose), `nose at ${scroll}`).toBeLessThan(18);
      }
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
    const lean = (scroll: number, pose: Pose) => leanAt(page.beam.xAt, pose.y + scroll);
    const down = f.wait(1.5).at(-1)!;
    expect(fromUp(down.heading + lean(middle, down))).toBeGreaterThan(178);
    f.go(middle - 400, 900);
    const up = f.wait(1.5).at(-1)!;
    expect(fromUp(up.heading + lean(middle - 400, up))).toBeLessThan(2);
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
      expect(Math.abs(b.heading - a.heading), `turn at ${poses[i].scroll}`).toBeLessThan(0.4);
      // On the beam a fling carries it sideways as fast as the beam runs; beyond that it may not jump.
      const beam = Math.abs(page.beam.xAt(b.y + poses[i].scroll) - page.beam.xAt(a.y + poses[i - 1].scroll));
      expect(Math.hypot(b.x - a.x, b.y - a.y) - beam, `move at ${poses[i].scroll}`).toBeLessThan(Math.max(80, vh * 0.17));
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
    expect(fromUp(f.wait(1).at(-1)!.heading)).toBeGreaterThan(90);
  });

  it('turning round takes about half a second', () => {
    const f = fly(page);
    f.wait(1);
    f.go(middle, 1200);
    f.wait(2);
    f.go(middle - JITTER - 10, 6000);
    const poses = f.wait(2);
    const end = poses.at(-1)!.heading;
    const done = poses.findIndex((p) => Math.abs(p.heading - end) < 0.32) * DT;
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

  it('the pad lies on the page, so it cannot slip against it while the page scrolls', () => {
    // Pinned to the window and drawn 11 times a second, it stood still and then jumped 55 px.
    const css = readFileSync(join(__dirname, '..', 'src/scene/launch/launch.css'), 'utf8');
    expect(css).toMatch(/\.launch-ground \{ position: absolute;/);
    const code = readFileSync(join(__dirname, '..', 'src/scene/launch/stage.ts'), 'utf8');
    expect(code).toMatch(/draw\(ground, \{[^}]*\}, scroll\)/);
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
    expect(slices).toBeGreaterThan(20);
    for (let s = 0; s <= raw.end; s += 25) expect(sliced.route.at(s)).toEqual(flight.route.at(s));
  });
  it('the first plan is sliced, so the first scroll does not stop; a changed page is planned at once', () => {
    const code = readFileSync(join(__dirname, '../src/components/BeamRocket.tsx'), 'utf8');
    expect(code).toContain('planned ? finish(planning) : workFor(planning, 4)');
  });
});
