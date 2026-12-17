import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as T from 'three';
import { materials } from './builders';
import { createOracleSculpture } from './OracleSculpture';

/**
 * Scaled-down real 3D Oracle Crystal & Armillary from WorkshopParts.ts,
 * accented in metallic silver & pearl white.
 */
export function OracleProp({ activeFaq }: { activeFaq: number }) {
  const hostRef = useRef<T.Group>(null);
  const pulseRef = useRef(0);
  const prevFaqRef = useRef(activeFaq);

  const oracle = useMemo(() => {
    const f = materials();
    const built = createOracleSculpture(f);
    built.root.scale.setScalar(0.55);
    return built;
  }, []);

  useEffect(() => {
    if (prevFaqRef.current !== activeFaq) {
      pulseRef.current = 1;
      prevFaqRef.current = activeFaq;
    }
  }, [activeFaq]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    host.add(oracle.root);
    return () => {
      host.remove(oracle.root);
    };
  }, [oracle]);

  useFrame((state, frameDelta) => {
    const delta = Math.min(frameDelta, .05);
    const t = state.clock.getElapsedTime();
    pulseRef.current = Math.max(0, pulseRef.current - delta * 1.8);

    oracle.plasma.uniforms.time.value = t;
    oracle.plasma.uniforms.pulse.value = pulseRef.current;
    oracle.core.rotation.y = t * 0.4;
    oracle.coreShell.rotation.y = -t * 0.25;

    oracle.rings.forEach((r, i) => {
      r.rotation.x += delta * (0.22 + i * 0.09);
      r.rotation.y += delta * (0.16 - i * 0.06);
    });

    if (hostRef.current) {
      hostRef.current.rotation.y = Math.sin(t * 0.25) * 0.1;
    }
  });

  return (
    <>
      <ambientLight intensity={0.25} />
      <directionalLight position={[4, 5, 5]} intensity={2.2} color="#edf1f6" />
      <directionalLight position={[-4, 2, 4]} intensity={1.2} color="#9ba5b3" />
      <pointLight position={[0, 1, 3]} intensity={2.0} color="#edf1f6" />
      <group ref={hostRef} position={[0, 0.15, 0]} />
    </>
  );
}
