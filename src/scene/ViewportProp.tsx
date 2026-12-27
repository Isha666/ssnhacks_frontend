import { deviceQuality } from './deviceQuality';
import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import './viewport-prop.css';
import { PropStatus, type PropState } from './PropStatus';

const LazyCanvasHost = lazy(() => import('./CanvasHost'));

/** No WebGL, or a crash inside the scene: keep the page and the still image. */
class SceneBoundary extends Component<
  { children: ReactNode; onError: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

interface ViewportPropProps {
  children: ReactNode;
  cameraPosition?: [number, number, number];
  fov?: number;
  className?: string;
  label: string;
  preload?: () => Promise<unknown>;
  /** Still image of the prop: shown while the model loads, and if it cannot. */
  poster?: string;
  /** On the first screen: its picture must not wait. */
  first?: boolean;
  posterOnMinimal?: boolean;
}

interface Slot {
  mount: (mounted: boolean) => void;
  entry?: IntersectionObserverEntry;
  mounted: boolean;
  timer: number;
  prepare?: () => Promise<unknown>;
  prepared: boolean;
}

const slots = new Map<HTMLElement, Slot>();
let observer: IntersectionObserver | undefined;
let lastScroll = 0;
let lastScrollTime = 0;
let fastScroll = false;
let settleTimer = 0;

function watchScroll() {
  const now = performance.now();
  const distance = Math.abs(window.scrollY - lastScroll);
  const elapsed = Math.max(1, now - lastScrollTime);
  lastScroll = window.scrollY;
  lastScrollTime = now;
  // Suppress scene construction during very fast navigation. Resume as soon as
  // scrolling settles; already mounted visible models keep their animations.
  const rapid = distance / elapsed > (window.innerWidth <= 680 ? 1.6 : 2.8);
  if (rapid) {
    fastScroll = true;
    for (const slot of slots.values()) {
      window.clearTimeout(slot.timer);
      slot.timer = 0;
    }
  }
  // Repeated fast events postpone construction. Slow events let the existing
  // timer finish, so easing into a section also resumes its visual.
  if (rapid || !settleTimer) {
    window.clearTimeout(settleTimer);
    settleTimer = window.setTimeout(() => {
      settleTimer = 0;
      fastScroll = false;
      updatePool();
    }, 140);
  }
}

/**
 * Reserve a small, shared pool of renderers. Prioritize props visible on screen;
 * wait briefly before constructing a distant scene so fast scrolls skip it.
 */
function updatePool() {
  const height = window.innerHeight;
  const phone = window.innerWidth <= 680;
  const candidates = [...slots.values()].filter(slot => slot.entry?.isIntersecting);
  // Read layout once per candidate on observer notifications, never every frame.
  const ranked = candidates.map(slot => {
    const rect = slot.entry!.target.getBoundingClientRect();
    const visible = Math.max(0, Math.min(height, rect.bottom) - Math.max(0, rect.top));
    const distance = Math.max(0, rect.top - height, -rect.bottom);
    // Give every still-visible mounted model priority over incoming models.
    const score = visible > 0 ? 10000 + (slot.mounted ? 10000 : 0) + visible : -distance;
    return { slot, score, visible, distance };
  }).sort((a, b) => b.score - a.score);
  const available = ranked.filter(item => item.visible > 0 || item.distance <= (phone ? 260 : 360));
  // Use the second phone slot only for a genuine handoff while a prop is visible.
  const capacity = phone && !available.some(item => item.visible > 0) ? 1 : 2;
  const selected = new Set(available.slice(0, capacity).map(item => item.slot));

  // Download the upcoming module before geometry construction is permitted.
  // Dynamic imports are cached and shared with the existing React.lazy loader.
  for (const item of ranked.slice(0, 2)) {
    const slot = item.slot;
    if (!slot.prepared && slot.prepare) {
      slot.prepared = true;
      void slot.prepare().catch(() => { slot.prepared = false; });
    }
  }

  for (const slot of slots.values()) {
    if (!selected.has(slot)) {
      window.clearTimeout(slot.timer);
      slot.timer = 0;
      if (slot.mounted) {
        slot.mounted = false;
        slot.mount(false);
      }
    }
  }
  if (fastScroll) return;
  for (const slot of selected) {
    if (slot.mounted || slot.timer) continue;
    slot.timer = window.setTimeout(() => {
      slot.timer = 0;
      slot.mounted = true;
      slot.mount(true);
    }, 55);
  }
}

function registerSlot(element: HTMLElement, mount: Slot['mount'], prepare?: Slot['prepare']) {
  if (!observer) {
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const slot = slots.get(entry.target as HTMLElement);
        if (slot) slot.entry = entry;
      }
      updatePool();
    }, { rootMargin: '360px 0px', threshold: [0, .08, .25, .6, 1] });
    lastScroll = window.scrollY;
    lastScrollTime = performance.now();
    window.addEventListener('scroll', watchScroll, { passive: true });
    window.addEventListener('resize', updatePool);
  }
  const slot: Slot = { mount, mounted: false, timer: 0, prepare, prepared: false };
  slots.set(element, slot);
  observer.observe(element);
  return () => {
    window.clearTimeout(slot.timer);
    observer?.unobserve(element);
    slots.delete(element);
    if (!slots.size) {
      observer?.disconnect();
      observer = undefined;
      window.removeEventListener('resize', updatePool);
      window.removeEventListener('scroll', watchScroll);
      window.clearTimeout(settleTimer);
      settleTimer = 0;
      fastScroll = false;
    } else updatePool();
  };
}

export function ViewportProp({
  children,
  cameraPosition = [0, 0.3, 5.2],
  fov = 36,
  className = '',
  label,
  preload,
  poster,
  first = false,
  posterOnMinimal = false,
}: ViewportPropProps) {
  const posterOnly = posterOnMinimal && !!poster && deviceQuality(navigator) === 'minimal';
  const hostRef = useRef<HTMLDivElement>(null);
  const [shouldMount, setShouldMount] = useState(false);
  const [inView, setInView] = useState(false);
  const [state, setState] = useState<PropState | 'loading'>('loading');
  const report = useCallback((next: PropState) => setState(next), []);
  const shown = useCallback(() => setState((s) => (s === 'failed' ? s : 'ready')), []);

  useEffect(() => {
    const el = hostRef.current;
    if (!el || posterOnly) return;
    const unregister = registerSlot(el, mounted => {
      setShouldMount(mounted);
      if (!mounted) setState('loading');
    }, preload);
    const activeObserver = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.01 },
    );
    activeObserver.observe(el);

    return () => {
      unregister();
      activeObserver.disconnect();
    };
  }, [posterOnly]);

  return (
    <div
      ref={hostRef}
      className={`prop-viewport ${className}`}
      role="img"
      aria-label={label}
      data-prop-state={posterOnly ? 'poster' : state}
    >
      {poster && (
        <img className="prop-poster" src={poster} alt="" loading={first ? 'eager' : 'lazy'} fetchPriority={first ? 'high' : 'auto'} decoding="async" />
      )}
      {shouldMount ? (
        <SceneBoundary onError={() => setState('failed')}>
          <Suspense fallback={<div className="prop-placeholder" />}>
            <LazyCanvasHost
              cameraPosition={cameraPosition}
              fov={fov}
              inView={inView}
              onShown={shown}
            >
              <PropStatus.Provider value={report}>{children}</PropStatus.Provider>
            </LazyCanvasHost>
          </Suspense>
        </SceneBoundary>
      ) : (
        <div className="prop-placeholder" />
      )}
    </div>
  );
}
