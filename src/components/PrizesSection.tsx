import { useEffect, useRef, useState, type ReactNode } from 'react';
import { EVENT_META } from '../content/event';
import { TreasureMapArtwork } from './TreasureMapArtwork';
import './PrizeMap.css';

const STOPS = [
  { id: 'cash', title: 'Cash awards', description: 'A total cash prize pool for the national finale.' },
  { id: 'innovation', title: 'Innovation & execution', description: 'Recognising outstanding innovation and technical execution.' },
  { id: 'potential', title: 'Business potential', description: 'Recognition for solutions with business potential.' },
];
const PAPER = 'M32 22Q85 8 146 22Q176 27 203 16Q226 15 248 23Q322 12 392 22Q417 26 443 17Q465 16 483 23Q558 12 629 23Q666 28 695 16Q717 16 741 24Q814 12 878 22Q917 28 951 17Q977 20 977 40Q969 78 981 116Q983 133 975 163Q970 189 983 218Q985 241 976 271Q969 294 982 319Q984 340 974 370Q967 395 983 426Q985 445 976 468Q970 490 982 515Q985 535 976 561Q968 588 983 616Q985 644 974 679Q966 701 947 699Q918 688 892 698Q864 708 839 698Q816 689 790 700Q765 709 736 699Q705 689 677 700Q648 710 618 701Q590 691 564 701Q537 712 504 703Q472 692 443 701Q416 710 391 701Q365 691 336 702Q309 710 281 700Q254 691 226 700Q197 710 168 701Q140 690 110 700Q81 706 49 699Q22 694 23 676Q31 648 21 623Q13 598 26 574Q33 550 22 524Q14 502 25 476Q32 450 20 424Q12 397 24 370Q31 346 21 321Q14 294 26 269Q34 244 23 217Q14 191 25 165Q33 140 23 115Q15 90 26 65Q30 46 32 22Z';

function MapFace({ interactive, active, route, onSelect }: {
  interactive: boolean; active: number; route: string; onSelect?: (index: number) => void;
}) {
  return <div className="treasure-map-face">
    <svg className="treasure-paper" viewBox="0 0 1000 720" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <clipPath id={`paper-clip-${interactive ? 'main' : 'lens'}`}><path d={PAPER} /></clipPath>
        <linearGradient id={`paper-color-${interactive ? 'main' : 'lens'}`} x2=".85" y2="1">
          <stop stopColor="#d6b77d" /><stop offset=".24" stopColor="#f0dfb6" /><stop offset=".51" stopColor="#e5c998" /><stop offset=".76" stopColor="#f1dfb6" /><stop offset="1" stopColor="#c49a5d" />
        </linearGradient>
        <radialGradient id={`paper-stain-${interactive ? 'main' : 'lens'}`}><stop stopColor="#82502d" stopOpacity=".24" /><stop offset="1" stopColor="#95633b" stopOpacity="0" /></radialGradient>
        <linearGradient id={`paper-curl-${interactive ? 'main' : 'lens'}`} x2=".8" y2="1"><stop stopColor="#6d4226" /><stop offset=".4" stopColor="#c99b58" /><stop offset=".72" stopColor="#f5d99c" /><stop offset="1" stopColor="#8a552f" /></linearGradient>
        <pattern id={`paper-fibers-${interactive ? 'main' : 'lens'}`} width="63" height="51" patternUnits="userSpaceOnUse">
          <g fill="#704323" opacity=".13"><circle cx="4" cy="8" r=".7" /><circle cx="22" cy="31" r=".5" /><circle cx="47" cy="13" r=".8" /><circle cx="36" cy="44" r=".6" /><circle cx="57" cy="37" r=".6" /></g>
          <path d="m10 24 3 .4m22-8 4-.7m15 28 3 .4m-39-7 2-.3" stroke="#87582c" strokeOpacity=".1" strokeWidth=".7" />
        </pattern>
      </defs>
      <g clipPath={`url(#paper-clip-${interactive ? 'main' : 'lens'})`}>
        <path d={PAPER} fill={`url(#paper-color-${interactive ? 'main' : 'lens'})`} />
        <path d={PAPER} fill="none" stroke="#8a542e" strokeOpacity=".44" strokeWidth="11" vectorEffect="non-scaling-stroke" />
        <path d={PAPER} fill={`url(#paper-fibers-${interactive ? 'main' : 'lens'})`} />
        <ellipse cx="44" cy="320" rx="150" ry="280" fill={`url(#paper-stain-${interactive ? 'main' : 'lens'})`} />
        <ellipse cx="923" cy="523" rx="190" ry="220" fill={`url(#paper-stain-${interactive ? 'main' : 'lens'})`} />
        <ellipse cx="450" cy="670" rx="330" ry="90" fill={`url(#paper-stain-${interactive ? 'main' : 'lens'})`} />
        <path d="M32 22Q79 9 111 19Q78 41 60 67Q34 80 23 65Z" fill={`url(#paper-curl-${interactive ? 'main' : 'lens'})`} />
        <path d="M109 21Q76 44 60 66" fill="none" stroke="#704523" strokeOpacity=".5" strokeWidth="1" />
      </g>
      <path d={PAPER} fill="none" stroke="#a57b45" strokeWidth="1.1" vectorEffect="non-scaling-stroke" />
    </svg>
    <TreasureMapArtwork />
    <header className="treasure-map-heading">
      <p>{EVENT_META.name} {EVENT_META.version}</p>
      <h2 id={interactive ? 'prize-map-heading' : undefined}>Prizes &amp;<br />recognition</h2>
      <p className="map-caption">For innovation, technical execution and business potential.</p>
    </header>
    <svg className="map-compass" viewBox="0 0 100 120" aria-hidden="true">
      <text x="50" y="11" textAnchor="middle">N</text>
      <circle cx="50" cy="63" r="28" /><circle cx="50" cy="63" r="20" />
      <path d="M50 23 56 57 90 63 56 69 50 103 44 69 10 63 44 57Z" />
      <path d="M50 23 50 63 44 57Z M90 63 50 63 56 69Z M50 103 50 63 44 69Z M10 63 50 63 44 57Z" className="compass-dark" />
      <circle cx="50" cy="63" r="3" />
      <text x="50" y="119" textAnchor="middle">S</text><text x="96" y="67" textAnchor="middle">E</text><text x="4" y="67" textAnchor="middle">W</text>
      {Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8; return <line key={i} x1={50 + Math.cos(a) * 23} y1={63 + Math.sin(a) * 23} x2={50 + Math.cos(a) * 27} y2={63 + Math.sin(a) * 27} />; })}
    </svg>
    {!interactive && <svg className="map-route" aria-hidden="true"><path d={route} className="map-route-under" /><path d={route} className="map-route-ink" /></svg>}
    {STOPS.map((stop, index) => {
      const content = <><span className="map-cross" aria-hidden="true">×</span><strong>{stop.title}</strong><span className="map-stop-description">{stop.description}</span></>;
      const className = `map-stop map-stop-${index} ${active === index ? 'is-selected' : ''}`;
      return interactive
        ? <button key={stop.id} className={className} type="button" aria-pressed={active === index} aria-label={`Examine ${stop.title}: ${stop.description}`} onClick={() => onSelect?.(index)}>{content}</button>
        : <div key={stop.id} className={className}>{content}</div>;
    })}
    <span className="map-destination" aria-hidden="true">×</span>
    <p className="map-instruction">Follow the trail</p>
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
      x = Math.max(diameter / 2 + 3, Math.min(width - diameter / 2 - 3, x));
      y = Math.max(diameter / 2 + 3, Math.min(height - diameter / 2 - 3, y));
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
      const compact = window.innerWidth <= 1120;
      const exit = { x: width * (compact ? .79 : .965), y: height * (compact ? .968 : .80) };
      const [a, b, c] = points;
      const destination = map.querySelector('.map-main-face .map-destination')!.getBoundingClientRect();
      const dx = destination.left + destination.width / 2 - rect.left;
      const dy = destination.top + destination.height / 2 - rect.top;
      const stops = [...map.querySelectorAll('.map-main-face .map-stop')].map(node => node.getBoundingClientRect());
      const desktopPath = (ox = 0, oy = 0) => {
        const rightLane = width * .965 + ox;
        const leftLane = width * .055 + ox;
        const middleLane = (stops[0].right + stops[1].left) / 2 - rect.left + ox;
        const bottomLane = Math.min(height - 22, stops[2].bottom - rect.top + 20) + oy;
        return `M ${a.x + ox} ${a.y + oy}
          C ${a.x + ox + 24} ${a.y + oy - 15}, ${rightLane} ${a.y + oy - 15}, ${rightLane} ${a.y + oy + 16}
          L ${rightLane} ${b.y + oy - 15}
          Q ${rightLane} ${b.y + oy} ${b.x + ox} ${b.y + oy}
          Q ${middleLane} ${b.y + oy} ${middleLane} ${b.y + oy + 16}
          L ${middleLane} ${c.y + oy - 16}
          Q ${middleLane} ${c.y + oy} ${c.x + ox} ${c.y + oy}
          C ${c.x + ox - 24} ${c.y + oy - 15}, ${leftLane} ${c.y + oy - 15}, ${leftLane} ${c.y + oy + 16}
          L ${leftLane} ${bottomLane - 12}
          Q ${leftLane} ${bottomLane} ${leftLane + 12} ${bottomLane}
          L ${rightLane - 12} ${bottomLane}
          Q ${rightLane} ${bottomLane} ${rightLane} ${bottomLane - 12}
          L ${rightLane} ${dy + oy}
          L ${dx + ox} ${dy + oy}
          L ${exit.x + ox} ${exit.y + oy}`;
      };
      const path = (ox = 0, oy = 0) => {
        if (!compact) return desktopPath(ox, oy);
        const leftLane = width * .06 + ox;
        const rightLane = width * .94 + ox;
        const ax = a.x + ox, ay = a.y + oy;
        const bx = b.x + ox, by = b.y + oy;
        const cx = c.x + ox, cy = c.y + oy;
        // Cross each stop above its copy; travel in the outside gutters beside it.
        return `M ${ax} ${ay}
          C ${ax + 25} ${ay - 15}, ${rightLane} ${ay - 15}, ${rightLane} ${ay + 15}
          L ${rightLane} ${by - 18}
          Q ${rightLane} ${by} ${bx} ${by}
          C ${bx - 25} ${by - 16}, ${leftLane} ${by - 16}, ${leftLane} ${by + 15}
          L ${leftLane} ${cy - 18}
          Q ${leftLane} ${cy} ${cx} ${cy}
          C ${cx + 25} ${cy - 15}, ${rightLane} ${cy - 15}, ${rightLane} ${cy + 15}
          L ${rightLane} ${dy + oy - 15}
          Q ${rightLane} ${dy + oy} ${dx + ox} ${dy + oy}
          L ${exit.x + ox} ${exit.y + oy}`;
      };
      if (compact) {
        points.forEach((point, index) => {
          map.style.setProperty(`--map-art-${index}-y`, `${point.y + 24}px`);
          enlarged.style.setProperty(`--map-art-${index}-y`, `${point.y + 24}px`);
        });
      }
      setRoute(path());
      const target = visual.querySelector('.prop-viewport')?.getBoundingClientRect() ?? visual.getBoundingClientRect();
      const sx = rect.left - bounds.left + exit.x, sy = rect.top - bounds.top + exit.y;
      const tx = target.left - bounds.left + target.width * .5, ty = target.top - bounds.top + target.height * .17;
      const prefix = path(rect.left - bounds.left, rect.top - bounds.top);
      setConnector(prefix + (compact || target.top > rect.bottom
        ? ` C ${sx} ${sy + 85}, ${tx} ${ty - 85}, ${tx} ${ty}`
        : ` C ${sx + 90} ${sy}, ${tx - 110} ${ty}, ${tx} ${ty}`));
    };
    const animate = (index?: number) => {
      cancel();
      if (motion.matches || !visible || points.length !== 3) return;
      const targets = index === undefined ? points : [points[index]];
      const focus = targets.map(p => ({ x: p.x, y: Math.min(height - 80, p.y + 44) }));
      const start = performance.now(), duration = index === undefined ? 3000 : 1500;
      lens.classList.add('is-visible');
      const tick = (now: number) => {
        const t = Math.max(0, Math.min(1, (now - start) / duration)), travel = t * (focus.length - 1);
        const i = Math.min(focus.length - 1, Math.floor(travel)), next = focus[Math.min(i + 1, focus.length - 1)];
        const ease = (travel - i) ** 2 * (3 - 2 * (travel - i));
        placeLens(focus[i].x + (next.x - focus[i].x) * ease, focus[i].y + (next.y - focus[i].y) * ease);
        if (t < 1) frame = requestAnimationFrame(tick);
        else hideTimer = window.setTimeout(() => lens.classList.remove('is-visible'), 250);
      };
      frame = requestAnimationFrame(tick);
    };
    moveToStop.current = index => animate(index);
    let touching = false;
    const pointerMove = (event: PointerEvent) => {
      if ((event.pointerType !== 'mouse' && !touching) || motion.matches) return;
      cancel();
      const x = Math.max(45, Math.min(width - 45, event.clientX - left));
      const y = Math.max(45, Math.min(height - 70, event.clientY - pageTop + window.scrollY));
      frame = requestAnimationFrame(() => { lens.classList.add('is-visible'); placeLens(x, y); });
    };
    const hide = () => { cancel(); lens.classList.remove('is-visible'); };
    const pointerLeave = (event: PointerEvent) => { if (event.pointerType === 'mouse') hide(); };
    const pointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' || motion.matches || !visible) return;
      touching = true;
      cancel();
      const rect = map.getBoundingClientRect();
      lens.classList.add('is-visible');
      placeLens(event.clientX - rect.left, event.clientY - rect.top);
      hideTimer = window.setTimeout(hide, 1800);
    };
    const pointerEnd = () => {
      touching = false;
      window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(hide, 1000);
    };
    const followScroll = () => {
      if (!touching || !visible || motion.matches) return;
      // The map moves beneath the finger during native scrolling. Keep the
      // lens over the same screen point without blocking the browser gesture.
      lens.classList.add('is-visible');
      const rect = map.getBoundingClientRect();
      const lensRect = lens.getBoundingClientRect();
      placeLens(lensRect.left + diameter / 2 - rect.left, lastTouchY - rect.top);
    };
    let lastTouchY = 0;
    const rememberTouch = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') lastTouchY = event.clientY;
    };
    const touchMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (!touch || !touching || motion.matches) return;
      lastTouchY = touch.clientY;
      cancel();
      const rect = map.getBoundingClientRect();
      lens.classList.add('is-visible');
      placeLens(touch.clientX - rect.left, touch.clientY - rect.top);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !map.classList.contains('map-discovered')) { map.classList.add('map-discovered'); grid.classList.add('map-revealed'); animate(); }
      else if (!visible) hide();
    }, { threshold: .55 });
    const resize = new ResizeObserver(measure); resize.observe(grid); resize.observe(map); resize.observe(visual);
    measure(); observer.observe(map);
    map.addEventListener('pointermove', rememberTouch, { passive: true });
    map.addEventListener('pointerdown', rememberTouch, { passive: true });
    map.addEventListener('touchmove', touchMove, { passive: true });
    window.addEventListener('scroll', followScroll, { passive: true });
    window.addEventListener('pointerup', pointerEnd);
    window.addEventListener('touchend', pointerEnd, { passive: true });
    map.addEventListener('pointermove', pointerMove); map.addEventListener('pointerleave', pointerLeave); map.addEventListener('pointerdown', pointerDown);
    return () => { map.removeEventListener('touchmove', touchMove); map.removeEventListener('pointermove', rememberTouch); map.removeEventListener('pointerdown', rememberTouch); window.removeEventListener('scroll', followScroll); window.removeEventListener('pointerup', pointerEnd); window.removeEventListener('touchend', pointerEnd); cancel(); observer.disconnect(); resize.disconnect(); map.removeEventListener('pointermove', pointerMove); map.removeEventListener('pointerleave', pointerLeave); map.removeEventListener('pointerdown', pointerDown); moveToStop.current = () => {}; };
  }, []);

  const select = (index: number) => { setActive(index); moveToStop.current(index); };
  return <section id="prizes" className="section prizes-section treasure-section" aria-labelledby="prize-map-heading">
    <div ref={gridRef} className="section-grid treasure-layout">
      <svg className="map-model-wire" aria-hidden="true">
        <defs><mask id="prize-trail-reveal" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%"><path d={connector} pathLength="1" className="map-trail-reveal" fill="none" stroke="white" strokeWidth="10" /></mask></defs>
        <g mask="url(#prize-trail-reveal)"><path d={connector} className="map-route-under" /><path d={connector} className="map-route-ink" /></g>
      </svg>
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
