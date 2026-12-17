import { Suspense, useEffect, useState, type ReactNode } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { SceneRealism } from './SceneRealism';

interface CanvasHostProps {
  children: ReactNode;
  cameraPosition: [number, number, number];
  fov: number;
  inView: boolean;
}

function ContinuousFrames({ active, lowPower }: { active: boolean; lowPower: boolean }) {
  const invalidate = useThree(state => state.invalidate);
  useEffect(() => {
    if (!active) return;
    let frame = 0;
    let previous = -Infinity;
    const render = (time: number) => {
      if (time - previous >= (lowPower ? 40 : 32)) {
        previous = time;
        invalidate();
      }
      frame = requestAnimationFrame(render);
    };
    frame = requestAnimationFrame(render);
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
  const lowPower = navigator.hardwareConcurrency <= 4 || window.matchMedia('(pointer: coarse)').matches;

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  return (
    <Canvas
      dpr={lowPower ? 1 : [1, 1.1]}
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
