import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { SceneRealism } from './SceneRealism';

interface CanvasHostProps {
  children: ReactNode;
  cameraPosition: [number, number, number];
  fov: number;
  inView: boolean;
}

function RenderFrames({ active, lowPower }: { active: boolean; lowPower: boolean }) {
  const invalidate = useThree((state) => state.invalidate);
  useFrame((state, delta) => {
    // Resume the animation clock without jumping across time spent scrolling.
    state.clock.elapsedTime -= Math.max(0, delta - .05);
  }, -100);
  useEffect(() => {
    if (!active) return;
    let frame = 0;
    let lastDraw = -Infinity;
    const draw = (time: number) => {
      if (time - lastDraw >= (lowPower ? 32 : 21)) {
        lastDraw = time;
        invalidate();
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [active, lowPower, invalidate]);
  return null;
}

export default function CanvasHost({
  children,
  cameraPosition,
  fov,
  inView,
}: CanvasHostProps) {
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const [scrolling, setScrolling] = useState(false);
  const scrollingRef = useRef(false);
  useEffect(() => {
    let timer = 0;
    const onScroll = () => {
      if (!scrollingRef.current) {
        scrollingRef.current = true;
        setScrolling(true);
      }
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        scrollingRef.current = false;
        setScrolling(false);
      }, 140);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.clearTimeout(timer);
    };
  }, []);
  const lowPower = navigator.hardwareConcurrency <= 4 || window.matchMedia('(pointer: coarse)').matches;

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  return (
    <Canvas
      dpr={lowPower ? 1 : [1, 1.35]}
      frameloop="demand"
      camera={{ position: cameraPosition, fov }}
      gl={{ alpha: true, antialias: true, powerPreference: 'default' }}
    >
      <Suspense fallback={null}>
        <RenderFrames active={inView && !reducedMotion && !scrolling} lowPower={lowPower} />
        <SceneRealism />
        {children}
      </Suspense>
    </Canvas>
  );
}
