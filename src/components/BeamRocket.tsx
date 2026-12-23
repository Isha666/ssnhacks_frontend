import { useEffect, useRef } from 'react';
import { subscribeBeam, type BeamFrame } from '../scene/beamJourney';
import { measureObstacles, measurePad } from '../scene/launch/measure';
import { planFlight } from '../scene/launch/plan';
import type { LaunchStage } from '../scene/launch/stage';

/**
 * The launch and the journey: lifts off the About pad, then rides the beam to
 * the infinity sign in Contact. One canvas behind the page's words, driven by
 * the backdrop's own loop. Until it is ready, if it cannot start, and with
 * reduced motion, the still picture on the pad stays.
 */
export function BeamRocket() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const about = document.getElementById('about');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!canvas || !about || motion.matches) return;
    let live = true;
    let stage: LaunchStage | null = null;
    let route: BeamFrame['route'] | null = null;
    let unsubscribe = () => {};

    const plan = (frame: BeamFrame) => {
      const pad = measurePad();
      if (!pad || !stage) return;
      const nav = document.querySelector('.site-nav')?.getBoundingClientRect().height ?? 64;
      const box = document.querySelector('.signal-viewport')?.getBoundingClientRect();
      stage.setFlight(
        planFlight(
          {
            viewWidth: window.innerWidth,
            viewHeight: window.innerHeight,
            nav,
            aboutTop: about.getBoundingClientRect().top + window.scrollY,
            pad,
            sign: box
              ? { left: box.left, top: box.top + window.scrollY, width: box.width, height: box.height }
              : null,
            obstacles: measureObstacles(),
          },
          frame.route,
        ),
      );
      route = frame.route;
    };

    const start = async () => {
      const { createLaunchStage, pickQuality } = await import('../scene/launch/stage');
      const made = await createLaunchStage(canvas, pickQuality());
      if (!live) return made.dispose();
      stage = made;
      unsubscribe = subscribeBeam((frame) => {
        if (route !== frame.route) plan(frame);
        stage?.frame(frame.now, frame.scrollY, frame.time);
        // Fade the still out over the first drawn frame, which shows the same pose.
        if (route && !about.classList.contains('launch-live')) about.classList.add('launch-live');
      });
    };
    const begin = () => {
      start().catch((error: unknown) => console.error('The 3D launch could not start', error));
    };
    // Nothing is fetched for a visitor who never leaves the first screen.
    if (window.scrollY > 0) begin();
    else window.addEventListener('scroll', begin, { passive: true, once: true });

    return () => {
      live = false;
      window.removeEventListener('scroll', begin);
      unsubscribe();
      stage?.dispose();
      about.classList.remove('launch-live');
    };
  }, []);

  return <canvas ref={canvasRef} className="launch-canvas" aria-hidden="true" />;
}
