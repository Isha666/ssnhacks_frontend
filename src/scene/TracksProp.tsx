import { useCallback, useEffect, useRef } from 'react';
import type * as T from 'three';
import modelUrl from '../assets/models/tracks.glb?url';
import { Fit } from './Fit';
import { preloadModel } from './models/loadModel';
import { StillKeyLight } from './models/StillKeyLight';
import { prefersReducedMotion, useProp } from './models/useProp';
import { usePropFrame } from './propClock';
import { createTracks } from './Tracks';

// This module is fetched when the section comes near, so fetch its model too.
void preloadModel(modelUrl);

/**
 * The Tracks laboratory: five instruments under glass bells. Choosing a track
 * indexes the table until that instrument stands at the front and wakes up.
 */
export function TracksProp({ activeIndex }: { activeIndex: number }) {
  const hostRef = useRef<T.Group>(null);
  const lab = useProp(modelUrl, createTracks, hostRef);
  const turning = useCallback(() => lab?.turning() ?? false, [lab]);

  useEffect(() => {
    lab?.setTrack(activeIndex, prefersReducedMotion());
  }, [lab, activeIndex]);

  usePropFrame((dt) => {
    if (lab && dt > 0 && !prefersReducedMotion()) lab.update(dt);
  });

  return (
    <>
      <ambientLight intensity={0.25} />
      <StillKeyLight
        position={[3, 5, 6]}
        intensity={2.3}
        color="#e2fbff"
        size={[2.3, 2]}
        ready={`${lab ? 'on' : 'off'}${prefersReducedMotion() ? activeIndex : ''}`}
        moving={turning}
      />
      <directionalLight position={[-4, 2, 4]} intensity={1.2} color="#9f7bff" />
      <Fit width={5.1}>
        <group ref={hostRef} position={[0, -0.98, 0]} rotation-x={0.2} scale={0.84} />
      </Fit>
    </>
  );
}
