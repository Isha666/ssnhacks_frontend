import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as T from 'three';
import { materials } from './builders';
import { createAboutEngine } from './AboutEngine';

/**
 * Scaled-down real 3D Helix, Chandelier Crown & Glass City Globe from builders.ts.
 */
export function AboutProp() {
  const hostRef = useRef<T.Group>(null);

  const engine = useMemo(() => {
    const f = materials();
    const built = createAboutEngine(f);
    built.root.scale.setScalar(0.38);
    return built;
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    host.add(engine.root);
    return () => {
      host.remove(engine.root);
    };
  }, [engine]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    engine.spiral.rotation.y = t * 0.28;
    engine.city.rotation.y = -t * 0.14;
    if (hostRef.current) {
      hostRef.current.position.y = Math.sin(t * 0.8) * 0.06 - 0.15;
    }
  });

  return (
    <>
      <ambientLight intensity={0.85} />
      <directionalLight position={[4, 6, 5]} intensity={2.2} color="#d3bdf9" />
      <directionalLight position={[-4, 2, 4]} intensity={1.2} color="#a58ae2" />
      <pointLight position={[0, 1, 3]} intensity={2.0} color="#d3bdf9" />
      <group ref={hostRef} position={[0, -0.15, 0]} />
    </>
  );
}
