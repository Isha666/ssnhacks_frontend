import { useEffect, useRef } from 'react';
import type * as T from 'three';
import modelUrl from '../assets/models/oracle.glb?url';
import { preloadModel } from './models/loadModel';
import { createOracle } from './models/oracle';
import { Fit } from './Fit';
import { KeyLight } from './models/KeyLight';
import { prefersReducedMotion, useProp } from './models/useProp';
import { usePropFrame } from './propClock';

// This module is fetched when the section comes near, so fetch its model too.
void preloadModel(modelUrl);

/**
 * The Oracle: a cut crystal in three gimbal rings that never stop turning.
 * A question opened or closed gives them a push and lights the stone.
 */
export function OracleProp({ activeFaq }: { activeFaq: number }) {
  const hostRef = useRef<T.Group>(null);
  const oracle = useProp(modelUrl, createOracle, hostRef);
  const seenFaq = useRef(activeFaq);

  useEffect(() => {
    if (!oracle) return;
    if (seenFaq.current !== activeFaq && !prefersReducedMotion()) oracle.pulse(1);
    seenFaq.current = activeFaq;
  }, [oracle, activeFaq]);

  usePropFrame((dt) => {
    if (!oracle || prefersReducedMotion()) return;
    oracle.update(dt);
  });

  return (
    <>
      <ambientLight intensity={0.25} />
      <KeyLight position={[3.5, 5.5, 4.5]} intensity={2.4} color="#edf1f6" />
      <directionalLight position={[-4, 2, 4]} intensity={1.0} color="#9ba5b3" />
      <Fit width={2.5}>
        <group ref={hostRef} position={[0, -1.2, 0]} scale={0.55} />
      </Fit>
    </>
  );
}
