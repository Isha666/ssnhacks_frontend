import type { ReactNode } from 'react';
import { useThree } from '@react-three/fiber';

/** Shrinks a prop that is `width` units wide so a narrow phone canvas never crops it. */
export function Fit({ width, children }: { width: number; children: ReactNode }) {
  const visible = useThree((s) => s.viewport.width);
  return <group scale={Math.min(1, visible / width)}>{children}</group>;
}
