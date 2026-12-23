import { useEffect, type ReactNode } from 'react';
import { useThree } from '@react-three/fiber';

/**
 * Shrinks a prop that is `width` units wide so a narrow phone canvas never crops it.
 * The still image is cut to the same width, so it shrinks at the same point.
 */
export function Fit({ width, children }: { width: number; children: ReactNode }) {
  const visible = useThree((s) => s.viewport.width);
  const canvas = useThree((s) => s.gl.domElement);
  useEffect(() => {
    canvas.dataset.fit = (width / visible).toFixed(4);
  }, [canvas, width, visible]);
  return <group scale={Math.min(1, visible / width)}>{children}</group>;
}
