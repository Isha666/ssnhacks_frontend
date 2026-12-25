import { useContext, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { useThree } from '@react-three/fiber';
import type * as T from 'three';
import { loadModel } from './loadModel';
import { PropStatus } from '../PropStatus';
import { freeLater } from '../untilReady';

interface Controller {
  root: T.Object3D;
  dispose(): void;
}

/**
 * Loads a bundled .glb, wraps it in its controller and puts it in `host`.
 * While it loads, and if it fails, the viewport keeps showing the still image.
 */
export function useProp<C extends Controller>(
  url: string,
  create: (model: T.Object3D) => C,
  host: RefObject<T.Group | null>,
) {
  const report = useContext(PropStatus);
  const invalidate = useThree((s) => s.invalidate);
  const scene = useThree((s) => s.scene);
  const [controller, setController] = useState<C | null>(null);
  const make = useRef(create);

  // Frames are drawn on demand. With reduced motion nothing else asks for one,
  // so a new answer, step or receipt has to.
  useEffect(() => invalidate());

  // Hold the first draw until the model is in the scene and posed.
  useLayoutEffect(() => {
    scene.userData.modelPending = true;
  }, [scene]);
  useEffect(() => {
    if (!controller) return;
    scene.userData.modelPending = false;
    invalidate();
  }, [controller, scene, invalidate]);

  useEffect(() => {
    let live = true;
    let built: C | null = null;
    loadModel(url)
      .then((model) => {
        if (!live) return;
        built = make.current(model);
        host.current?.add(built.root);
        setController(built);
      })
      .catch((error: unknown) => {
        console.error(`3D prop failed to load (${url})`, error);
        if (live) report('failed');
      });
    return () => {
      live = false;
      const old = built;
      if (old) freeLater(scene, () => old.dispose());
      setController(null);
    };
  }, [url, host, report, scene]);

  return controller;
}

export const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
