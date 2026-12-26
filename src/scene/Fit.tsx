import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type * as T from 'three';
import { createHand, followPointer } from './hand';
import { prefersReducedMotion } from './models/useProp';

/**
 * Shrinks a prop that is `width` units wide so a narrow phone canvas never crops it.
 * The still image is cut to the same width, so it shrinks at the same point.
 * With a mouse the prop can be turned by hand, unless it answers the hand itself (`turns`).
 */
export function Fit({ width, turns = true, children }: { width: number; turns?: boolean; children: ReactNode }) {
  const visible = useThree((s) => s.viewport.width);
  const canvas = useThree((s) => s.gl.domElement);
  useEffect(() => {
    canvas.dataset.fit = (width / visible).toFixed(4);
  }, [canvas, width, visible]);
  const table = useRef<T.Group>(null);
  const hand = useMemo(createHand, []);
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const area = canvas.closest<HTMLElement>('.prop-viewport');
    if (!area || !turns) return;
    const still = prefersReducedMotion();
    return followPointer(area, {
      grab: hand.grab,
      drag(dx, dy) {
        hand.drag(dx, dy);
        invalidate();
      },
      release() {
        if (still) hand.settle();
        else hand.release();
        invalidate();
      },
      hover: still ? undefined : hand.hover,
    });
  }, [canvas, turns, hand, invalidate]);
  useFrame((_, delta) => {
    if (!table.current || !scene.userData.shown) return;
    hand.step(Math.min(delta, 0.05));
    table.current.rotation.set(hand.pitch, hand.yaw, 0);
    // The key light draws its shadow only when something under it moved.
    scene.userData.turned = hand.moving;
  });
  return (
    <group ref={table} scale={Math.min(1, visible / width)}>
      {children}
    </group>
  );
}
