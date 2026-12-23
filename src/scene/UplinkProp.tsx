import { useEffect, useRef } from 'react';
import type * as T from 'three';
import modelUrl from '../assets/models/uplink.glb?url';
import { Fit } from './Fit';
import { preloadModel } from './models/loadModel';
import { StillKeyLight } from './models/StillKeyLight';
import { createUplink } from './models/uplink';
import { prefersReducedMotion, useProp } from './models/useProp';
import { usePropFrame } from './propClock';

// This module is fetched when the section comes near, so fetch its model too.
void preloadModel(modelUrl);

/**
 * The Uplink: each submission step fills the glass chamber and lights a pilot
 * lamp, your idea floats up with it, and the last step opens the horn.
 */
export function UplinkProp({ step }: { step: number }) {
  const hostRef = useRef<T.Group>(null);
  const uplink = useProp(modelUrl, createUplink, hostRef);
  const seen = useRef<typeof uplink>(null);

  useEffect(() => {
    if (!uplink) return;
    // A new machine starts on the current step; later steps are played.
    uplink.setStep(step, seen.current !== uplink || prefersReducedMotion());
    seen.current = uplink;
  }, [uplink, step]);

  usePropFrame((dt) => {
    if (!uplink || prefersReducedMotion()) return;
    uplink.update(dt);
  });

  return (
    <>
      <ambientLight intensity={0.22} />
      <StillKeyLight position={[3.2, 5.2, 4.8]} intensity={2.3} color="#e3edff" size={[1.3, 1.7]} ready={uplink} />
      <directionalLight position={[-4, 2, 4]} intensity={1.1} color="#60a5fa" />
      <Fit width={2.3}>
        <group ref={hostRef} position={[0, -1.36, 0]} scale={0.5} />
      </Fit>
    </>
  );
}
