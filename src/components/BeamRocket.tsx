import { useEffect, useRef } from 'react';
import { useLightweightRocket } from '../scene/launch/fallbackQuality';
import { startSvgFlight } from '../scene/launch/svgFlight';
import { subscribeBeam, type BeamFrame } from '../scene/beamJourney';
import { followPointer } from '../scene/hand';
import '../scene/launch/launch.css';
import { measureDock, measureObstacles, measurePad } from '../scene/launch/measure';
import { planFlight } from '../scene/launch/plan';
import type { Flight } from '../scene/launch/flight';
import { finish, workFor } from '../scene/launch/route';
import type { LaunchStage } from '../scene/launch/stage';

/**
 * The rocket's trip: off the launch pad in About, down the page above the cards, and
 * on to the dock on the moon; scrolling back flies it home. Driven by the backdrop's
 * own loop. Until it is ready, if it cannot start, and with reduced motion, the
 * still pictures stay on both pads.
 */
export function BeamRocket() {
  const svgRef = useRef<HTMLDivElement>(null);
  const groundRef = useRef<HTMLCanvasElement>(null);
  const skyRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ground = groundRef.current;
    const sky = skyRef.current;
    const about = document.getElementById('about');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!ground || !sky || !about || motion.matches) return;
    if (useLightweightRocket() && svgRef.current) return startSvgFlight(svgRef.current, about);
    const root = document.documentElement;
    let live = true;
    let away = false;
    let stage: LaunchStage | null = null;
    let route: BeamFrame['route'] | null = null;
    let planning: Generator<void, Flight> | null = null;
    let planned = false;
    let unsubscribe = () => {};
    let letGo = () => {};

    const plan = (frame: BeamFrame) => {
      const pad = measurePad();
      const dock = measureDock();
      if (!pad || !dock || !stage) return;
      planning = planFlight(
        {
          viewWidth: document.documentElement.clientWidth,
          viewHeight: window.innerHeight,
          nav: document.querySelector('.site-nav')?.getBoundingClientRect().height ?? 64,
          aboutTop: about.getBoundingClientRect().top + window.scrollY,
          end: document.documentElement.scrollHeight - window.innerHeight,
          pad,
          dock,
          obstacles: measureObstacles(),
        },
        frame.route,
      );
      route = frame.route;
    };
    /**
     * The first plan is made a few milliseconds per frame, while the still pictures stand on
     * the pads, so the first scroll does not stop. A new page layout is planned at once.
     */
    const work = () => {
      if (!planning || !stage) return;
      const flight = planned ? finish(planning) : workFor(planning, 4);
      if (!flight) return;
      stage.setFlight(flight);
      planning = null;
      planned = true;
    };

    const start = async () => {
      const { createLaunchStage, pickQuality } = await import('../scene/launch/stage');
      const made = await createLaunchStage(ground, sky, pickQuality());
      if (!live) return made.dispose();
      stage = made;
      const rig = about.querySelector<HTMLElement>('.rocket-svg-rig');
      if (rig) letGo = followPointer(rig, made.hand);
      unsubscribe = subscribeBeam((frame) => {
        if (route !== frame.route) plan(frame);
        work();
        const drawn = stage?.frame(frame.now, frame.scrollY, frame.time);
        // Fade the still out over the first drawn frame, which shows the same pose.
        if (drawn && !root.classList.contains('launch-live')) root.classList.add('launch-live');
        const gone = stage?.away() ?? false;
        if (gone !== away) {
          away = gone;
          // The cables plugged into the hull let go (About section).
          root.classList.toggle('launch-away', away);
        }
      });
    };
    const begin = () => {
      start().catch((error: unknown) => console.error('The 3D launch could not start', error));
    };
    // On a computer, get it ready while the first screen is idle, so nothing is built during the
    // first scroll. A phone fetches nothing for a visitor who never leaves the first screen.
    let idle = 0;
    let begun = false;
    const once = () => {
      if (begun) return;
      begun = true;
      begin();
    };
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const computer = window.matchMedia('(pointer: fine)').matches && !saving;
    const later = () => {
      idle = window.setTimeout(once, 1500);
    };
    if (window.scrollY > 0) once();
    else {
      window.addEventListener('scroll', once, { passive: true, once: true });
      if (computer && document.readyState === 'complete') later();
      else if (computer) window.addEventListener('load', later, { once: true });
    }

    return () => {
      live = false;
      window.removeEventListener('scroll', once);
      window.removeEventListener('load', later);
      window.clearTimeout(idle);
      unsubscribe();
      letGo();
      stage?.dispose();
      root.classList.remove('launch-live', 'launch-away');
    };
  }, []);

  return (
    <>
      <div ref={svgRef} className="launch-svg-flight" aria-hidden="true" />
      <canvas ref={groundRef} className="launch-canvas launch-ground" aria-hidden="true" />
      <canvas ref={skyRef} className="launch-canvas launch-sky" aria-hidden="true" />
    </>
  );
}
