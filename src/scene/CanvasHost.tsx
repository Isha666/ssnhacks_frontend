import { Suspense, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';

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
  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop={inView ? 'always' : 'demand'}
      camera={{ position: cameraPosition, fov }}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
    >
      <Suspense fallback={null}>{children}</Suspense>
    </Canvas>
  );
}
