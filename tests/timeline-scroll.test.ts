import { describe, expect, it } from 'vitest';
import { computeTimelineStep } from '../src/motion/timelineScroll';

describe('computeTimelineStep', () => {
  const base = {
    sectionHeight: 2400,
    stageHeight: 800,
    viewportHeight: 864,
    pinTop: 64,
    count: 6,
  };

  it('starts at index 0 before and right as the timeline pins', () => {
    expect(computeTimelineStep({ ...base, sectionTop: 400 })).toEqual({ progress: 0, index: 0 });
    expect(computeTimelineStep({ ...base, sectionTop: 64 })).toEqual({ progress: 0, index: 0 });
  });

  it('steps monotonically from index 0 through 5 as the user scrolls through the sticky runway', () => {
    // travel = 2400 - 800 = 1600 -> sectionTop moves from 64 down to -1536
    const seen = [0, 0.2, 0.4, 0.55, 0.72, 1.0].map(
      (ratio) => computeTimelineStep({ ...base, sectionTop: 64 - ratio * 1600 }).index,
    );
    expect(seen).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('clamps cleanly past the end of the timeline', () => {
    expect(computeTimelineStep({ ...base, sectionTop: -2200 })).toEqual({ progress: 1, index: 5 });
  });
});
