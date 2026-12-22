import { Suspense, useEffect, useState, type ReactNode } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { SceneRealism } from './SceneRealism';

interface CanvasHostProps {
  children: ReactNode;
  cameraPosition: [number, number, number];
  fov: number;
  inView: boolean;
  detailDpr?: number;
}

function ContinuousFrames({ active, lowPower }: { active: boolean; lowPower: boolean }) {
  const invalidate = useThree(state => state.invalidate);
  useEffect(() => {
    if (!active) return;
    let frame = 0;
    let previous = -Infinity;
    const render = (time: number) => {
      if (document.hidden) return;
      if (time - previous >= (lowPower ? 40 : 32)) {
        previous = time;
        invalidate();
      }
      frame = requestAnimationFrame(render);
    };
    const resume = () => {
      cancelAnimationFrame(frame);
      if (!document.hidden) frame = requestAnimationFrame(render);
    };
    document.addEventListener('visibilitychange', resume);
    resume();
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', resume);
    };
  }, [active, lowPower, invalidate]);
  return null;
}

export default function CanvasHost({
  children,
  cameraPosition,
  fov,
  inView,
  detailDpr,
}: CanvasHostProps) {
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const lowPower = navigator.hardwareConcurrency <= 4 || window.matchMedia('(pointer: coarse)').matches;

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  return (
    <Canvas
      shadows="percentage"
      dpr={detailDpr ?? (lowPower ? 1 : [1, 1.1])}
      frameloop="demand"
      camera={{ position: cameraPosition, fov }}
      gl={{ alpha: true, antialias: true, powerPreference: 'default' }}
    >
      <Suspense fallback={null}>
        <ContinuousFrames active={inView && !reducedMotion} lowPower={lowPower} />
        <SceneRealism />
        {children}
      </Suspense>
    </Canvas>
  );
}
