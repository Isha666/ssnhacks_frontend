import { Suspense, useEffect, useState, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import { SceneRealism } from './SceneRealism';

interface CanvasHostProps {
  children: ReactNode;
  cameraPosition: [number, number, number];
  fov: number;
  inView: boolean;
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
      dpr={lowPower ? 1 : [1, 1.35]}
      frameloop={inView && !reducedMotion ? 'always' : 'demand'}
      camera={{ position: cameraPosition, fov }}
      gl={{ alpha: true, antialias: true, powerPreference: 'default' }}
    >
      <Suspense fallback={null}>
        <SceneRealism />
        {children}
      </Suspense>
    </Canvas>
  );
}
