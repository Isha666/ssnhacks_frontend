/** Smoothness rules: one clock, one renderer, no page reads while drawing, no jump when a prop appears. */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createGovernor, LEVELS } from '../src/scene/frameLoop';
import { createPropClock, EASE_IN } from '../src/scene/propClock';
import { createSurfaceRoom } from '../src/scene/surfaceRoom';

const SRC = join(__dirname, '..', 'src');
const read = (f: string) => readFileSync(join(SRC, f), 'utf8');
const all = (dir = SRC): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? all(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : [],
  );

describe('drawing quality follows the frame rate', () => {
  const run = (g: ReturnType<typeof createGovernor>, gap: number, frames: number, from = 1000) => {
    let level = 0;
    for (let i = 1; i <= frames; i++) level = g(gap, from + i * gap);
    return level;
  };
  it('stays full on a machine that keeps up, at 60 or 240 Hz', () => {
    expect(run(createGovernor(), 16.7, 2000)).toBe(0);
    expect(run(createGovernor(), 4.2, 8000)).toBe(0);
  });
  /** A machine whose frames get 40% faster with each step down. */
  const slowMachine = (g: ReturnType<typeof createGovernor>, frames: number) => {
    let level = 0;
    let now = 1000;
    for (let i = 0; i < frames; i++) {
      const gap = 60 * 0.6 ** level;
      level = g(gap, (now += gap));
    }
    return level;
  };
  it('steps down while that makes late frames faster', () => {
    expect(slowMachine(createGovernor(), 41)).toBe(1);
    expect(slowMachine(createGovernor(), 400)).toBe(LEVELS.length - 1);
  });
  it('a browser held at 30 frames a second keeps full quality', () => {
    expect(run(createGovernor(), 33.3, 600)).toBe(0);
  });
  it('the light keeps its full detail unless frames stay late after props were slowed', () => {
    expect(LEVELS[0].backdrop).toBe(1);
    expect(LEVELS[1].backdrop).toBe(1);
    expect(read('components/FluidBackdrop.tsx')).toContain('(lowPower ? 0.42 : 0.56) * LEVELS[level].backdrop');
  });
  it('one freeze or a hidden tab is not a slow machine', () => {
    const g = createGovernor();
    for (let i = 0; i < 50; i++) g(i % 10 ? 16.7 : 900, i * 100);
    expect(g(16.7, 6000)).toBe(0);
  });
  it('comes back up slowly, after seconds without a late frame', () => {
    const g = createGovernor();
    run(g, 34, 40);
    expect(run(g, 16.7, 300, 5000)).toBe(1);
    expect(run(g, 16.7, 300, 11000)).toBe(0);
  });
});

describe('a prop appears without a jump', () => {
  it('its clock stands at 0, the pose of the still, until it is shown', () => {
    const tick = createPropClock();
    for (let i = 0; i < 90; i++) expect(tick(1 / 60, false)).toEqual({ dt: 0, time: 0 });
  });
  it('motion starts from rest and reaches full speed', () => {
    const tick = createPropClock();
    const speed = Array.from({ length: Math.ceil(EASE_IN * 60) + 5 }, () => tick(1 / 60, true).dt * 60);
    expect(speed[0]).toBeLessThan(0.001);
    for (let i = 1; i < speed.length; i++) {
      expect(speed[i]).toBeGreaterThanOrEqual(speed[i - 1] - 1e-9);
      expect(speed[i] - speed[i - 1]).toBeLessThan(0.03);
    }
    expect(speed.at(-1)).toBeCloseTo(1, 5);
  });
  it('a late frame does not make it leap', () => {
    const tick = createPropClock();
    expect(tick(3, true).time).toBeLessThan(0.001);
  });
  it('it is shown only after it was compiled and drawn, never when the file arrives', () => {
    const scene = read('scene/SceneRealism.tsx');
    const order = ['applyRealism(scene);', 'settleShadow();', 'compileAsync', 'gl.render(scene, camera)', 'userData.shown = true', 'onShown();'];
    const at = order.map((s) => scene.lastIndexOf(s));
    expect(at.every((x) => x > 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(read('scene/models/useProp.ts')).not.toContain("report('ready')");
  });
  it.each(['Oracle', 'Signal', 'Registration', 'Prize'])('%s moves on the prop clock only', (name) => {
    const code = read(`scene/${name}Prop.tsx`);
    expect(code).toContain('usePropFrame(');
    expect(code).not.toMatch(/useFrame|clock\.|getElapsedTime|performance\.now/);
  });
});

describe('cheap frames', () => {
  it('there is one 3D renderer for every prop and the rocket', () => {
    const makers = all().filter((f) => /new (T|THREE)?\.?WebGLRenderer\(/.test(readFileSync(f, 'utf8')));
    expect(makers.map((f) => f.replace(/\\/g, '/').split('/src/')[1])).toEqual(['scene/sharedRenderer.ts']);
  });
  it('the drawing loops never ask the page for sizes', () => {
    const backdrop = read('components/FluidBackdrop.tsx');
    const loop = backdrop.slice(backdrop.indexOf('const render = ('), backdrop.indexOf('const still = '));
    const stage = read('scene/launch/stage.ts');
    const frame = stage.slice(stage.indexOf('    frame(now'), stage.indexOf('    dispose()'));
    for (const code of [loop, frame, read('scene/frameLoop.ts')]) {
      expect(code.length).toBeGreaterThan(500);
      expect(code).not.toMatch(/getBoundingClientRect|offset(Width|Height|Top)|client(Width|Height)|inner(Width|Height)|getComputedStyle/);
    }
  });
  it('a prop off screen is not drawn, and only the shared clock draws props', () => {
    const host = read('scene/CanvasHost.tsx');
    expect(host).toContain('active={inView && !reducedMotion}');
    expect(host).toMatch(/if \(!active\) return;[\s\S]*return onFrame\(/);
    expect(host).not.toContain('requestAnimationFrame');
  });
  it('a prop keeps its page size at every pixel ratio', () => {
    const size = read('scene/sharedRenderer.ts').split('setSize(width: number')[1].split('\n  }')[0];
    expect(size).toContain('style.width = `${width}px`');
    expect(size).toContain('style.height = `${height}px`');
  });
  it('the shared picture only ever grows, so sharing never reallocates back and forth', () => {
    const room = createSurfaceRoom();
    expect(room.fit(600, 400)).toBe(true);
    expect(room.fit(300, 700)).toBe(true);
    expect(room.fit(600, 700)).toBe(false);
    expect(room.size).toEqual({ width: 600, height: 700 });
  });
});
