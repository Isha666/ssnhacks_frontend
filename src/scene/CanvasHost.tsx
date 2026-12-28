import { Suspense, useEffect, useState, type ReactNode } from 'react';
import type { WebGLRenderer } from 'three';
import { advance, Canvas, useThree } from '@react-three/fiber';
import { LEVELS, onFrame } from './frameLoop';
import { disposeTree } from './models/loadModel';
import { Surface } from './sharedRenderer';
import { pixelRatio } from './sharpness';
import { freeLater } from './untilReady';
import { SceneRealism } from './SceneRealism';

interface CanvasHostProps {
  children: ReactNode;
  cameraPosition: [number, number, number];
  fov: number;
  inView: boolean;
  /** The prop is drawn and ready to replace its still image. */
  onShown: () => void;
}

/** Draws on the page's shared clock, only while the prop is on screen. */
function PageClock({ active }: { active: boolean }) {
  const get = useThree((state) => state.get);
  useEffect(() => {
    if (!active) return;
    let previous = -Infinity;
    return onFrame(({ now, level, scrolling }) => {
      const { propGap, prop } = LEVELS[level];
      // The native scroll compositor has priority during a phone gesture.
      const gap = scrolling && window.innerWidth <= 680 ? Math.max(propGap, 32) : propGap;
      if (now - previous < gap - 1) return;
      previous = now;
      const state = get();
      (state.gl as unknown as Surface).scale = prop;
      advance(now, false, state);
    }, 3);
  }, [active, get]);
  return null;
}

/** The renderer outlives the prop, so give back what this scene uploaded. */
function CleanUp() {
  const scene = useThree((state) => state.scene);
  useEffect(() => () => freeLater(scene, () => disposeTree(scene)), [scene]);
  return null;
}

export default function CanvasHost({
  children,
  cameraPosition,
  fov,
  inView,
  onShown,
}: CanvasHostProps) {
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  return (
    <Canvas
      shadows="percentage"
      dpr={pixelRatio(window.devicePixelRatio)}
      frameloop="demand"
      camera={{ position: cameraPosition, fov }}
      gl={({ canvas }) => new Surface(canvas as HTMLCanvasElement) as unknown as WebGLRenderer}
    >
      <Suspense fallback={null}>
        <CleanUp />
        <PageClock active={inView && !reducedMotion} />
        <SceneRealism onShown={onShown} />
        {children}
      </Suspense>
    </Canvas>
  );
}
