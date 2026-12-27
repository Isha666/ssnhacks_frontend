import { useEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import type * as T from 'three';
import modelUrl from '../assets/models/timeline.glb?url';
import { MILESTONES } from '../content/event';
import { materials } from './builders';
import { Fit } from './Fit';
import { preloadModel } from './models/loadModel';
import { StillKeyLight } from './models/StillKeyLight';
import { prefersReducedMotion, useProp } from './models/useProp';
import { usePropFrame } from './propClock';
import { createTimelineEngine } from './TimelineEngine';

// This module is fetched when the section comes near, so fetch its model too.
void preloadModel(modelUrl);

const create = (model: T.Object3D) => createTimelineEngine(materials(), MILESTONES, model);

/**
 * The time machine: three calendar drums roll to the active milestone through
 * their index shaft, beside a clock that always shows the time in India.
 */
export function TimelineProp({ activeMilestone = 0 }: { activeMilestone?: number }) {
  const hostRef = useRef<T.Group>(null);
  const engine = useProp(modelUrl, create, hostRef);
  const invalidate = useThree((s) => s.invalidate);
  const started = useRef(false);

  useEffect(() => {
    started.current = false;
  }, [engine]);

  useEffect(() => {
    if (!engine) return;
    const still = prefersReducedMotion();
    engine.setMilestone(activeMilestone, still);
    // Selection must schedule a frame even when a viewport has just resumed.
    invalidate();
    if (!still) return;
    // Nothing glides, but a clock has to stay right: one tick a second.
    const tick = () => {
      engine.setTime(Date.now(), true);
      invalidate();
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [engine, activeMilestone, invalidate]);

  usePropFrame((dt) => {
    if (!engine || dt === 0 || prefersReducedMotion()) return;
    if (!started.current) {
      started.current = true;
      engine.setTime(Date.now());
    }
    engine.update(dt, Date.now());
  });

  return (
    <>
      <ambientLight intensity={0.25} />
      <StillKeyLight position={[2.6, 4.6, 6]} intensity={2.3} color="#fff0ec" size={[2.9, 2]} ready={engine} />
      <directionalLight position={[-4, 1.5, 4]} intensity={1.3} color="#e53946" />
      <Fit width={5.4}>
        <group ref={hostRef} position={[-0.15, -0.7, 0]} rotation-y={-0.075} scale={0.4} />
      </Fit>
    </>
  );
}
