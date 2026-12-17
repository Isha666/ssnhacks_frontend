import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';

const LazyCanvasHost = lazy(() => import('./CanvasHost'));

interface ViewportPropProps {
  children: ReactNode;
  cameraPosition?: [number, number, number];
  fov?: number;
  className?: string;
  label: string;
}

/**
 * Lazy-loads each section's 3D CanvasHost ahead of entering the viewport and
 * unmounts distant off-screen props so at most 2-3 WebGL contexts exist at once.
 */
export function ViewportProp({
  children,
  cameraPosition = [0, 0.3, 5.2],
  fov = 36,
  className = '',
  label,
}: ViewportPropProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [shouldMount, setShouldMount] = useState(false);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    let releaseTimer = 0;
    const poolObserver = new IntersectionObserver(
      ([entry]) => {
        window.clearTimeout(releaseTimer);
        if (entry.isIntersecting) {
          setShouldMount(true);
        } else if (className !== 'hero-chandelier') {
          releaseTimer = window.setTimeout(() => setShouldMount(false), 1200);
        }
      },
      { rootMargin: '450px 0px' },
    );

    const activeObserver = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
      },
      { threshold: 0.01 },
    );

    poolObserver.observe(el);
    activeObserver.observe(el);

    return () => {
      window.clearTimeout(releaseTimer);
      poolObserver.disconnect();
      activeObserver.disconnect();
    };
  }, [className]);

  return (
    <div
      ref={hostRef}
      className={`prop-viewport ${className}`}
      role="img"
      aria-label={label}
    >
      {shouldMount ? (
        <Suspense fallback={<div className="prop-placeholder" />}>
          <LazyCanvasHost
            cameraPosition={cameraPosition}
            fov={fov}
            inView={inView}
          >
            {children}
          </LazyCanvasHost>
        </Suspense>
      ) : (
        <div className="prop-placeholder" />
      )}
    </div>
  );
}
