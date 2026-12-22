import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as T from 'three';
import { materials } from './builders';
import { createSignalBeacon } from './SignalBeacon';

/**
 * Scaled-down real 3D Infinity Signal Beacon from WorkshopParts.ts in electric blue.
 */
export function SignalProp() {
  const hostRef = useRef<T.Group>(null);

  const beacon = useMemo(() => {
    const f = materials();
    const built = createSignalBeacon(f);
    built.root.scale.setScalar(0.45);
    return built;
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    host.add(beacon.root);
    return () => {
      host.remove(beacon.root);
    };
  }, [beacon]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    beacon.signalMat.uniforms.time.value = t;
    beacon.waves.uniforms.time.value = t;
    if (hostRef.current) {
      hostRef.current.rotation.y = Math.sin(t * 0.35) * 0.16;
    }
  });

  return (
    <>
      <ambientLight intensity={0.25} />
      <directionalLight position={[4, 5, 5]} intensity={2.2} color="#a5b4fc" />
      <directionalLight position={[-4, 2, 4]} intensity={1.2} color="#6366f1" />
      <pointLight position={[0, 1.4, 3]} intensity={2.2} color="#6366f1" />
      <group ref={hostRef} position={[0, -0.15, 0]} />
    </>
  );
}
