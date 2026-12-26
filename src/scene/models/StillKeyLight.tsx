import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type * as T from 'three';

/**
 * Key light whose shadow is drawn only when asked: `moving()` returns true while
 * the shadow has to follow something. A shadow map drawn every frame would cost
 * a second pass over the whole model.
 */
export function StillKeyLight({
  position,
  intensity,
  color,
  size,
  ready,
  moving,
}: {
  position: [number, number, number];
  intensity: number;
  color: T.ColorRepresentation;
  /** Half width and half height the shadow has to cover. */
  size: [number, number];
  ready: unknown;
  moving?: () => boolean;
}) {
  const light = useRef<T.DirectionalLight>(null);
  const view = useThree((s) => s.viewport.width);
  const scene = useThree((s) => s.scene);
  const left = useRef(0);

  useEffect(() => {
    if (light.current) light.current.shadow.autoUpdate = false;
    left.current = 3;
  }, [ready, view]);

  useFrame(() => {
    const shadow = light.current?.shadow;
    if (!shadow) return;
    if (moving?.() || scene.userData.turned) left.current = 2;
    if (left.current > 0) {
      left.current--;
      shadow.needsUpdate = true;
    }
  });

  return (
    <directionalLight
      ref={light}
      position={position}
      intensity={intensity}
      color={color}
      castShadow
      shadow-mapSize={[1024, 1024]}
      shadow-radius={4}
      shadow-bias={-0.0004}
      shadow-normalBias={0.012}
      shadow-camera-left={-size[0]}
      shadow-camera-right={size[0]}
      shadow-camera-top={size[1]}
      shadow-camera-bottom={-size[1]}
      shadow-camera-near={1}
      shadow-camera-far={16}
    />
  );
}
