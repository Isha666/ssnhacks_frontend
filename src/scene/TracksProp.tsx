import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as T from 'three';
import { materials } from './builders';
import { createTracks, updateTracks } from './Tracks';

interface TracksPropProps {
  activeIndex: number;
}

/**
 * Scaled-down real 3D 5-Capsule Laboratory Gallery from the original site.
 * Illuminates and slides forward whichever track is selected in the 2D grid.
 */
export function TracksProp({ activeIndex }: TracksPropProps) {
  const hostRef = useRef<T.Group>(null);
  const reducedMotion = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  const tracks = useMemo(() => {
    const f = materials();
    const built = createTracks(f);
    built.root.scale.setScalar(0.42);
    return built;
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    host.add(tracks.root);
    return () => {
      host.remove(tracks.root);
    };
  }, [tracks]);

  useFrame((state, frameDelta) => {
    const delta = Math.min(frameDelta, .05);
    const t = state.clock.getElapsedTime();
    updateTracks(tracks, activeIndex, t, delta, reducedMotion);
    if (hostRef.current) {
      hostRef.current.rotation.y = Math.sin(t * 0.28) * 0.08;
    }
  });

  return (
    <>
      <ambientLight intensity={0.25} />
      <directionalLight position={[3, 5, 6]} intensity={1.9} color="#8aefdf" />
      <directionalLight position={[-4, 2, 4]} intensity={1.2} color="#b899ff" />
      <pointLight position={[0, 0.5, 4]} intensity={2.2} color="#42c9dc" />
      <group ref={hostRef} position={[0, 0.05, 0]} />
    </>
  );
}
