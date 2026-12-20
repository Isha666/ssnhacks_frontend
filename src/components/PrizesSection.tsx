import { useEffect, useRef, useState, type ReactNode } from 'react';
import { EVENT_META } from '../content/event';

const STOPS = [
  { id: 'cash', title: 'Cash prizes', description: 'Cash prizes for the winning teams.' },
  { id: 'recognition', title: 'Recognition', description: 'Track winners and jury awards.' },
  { id: 'opportunities', title: 'Opportunities', description: 'Mentorship and industry exposure.' },
];
const PAPER = 'M30 19 Q90 8 146 22 L203 13 245 24 Q330 10 392 21 L442 12 479 22 Q562 12 630 22 L693 13 738 23 Q820 10 880 20 L951 14 978 31 970 79 982 119 974 163 985 216 975 271 982 310 972 366 985 420 974 465 983 513 974 559 985 612 974 680 951 700 894 691 842 704 785 695 733 706 675 694 617 705 562 697 501 708 444 697 393 706 335 697 282 705 225 694 166 704 108 694 48 702 22 681 30 631 18 579 27 527 17 477 27 424 16 374 26 322 17 271 28 219 17 167 29 116 19 66Z';

function MapFace({ interactive, active, route, onSelect }: {
  interactive: boolean; active: number; route: string; onSelect?: (index: number) => void;
}) {
  return <div className="treasure-map-face">
    <svg className="treasure-paper" viewBox="0 0 1000 720" preserveAspectRatio="none" aria-hidden="true">
      <path d={PAPER} className="treasure-paper-edge" />
      <path d={PAPER} className="treasure-paper-fill" />
    </svg>
    <div className="treasure-paper-tone" aria-hidden="true" />
    <header className="treasure-map-heading">
      <p>{EVENT_META.name} {EVENT_META.version}</p>
      <h2 id={interactive ? 'prize-map-heading' : undefined}>Prizes &amp;<br />recognition</h2>
    </header>
    <svg className="treasure-ink" viewBox="0 0 1000 720" preserveAspectRatio="none" aria-hidden="true">
      <g className="map-coastlines">
        <path d="M74 387 Q96 363 117 375 Q144 384 139 408 Q125 440 91 427 Q60 416 74 387Z M62 378 Q98 343 133 365 Q165 398 143 432 Q94 463 59 429" />
        <path d="M708 300 Q739 275 765 299 Q790 311 776 339 Q751 359 728 338 Q701 322 708 300Z M695 287 Q741 261 783 295 Q811 329 786 357" />
        <path d="M528 594 L557 550 576 575 603 528 641 594 M548 568 L557 578 565 566 M593 544 L603 558 613 543" />
        <path d="M110 536 q12 -10 24 0 t24 0 M102 550 q12 -10 24 0 t24 0 M773 563 q12 -10 24 0 t24 0" />
      </g>
    </svg>
    <svg className="map-compass" viewBox="0 0 100 120" aria-hidden="true">
      <text x="50" y="11" textAnchor="middle">N</text>
      <circle cx="50" cy="63" r="28" /><circle cx="50" cy="63" r="20" />
      <path d="M50 23 56 57 90 63 56 69 50 103 44 69 10 63 44 57Z" />
      <path d="M50 23 50 63 44 57Z M90 63 50 63 56 69Z M50 103 50 63 44 69Z M10 63 50 63 44 57Z" className="compass-dark" />
      <circle cx="50" cy="63" r="3" />
    </svg>
    <svg className="map-route" aria-hidden="true">
      <defs><mask id={`map-route-mask-${interactive ? 'main' : 'lens'}`} maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%"><path d={route} pathLength="1" className="map-route-reveal" stroke="white" strokeWidth="10" /></mask></defs>
      <g mask={`url(#map-route-mask-${interactive ? 'main' : 'lens'})`}><path d={route} className="map-route-under" /><path d={route} className="map-route-ink" /></g>
    </svg>
    {STOPS.map((stop, index) => {
      const content = <><span className="map-cross" aria-hidden="true">×</span><strong>{stop.title}</strong><span className="map-stop-description">{stop.description}</span></>;
      const className = `map-stop map-stop-${index} ${active === index ? 'is-selected' : ''}`;
      return interactive
        ? <button key={stop.id} className={className} type="button" aria-pressed={active === index} aria-label={`Examine ${stop.title}: ${stop.description}`} onClick={() => onSelect?.(index)}>{content}</button>
        : <div key={stop.id} className={className}>{content}</div>;
    })}
    <span className="map-destination" aria-hidden="true">×</span>
    <p className="map-instruction">Explore the markers</p>
  </div>;
}

export function PrizesSection({ visualSlot }: { visualSlot: ReactNode }) {
  const gridRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);
  const enlargedRef = useRef<HTMLDivElement>(null);
  const visualRef = useRef<HTMLDivElement>(null);
  const moveToStop = useRef<(index: number) => void>(() => {});
  const [active, setActive] = useState(0);
  const [route, setRoute] = useState('');
  const [connector, setConnector] = useState('');

  useEffect(() => {
    const grid = gridRef.current, map = mapRef.current, lens = lensRef.current;
    const enlarged = enlargedRef.current, visual = visualRef.current;
    if (!grid || !map || !lens || !enlarged || !visual) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0, height = 0, left = 0, pageTop = 0, diameter = 116, lensCenter = 53;
    let points: Array<{ x: number; y: number }> = [];
    let frame = 0, hideTimer = 0, visible = true;
    const cancel = () => { cancelAnimationFrame(frame); window.clearTimeout(hideTimer); };
    const placeLens = (x: number, y: number) => {
      x = Math.max(diameter / 2 + 3, Math.min(width - diameter / 2 - 40, x));
      y = Math.max(diameter / 2 + 3, Math.min(height - diameter / 2 - 40, y));
      lens.style.transform = `translate3d(${x - diameter / 2}px,${y - diameter / 2}px,0)`;
      enlarged.style.transform = `translate(${lensCenter - x * 1.7}px,${lensCenter - y * 1.7}px) scale(1.7)`;
    };
    const measure = () => {
      const rect = map.getBoundingClientRect(), bounds = grid.getBoundingClientRect();
      width = rect.width; height = rect.height; left = rect.left; pageTop = rect.top + window.scrollY;
      diameter = lens.offsetWidth;
      lensCenter = (lens.querySelector('.map-lens-glass')?.clientWidth ?? diameter - 10) / 2;
      enlarged.style.width = `${width}px`; enlarged.style.height = `${height}px`;
      points = Array.from(map.querySelectorAll('.map-main-face .map-cross'), node => {
        const mark = node.getBoundingClientRect();
        return { x: mark.left + mark.width / 2 - rect.left, y: mark.top + mark.height / 2 - rect.top };
      });
      if (points.length !== 3) return;
      const compact = width < 500;
      const exit = { x: width * (compact ? .79 : .965), y: height * (compact ? .968 : .80) };
      const [a, b, c] = points;
      const destination = map.querySelector('.map-main-face .map-destination')!.getBoundingClientRect();
      const dx = destination.left + destination.width / 2 - rect.left;
      const dy = destination.top + destination.height / 2 - rect.top;
      setRoute(`M ${a.x} ${a.y} C ${a.x - width * .12} ${a.y + height * .15}, ${b.x - width * .18} ${b.y - height * .13}, ${b.x} ${b.y} S ${c.x + width * .35} ${c.y + height * .14}, ${c.x} ${c.y} C ${c.x + width * .08} ${c.y + height * .14}, ${dx - width * .15} ${dy + height * .06}, ${dx} ${dy} L ${exit.x} ${exit.y}`);
      const target = visual.querySelector('.prop-viewport')?.getBoundingClientRect() ?? visual.getBoundingClientRect();
      const sx = rect.left - bounds.left + exit.x, sy = rect.top - bounds.top + exit.y;
      const tx = target.left - bounds.left + target.width * .5, ty = target.top - bounds.top + target.height * .17;
      setConnector(compact || target.top > rect.bottom
        ? `M ${sx} ${sy} C ${sx} ${sy + 85}, ${tx} ${ty - 85}, ${tx} ${ty}`
        : `M ${sx} ${sy} C ${sx + 90} ${sy}, ${tx - 110} ${ty}, ${tx} ${ty}`);
    };
    const animate = (index?: number) => {
      cancel();
      if (motion.matches || !visible || points.length !== 3) return;
      const targets = index === undefined ? (width < 500 ? [points[0]] : points) : [points[index]];
      const focus = targets.map(p => ({ x: p.x, y: Math.min(height - 80, p.y + 44) }));
      const start = performance.now(), duration = index === undefined ? 2200 : 950;
      lens.classList.add('is-visible');
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration), travel = t * (focus.length - 1);
        const i = Math.min(focus.length - 1, Math.floor(travel)), next = focus[Math.min(i + 1, focus.length - 1)];
        const ease = (travel - i) ** 2 * (3 - 2 * (travel - i));
        placeLens(focus[i].x + (next.x - focus[i].x) * ease, focus[i].y + (next.y - focus[i].y) * ease);
        if (t < 1) frame = requestAnimationFrame(tick);
        else hideTimer = window.setTimeout(() => lens.classList.remove('is-visible'), 250);
      };
      frame = requestAnimationFrame(tick);
    };
    moveToStop.current = index => animate(index);
    const pointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || motion.matches) return;
      cancel();
      const x = Math.max(45, Math.min(width - 45, event.clientX - left));
      const y = Math.max(45, Math.min(height - 70, event.clientY - pageTop + window.scrollY));
      frame = requestAnimationFrame(() => { lens.classList.add('is-visible'); placeLens(x, y); });
    };
    const pointerLeave = () => { cancel(); lens.classList.remove('is-visible'); };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !map.classList.contains('map-discovered')) { map.classList.add('map-discovered'); grid.classList.add('map-revealed'); animate(); }
      else if (!visible) pointerLeave();
    }, { threshold: .55 });
    const resize = new ResizeObserver(measure); resize.observe(grid); resize.observe(map); resize.observe(visual);
    measure(); observer.observe(map);
    map.addEventListener('pointermove', pointerMove); map.addEventListener('pointerleave', pointerLeave);
    return () => { cancel(); observer.disconnect(); resize.disconnect(); map.removeEventListener('pointermove', pointerMove); map.removeEventListener('pointerleave', pointerLeave); moveToStop.current = () => {}; };
  }, []);

  const select = (index: number) => { setActive(index); moveToStop.current(index); };
  return <section id="prizes" className="section prizes-section treasure-section" aria-labelledby="prize-map-heading">
    <div ref={gridRef} className="section-grid treasure-layout">
      <svg className="map-model-wire" aria-hidden="true"><path d={connector} pathLength="1" /></svg>
      <div ref={mapRef} className="treasure-map" role="group" aria-label="Prize treasure map">
        <div className="map-main-face"><MapFace interactive active={active} route={route} onSelect={select} /></div>
        <div ref={lensRef} className="map-magnifier" aria-hidden="true">
          <div className="map-lens-glass"><div ref={enlargedRef} className="map-enlarged"><MapFace interactive={false} active={active} route={route} /></div></div>
          <span className="map-lens-handle" />
        </div>
      </div>
      <div ref={visualRef} className="section-visual treasure-visual">{visualSlot}</div>
    </div>
  </section>;
}
