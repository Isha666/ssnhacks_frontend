import { deviceQuality } from './deviceQuality';

/**
 * The page's one animation clock. The backdrop, the rocket and the props all step
 * here, in this order, once per screen refresh, so nothing on the page runs out of
 * step. It also lowers the drawing quality when frames arrive late.
 */
export interface Frame {
  now: number;
  /** Read once per frame, so no layer has to ask the page for it. */
  scrollY: number;
  scrolling: boolean;
  /** 0 full quality .. 3 lightest. */
  level: number;
}
type Step = (frame: Frame) => void;

/** What each quality level means: pixel factors, and the least time between two prop frames. */
export const LEVELS = [
  { backdrop: 1, prop: 1, propGap: 15 },
  { backdrop: 1, prop: 1, propGap: 31 },
  { backdrop: 0.85, prop: 0.85, propGap: 31 },
  { backdrop: 0.7, prop: 0.7, propGap: 31 },
] as const;

/**
 * Steps down after a run of late frames, back up only after a long clean stretch,
 * and waits longer each time a step up did not hold. A step down that does not make
 * frames faster is given back: then the browser or the screen sets the pace (a battery
 * saver runs at 30), and blurring the page would buy nothing.
 */
export function createGovernor(start = 0, floor = 0) {
  const WINDOW = 40;
  let level = start;
  let sum = 0;
  let late = 0;
  let seen = 0;
  let clean = 0;
  let patience = 8000;
  let raised = -Infinity;
  /** Mean gap before the last step down, until its effect has been judged. */
  let before = 0;
  /** Gaps up to this long are on time. */
  let pace = 21;
  return (gap: number, now: number) => {
    // A long pause is a hidden tab or one stall, not a slow machine.
    if (gap > 250) return level;
    seen++;
    sum += gap;
    if (gap > pace) {
      late++;
      clean = 0;
    } else clean += gap;
    if (seen >= WINDOW) {
      const mean = sum / seen;
      const slow = late >= WINDOW * 0.3;
      seen = sum = late = 0;
      if (before && slow && mean > before * 0.88) {
        level = Math.max(start, level - 1);
        pace = Math.max(pace, mean * 1.35);
        before = 0;
      } else if (slow && level < LEVELS.length - 1) {
        if (now - raised < 20000) patience = Math.min(patience * 2, 120000);
        level++;
        before = mean;
        clean = 0;
      } else before = 0;
    }
    if (clean > patience && level > floor) {
      level--;
      raised = now;
      clean = 0;
      before = 0;
    }
    return level;
  };
}

const steps = new Map<Step, number>();
let ordered: Step[] = [];
let raf = 0;
let last = 0;
let lastScroll = 0;
let scrolledAt = -Infinity;
let govern = createGovernor();

function tick(now: number) {
  raf = requestAnimationFrame(tick);
  const scrollY = window.scrollY;
  if (scrollY !== lastScroll) scrolledAt = now;
  lastScroll = scrollY;
  const level = govern(now - last, now);
  last = now;
  const frame = { now, scrollY, scrolling: now - scrolledAt < 160, level };
  for (const step of ordered) step(frame);
}
function start() {
  cancelAnimationFrame(raf);
  if (document.hidden || !ordered.length) return;
  last = performance.now();
  raf = requestAnimationFrame(tick);
}

/** `order`: lower runs first. Returns the function that stops it. */
export function onFrame(step: Step, order: number) {
  if (!steps.size) {
    document.addEventListener('visibilitychange', start);
    const quality = deviceQuality(navigator);
    const floor = quality === 'minimal' ? 2 : quality === 'light' ? 1 : 0;
    const touch = window.matchMedia('(pointer: coarse)').matches;
    govern = createGovernor(Math.max(floor, touch ? 1 : 0), floor);
  }
  steps.set(step, order);
  ordered = [...steps].sort((a, b) => a[1] - b[1]).map(([s]) => s);
  if (steps.size === 1) start();
  return () => {
    steps.delete(step);
    ordered = ordered.filter((s) => s !== step);
    if (steps.size) return;
    cancelAnimationFrame(raf);
    document.removeEventListener('visibilitychange', start);
  };
}
