import { useCallback, useEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as T from 'three';
import modelUrl from '../assets/models/tracks.glb?url';
import { Fit } from './Fit';
import { followPointer } from './hand';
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
 * With a mouse the table can be turned, or a bell pressed, to choose its track.
 */
export function TracksProp({ activeIndex, onPick }: { activeIndex: number; onPick?: (index: number) => void }) {
  const hostRef = useRef<T.Group>(null);
  const lab = useProp(modelUrl, createTracks, hostRef);
  const turning = useCallback(() => lab?.turning() ?? false, [lab]);

  useEffect(() => {
    lab?.setTrack(activeIndex, prefersReducedMotion());
  }, [lab, activeIndex]);

  const canvas = useThree((s) => s.gl.domElement);
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);
  const pick = useRef(onPick);
  pick.current = onPick;
  useEffect(() => {
    const area = canvas.closest<HTMLElement>('.prop-viewport');
    if (!area || !lab) return;
    const still = prefersReducedMotion();
    let dragged = 0;
    return followPointer(area, {
      grab: () => (dragged = 0),
      drag(dx) {
        dragged += Math.abs(dx);
        if (dragged < 5) return;
        lab.drag((dx / area.clientWidth) * 4.2);
        invalidate();
      },
      release() {
        const track = lab.release();
        if (still) lab.setTrack(track, true);
        if (dragged >= 5) pick.current?.(track);
        invalidate();
      },
      press(x, y) {
        const ray = new T.Raycaster();
        ray.setFromCamera(new T.Vector2(x, y), camera);
        const hit = ray.intersectObject(lab.root)[0];
        if (!hit) return;
        const p = lab.root.worldToLocal(hit.point.clone());
        // The post in the middle belongs to no track.
        if (Math.hypot(p.x, p.z) > 0.5) pick.current?.(lab.trackAt(p.x, p.z));
      },
    });
  }, [canvas, camera, lab, invalidate]);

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
      <Fit width={5.1} turns={false}>
        <group ref={hostRef} position={[0, -0.98, 0]} rotation-x={0.2} scale={0.84} />
      </Fit>
    </>
  );
}
