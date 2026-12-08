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
 * Lazy-loads both the R3F Canvas runtime and each section's 3D prop only when
 * approaching the viewport, keeping the initial JS bundle free of Three.js.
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

    const mountObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShouldMount(true);
        }
      },
      { rootMargin: '240px 0px' },
    );

    const activeObserver = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
      },
      { threshold: 0.05 },
    );

    mountObserver.observe(el);
    activeObserver.observe(el);

    return () => {
      mountObserver.disconnect();
      activeObserver.disconnect();
    };
  }, []);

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
