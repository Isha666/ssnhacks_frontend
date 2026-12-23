import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as T from 'three';
import modelUrl from '../assets/models/signal.glb?url';
import { KeyLight } from './models/KeyLight';
import { preloadModel } from './models/loadModel';
import { createSignal } from './models/signal';
import { prefersReducedMotion, useProp } from './models/useProp';

// This module is fetched when the section comes near, so fetch its model too.
void preloadModel(modelUrl);

/**
 * The signal beacon: an endless signal running round a loop on a turntable,
 * under a stepped-lens lamp. When `sent` goes up (the email address was copied), it flashes.
 */
export function SignalProp({ sent = 0 }: { sent?: number }) {
  const hostRef = useRef<T.Group>(null);
  const beacon = useProp(modelUrl, createSignal, hostRef);
  const seen = useRef(sent);
  const time = useRef(0);

  useEffect(() => {
    if (!beacon) return;
    if (sent > seen.current && !prefersReducedMotion()) beacon.pulse(1);
    seen.current = sent;
  }, [beacon, sent]);

  useFrame((_, delta) => {
    if (!beacon || prefersReducedMotion()) return;
    const dt = Math.min(delta, 0.05);
    time.current += dt;
    beacon.setPose({ yaw: Math.sin(time.current * 0.35) * 0.32 });
    beacon.update(dt);
  });

  return (
    <>
      <ambientLight intensity={0.25} />
      <KeyLight position={[3.5, 5.5, 4.5]} intensity={2.2} color="#c7d0ff" />
      <directionalLight position={[-4, 2, 4]} intensity={1.2} color="#6366f1" />
      <group ref={hostRef} position={[0, -1.5, 0]} rotation-y={-0.12} scale={0.6} />
    </>
  );
}
