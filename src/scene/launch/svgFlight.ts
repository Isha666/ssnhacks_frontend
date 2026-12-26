import { subscribeBeam, type BeamFrame } from '../beamJourney';
import { measureDock, measureObstacles, measurePad } from './measure';
import { planFlight } from './plan';
import { createPilot } from './pilot';
import { workFor } from './route';
import type { Flight } from './flight';

/** The original SVG hull follows the existing flight plan without a WebGL renderer. */
export function startSvgFlight(host: HTMLDivElement, about: HTMLElement) {
  const source = about.querySelector<SVGSVGElement>('.rocket-launch-svg');
  const vessel = source?.querySelector<SVGGElement>('.rocket-vessel-launch');
  if (!source || !vessel) return () => {};
  const clone = source.cloneNode(true) as SVGSVGElement;
  for (const child of [...clone.children]) {
    if (child.tagName.toLowerCase() !== 'defs' && !child.classList.contains('rocket-vessel-launch')) child.remove();
  }
  for (const element of clone.querySelectorAll('[id]')) {
    const id = element.id;
    for (const node of clone.querySelectorAll('*')) {
      for (const attr of [...node.attributes]) {
        if (attr.value.includes(`url(#${id})`)) node.setAttribute(attr.name, attr.value.replaceAll(`url(#${id})`, `url(#flight-${id})`));
      }
    }
    element.id = `flight-${id}`;
  }
  clone.removeAttribute('aria-label');
  clone.setAttribute('aria-hidden', 'true');
  host.append(clone);
  const pilot = createPilot();
  let route: BeamFrame['route'] | null = null;
  let planning: Generator<void, Flight> | null = null;
  let previous = performance.now();
  const unsubscribe = subscribeBeam(frame => {
    if (route !== frame.route) {
      const pad = measurePad(), dock = measureDock();
      if (!pad || !dock) return;
      planning = planFlight({
        viewWidth: document.documentElement.clientWidth,
        viewHeight: innerHeight,
        nav: document.querySelector('.site-nav')?.getBoundingClientRect().height ?? 64,
        aboutTop: about.getBoundingClientRect().top + scrollY,
        end: document.documentElement.scrollHeight - innerHeight,
        pad, dock, obstacles: measureObstacles(),
      }, frame.route);
      route = frame.route;
    }
    if (planning) {
      const flight = workFor(planning, 2);
      if (flight) { pilot.setFlight(flight); planning = null; }
    }
    const dt = Math.min(.05, Math.max(0, (frame.now - previous) / 1000));
    previous = frame.now;
    const pose = pilot.step(dt, frame.scrollY, frame.time);
    if (!pose) return;
    const flying = pose.at === 'air' || pose.lift > .01;
    host.style.visibility = flying ? 'visible' : 'hidden';
    host.style.opacity = pose.over ? '.3' : '1';
    host.style.transform = `translate3d(${pose.x}px,${pose.y}px,0) rotate(${pose.heading}rad) scale(${pose.unit / 90})`;
    vessel.style.visibility = flying || pose.at === 'dock' ? 'hidden' : '';
    document.documentElement.classList.toggle('launch-away', pilot.state().launch > 1);
  });
  return () => {
    unsubscribe();
    vessel.style.visibility = '';
    clone.remove();
    document.documentElement.classList.remove('launch-away');
  };
}
