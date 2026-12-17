import { useLayoutEffect, useRef, useState } from 'react';

/** A document-positioned light path scrolls with the page's native compositor. */
export function SectionBeam() {
  const host = useRef<HTMLDivElement>(null);
  const [geometry, setGeometry] = useState({ path: '', height: 1, width: 1 });

  useLayoutEffect(() => {
    const main = host.current?.parentElement;
    if (!main) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const bounds = main.getBoundingClientRect();
      const sections = Array.from(main.querySelectorAll<HTMLElement>(':scope > section'));
      const points = sections.slice(1).map((section, index) => {
        const rect = section.getBoundingClientRect();
        return { x: bounds.width * (index % 2 ? .23 : .77), y: rect.top - bounds.top + rect.height * .5 };
      });
      if (!points.length) return;
      let path = `M ${bounds.width * .73} ${points[0].y - 300}`;
      let previous = { x: bounds.width * .73, y: points[0].y - 300 };
      for (const point of points) {
        const middle = (previous.y + point.y) / 2;
        path += ` C ${previous.x} ${middle}, ${point.x} ${middle}, ${point.x} ${point.y}`;
        previous = point;
      }
      setGeometry({ path, height: main.scrollHeight, width: bounds.width });
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(main);
    main.querySelectorAll(':scope > section').forEach(section => observer.observe(section));
    measure();
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, []);

  return <div ref={host} className="section-beam" aria-hidden="true">
    <svg width="100%" height={geometry.height} viewBox={`0 0 ${geometry.width} ${geometry.height}`} preserveAspectRatio="none">
      <defs>
        <linearGradient id="section-beam-colors" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c4a1ff"/><stop offset=".15" stopColor="#f59acb"/>
          <stop offset=".28" stopColor="#ffe59b"/><stop offset=".4" stopColor="#7fe4de"/>
          <stop offset=".52" stopColor="#ff8798"/><stop offset=".65" stopColor="#84e6bc"/>
          <stop offset=".78" stopColor="#79aef8"/><stop offset=".9" stopColor="#e0e5f0"/>
          <stop offset="1" stopColor="#a3a1ff"/>
        </linearGradient>
      </defs>
      <g fill="none" stroke="url(#section-beam-colors)" strokeLinecap="round">
        <path d={geometry.path} strokeWidth="65" opacity=".025"/>
        <path d={geometry.path} strokeWidth="28" opacity=".05"/>
        <path d={geometry.path} strokeWidth="10" opacity=".13"/>
        <path d={geometry.path} strokeWidth="3" opacity=".65"/>
        <path d={geometry.path} strokeWidth="1" opacity=".85"/>
      </g>
    </svg>
  </div>;
}
