import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as T from 'three';
import modelUrl from '../assets/models/oracle.glb?url';
import { preloadModel } from './models/loadModel';
import { createOracle } from './models/oracle';
import { Fit } from './Fit';
import { KeyLight } from './models/KeyLight';
import { prefersReducedMotion, useProp } from './models/useProp';

// This module is fetched when the section comes near, so fetch its model too.
void preloadModel(modelUrl);

/**
 * The Oracle: a cut crystal in three gimbal rings. Opening a question swings
 * the rings to a new bearing and lights the stone.
 */
export function OracleProp({ activeFaq }: { activeFaq: number }) {
  const hostRef = useRef<T.Group>(null);
  const oracle = useProp(modelUrl, createOracle, hostRef);
  const seenFaq = useRef(activeFaq);
  const time = useRef(0);

  useEffect(() => {
    if (!oracle) return;
    const step = Math.max(0, activeFaq);
    const still = prefersReducedMotion();
    oracle.setPose(
      { outer: -0.38 + step * 0.9, mid: 0.65 - step * 0.7, inner: -0.5 + step * 1.1 },
      still,
    );
    oracle.setSpin(still ? 0 : 0.35);
    if (seenFaq.current !== activeFaq && !still) oracle.pulse(1);
    seenFaq.current = activeFaq;
  }, [oracle, activeFaq]);

  useFrame((_, delta) => {
    if (!oracle || prefersReducedMotion()) return;
    const dt = Math.min(delta, 0.05);
    time.current += dt;
    oracle.update(dt);
    if (hostRef.current) hostRef.current.rotation.y = Math.sin(time.current * 0.25) * 0.16;
  });

  return (
    <>
      <ambientLight intensity={0.25} />
      <KeyLight position={[3.5, 5.5, 4.5]} intensity={2.4} color="#edf1f6" />
      <directionalLight position={[-4, 2, 4]} intensity={1.0} color="#9ba5b3" />
      <Fit width={2.5}>
        <group ref={hostRef} position={[0, -1.33, 0]} scale={0.55} />
      </Fit>
    </>
  );
}
