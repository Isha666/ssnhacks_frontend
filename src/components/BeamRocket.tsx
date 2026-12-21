import { useEffect, useRef } from 'react';
import { subscribeBeam } from '../scene/beamJourney';
import { portalPoint, signalTravel } from '../scene/signalPortal';

/** The existing SVG vessel travels from About through the final Contact section. */
export function BeamRocket() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = ref.current;
    const source = document.querySelector<SVGSVGElement>('#about .rocket-launch-svg');
    const vessel = source?.querySelector<SVGGElement>('.rocket-vessel-launch');
    const about = document.getElementById('about');
    const contact = document.getElementById('contact');
    if (!host || !source || !vessel || !about || !contact) return;
    const clone = source.cloneNode(true) as SVGSVGElement;
    for (const child of [...clone.children]) {
      if (child.tagName.toLowerCase() !== 'defs' && !child.classList.contains('rocket-vessel-launch')) child.remove();
    }
    // GSAP stores SVG matrices/origins on the launchpad plume. Do not inherit
    // those transforms into the travelling vessel: its flame belongs at the tail.
    for (const group of clone.querySelectorAll('.rocket-vessel-launch, .rocket-vessel-float, .rocket-thruster-plume')) {
      group.removeAttribute('transform');
      group.removeAttribute('data-svg-origin');
      group.removeAttribute('style');
    }
    clone.removeAttribute('aria-label');
    clone.setAttribute('aria-hidden', 'true');
    clone.classList.add('journey-rocket-svg');
    // Isolate paint-server IDs from the original launchpad SVG.
    for (const item of clone.querySelectorAll('[id]')) {
      const id = item.id;
      for (const node of clone.querySelectorAll('*')) {
        for (const attr of [...node.attributes]) {
          if (attr.value.includes(`url(#${id})`)) node.setAttribute(attr.name, attr.value.replaceAll(`url(#${id})`, `url(#journey-${id})`));
        }
      }
      item.id = `journey-${id}`;
    }
    host.append(clone);
    let originX = 0, originY = 0, initialScale = 1, launchAt = 0, stopAt = 0;
    const measure = () => {
      const matrix = source.getScreenCTM();
      if (!matrix) return;
      const point = new DOMPoint(230, 170).matrixTransform(matrix);
      originX = point.x;
      originY = point.y + window.scrollY;
      initialScale = Math.hypot(matrix.a, matrix.b) * 2;
      const aboutRect = about.getBoundingClientRect();
      launchAt = Math.max(originY - window.innerHeight * .46,
        aboutRect.top + window.scrollY);
      const end = contact.getBoundingClientRect();
      stopAt = end.bottom + window.scrollY;
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(about);
    observer.observe(contact);
    observer.observe(document.body);
    window.addEventListener('resize', measure);
    let departed = false;
    let previousScroll = window.scrollY;
    let direction = 1;
    let heading = 0;
    let previousTime = performance.now();
    const unsubscribe = subscribeBeam(frame => {
      const now = performance.now();
      const elapsed = Math.min(100, Math.max(0, now - previousTime));
      previousTime = now;
      const delta = frame.scrollY - previousScroll;
      if (Math.abs(delta) > .75) {
        direction = delta > 0 ? 1 : -1;
        previousScroll = frame.scrollY;
      }
      if (!departed && frame.scrollY >= launchAt && frame.scrollY < stopAt) {
        // Capture the finished entrance pose once, before replacing the launchpad vessel.
        measure();
        departed = true;
      }
      if (frame.scrollY < launchAt - 80) departed = false;
      const progress = Math.max(0, Math.min(1, (frame.scrollY - launchAt) / (window.innerHeight * .42)));
      // Inside the beacon the 3D scene draws the rocket instead.
      const inside = portalPoint() !== null && signalTravel() > .004;
      const active = !frame.reducedMotion && progress > 0 && frame.scrollY < stopAt && !inside;
      host.style.visibility = active ? 'visible' : 'hidden';
      vessel.style.visibility = active || (!frame.reducedMotion && (inside || frame.scrollY >= stopAt)) ? 'hidden' : '';
      if (!active) { heading = 0; return; }
      const ease = progress * progress * (3 - 2 * progress);
      const x = originX + (frame.x - originX) * ease;
      const y = originY - frame.scrollY + (frame.y - (originY - frame.scrollY)) * ease
        - Math.sin(progress * Math.PI) * 100;
      const size = initialScale + ((window.innerWidth <= 600 ? .40 : .52) - initialScale) * ease;
      host.style.opacity = String(Math.min(1, Math.max(0, (stopAt - frame.scrollY) / 100)));
      // Line up nose-down with the intake as the rocket closes on it.
      const mouth = portalPoint();
      const dock = mouth ? Math.max(0, 1 - Math.hypot(mouth.x - x, mouth.y - y) / 220) : 0;
      const flight = frame.angle + (direction < 0 ? 180 : 0);
      const aim = direction < 0 ? 0 : 180;
      const targetHeading = (flight + Math.atan2(Math.sin((aim - flight) * Math.PI / 180),
        Math.cos((aim - flight) * Math.PI / 180)) * 180 / Math.PI * dock) * ease;
      const turn = Math.atan2(Math.sin((targetHeading - heading) * Math.PI / 180),
        Math.cos((targetHeading - heading) * Math.PI / 180)) * 180 / Math.PI;
      heading += turn * (1 - Math.exp(-elapsed / 65));
      host.style.transform = `translate3d(${x}px,${y}px,0) rotate(${heading}deg) scale(${size})`;
      host.dataset.direction = direction > 0 ? 'forward' : 'reverse';
      host.dataset.phase = progress < 1 ? 'launch' : 'following';
    });
    return () => {
      unsubscribe(); observer.disconnect(); window.removeEventListener('resize', measure);
      vessel.style.visibility = ''; clone.remove();
    };
  }, []);
  return <div ref={ref} className="beam-rocket" aria-hidden="true" />;
}
