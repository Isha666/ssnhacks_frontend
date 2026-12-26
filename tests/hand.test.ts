// @vitest-environment jsdom
/** Turning the models by hand, and how sharply they are drawn. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { createHand, followPointer, TILT_LIMIT } from '../src/scene/hand';
import { MOST_PIXELS, pixelRatio, withinBudget } from '../src/scene/sharpness';

const DT = 1 / 60;
const run = (hand: ReturnType<typeof createHand>, seconds: number) => {
  for (let i = 0; i < seconds / DT; i++) hand.step(DT);
};
const src = (f: string) => readFileSync(join(__dirname, '..', 'src', f), 'utf8');

describe('a model turned by hand', () => {
  it('follows the pointer, spins on when let go, then comes back to the front and rests', () => {
    const hand = createHand();
    hand.grab();
    for (let i = 0; i < 20; i++) {
      hand.drag(8, 2);
      hand.step(DT);
    }
    const left = hand.yaw;
    expect(left).toBeGreaterThan(1);
    hand.release();
    run(hand, 0.4);
    expect(hand.yaw).toBeGreaterThan(left);
    run(hand, 6);
    const turns = hand.yaw / (Math.PI * 2);
    expect(turns).toBeCloseTo(Math.round(turns), 3);
    expect(hand.pitch).toBeCloseTo(0, 3);
    expect(hand.moving).toBe(false);
  });
  it('never tips over', () => {
    const hand = createHand();
    hand.grab();
    for (let i = 0; i < 200; i++) hand.drag(0, 40);
    expect(hand.pitch).toBeLessThanOrEqual(TILT_LIMIT);
  });
  it('does nothing until it is touched, so the first live frame is the still picture', () => {
    const hand = createHand();
    run(hand, 2);
    expect([hand.yaw, hand.pitch, hand.moving]).toEqual([0, 0, false]);
  });
  it('a finger scrolls the page: only a mouse or a pen turns a model', () => {
    const area = document.createElement('div');
    area.setPointerCapture = vi.fn();
    const on = { grab: vi.fn(), drag: vi.fn(), release: vi.fn(), press: vi.fn() };
    const stop = followPointer(area, on);
    const send = (type: string, pointerType: string, x = 0) => {
      const e = new MouseEvent(type, { clientX: x, button: 0, bubbles: true, cancelable: true });
      Object.assign(e, { pointerType, pointerId: 1 });
      area.dispatchEvent(e);
      return e;
    };
    expect(send('pointerdown', 'touch').defaultPrevented).toBe(false);
    expect(on.grab).not.toHaveBeenCalled();
    send('pointerdown', 'mouse');
    send('pointermove', 'mouse', 30);
    send('pointerup', 'mouse', 30);
    expect(on.drag).toHaveBeenCalledWith(30, 0);
    expect(on.release).toHaveBeenCalledTimes(1);
    expect(on.press).not.toHaveBeenCalled();
    send('pointerdown', 'mouse');
    send('pointerup', 'mouse');
    expect(on.press).toHaveBeenCalledTimes(1);
    stop();
    send('pointerdown', 'mouse');
    expect(on.grab).toHaveBeenCalledTimes(2);
  });
  it('every prop can be turned: each stands in a Fit', () => {
    for (const p of ['Hero', 'Tracks', 'Timeline', 'Prize', 'Registration', 'Uplink', 'Oracle', 'Signal'])
      expect(src(`scene/${p}Prop.tsx`), p).toContain('<Fit ');
    expect(src('scene/Fit.tsx')).toContain('followPointer(area');
    expect(src('components/BeamRocket.tsx')).toContain('followPointer(rig, made.hand)');
  });
});

describe('sharpness', () => {
  it('phones get two pixels per page pixel, not one', () => {
    expect(pixelRatio(3)).toBe(2);
    expect(pixelRatio(1.5)).toBe(1.5);
    expect(pixelRatio(0)).toBe(1);
    expect(withinBudget(360, 360, 2)).toBe(2);
    expect(src('scene/CanvasHost.tsx')).toContain('dpr={pixelRatio(window.devicePixelRatio)}');
  });
  it('a very large picture is held to what a laptop chip can fill', () => {
    const r = withinBudget(1600, 1100, 2);
    expect(1600 * 1100 * r * r).toBeLessThanOrEqual(MOST_PIXELS * 1.001);
  });
});

it('the rocket picture has no entrance of its own: the live view replaces it in place', () => {
  expect(src('components/AboutSection.tsx')).not.toMatch(/rocketWrap/);
});
