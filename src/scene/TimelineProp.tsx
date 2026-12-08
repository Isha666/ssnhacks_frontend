import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as T from 'three';
import { materials } from './builders';
import { createTimelineEngine, indiaClockAngles } from './TimelineEngine';
import { MILESTONES } from '../content/event';

/**
 * Scaled-down real 3D Time Engine from Timeline.ts:
 * 3 brushed calendar drum rollers, India clock, rear gears, and tesseract cage.
 */
export function TimelineProp({ activeMilestone = 0 }: { activeMilestone?: number }) {
  const hostRef = useRef<T.Group>(null);

  const engine = useMemo(() => {
    const f = materials();
    const built = createTimelineEngine(f, MILESTONES);
    built.machine.scale.setScalar(0.27);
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
    const angle = ((activeMilestone + 0.5) / 6) * Math.PI * 2;
    engine.rollers.forEach((roller, idx) => {
      roller.rotation.x = T.MathUtils.lerp(
        roller.rotation.x,
        angle + Math.sin(t * 0.25 + idx) * 0.015,
        0.08,
      );
    });

    const clk = indiaClockAngles(Date.now());
    engine.hands[0].rotation.z = -clk.hour;
    engine.hands[1].rotation.z = -clk.minute;
    engine.hands[2].rotation.z = -clk.second;

    engine.rearGears.forEach((cog, idx) => {
      cog.rotation.z = t * 0.18 * (idx % 2 ? -1 : 1);
    });

    engine.cubeGroup.traverse((obj) => {
      if (obj instanceof T.Mesh && obj.material instanceof T.ShaderMaterial) {
        obj.material.uniforms.uTime.value = t;
      }
    });
    engine.nodeRimMat.opacity = 0.68 + 0.28 * Math.sin(t * 1.8);

    if (hostRef.current) {
      hostRef.current.rotation.y = Math.sin(t * 0.3) * 0.12 - 0.18;
    }
  });

  return (
    <>
      <ambientLight intensity={1.05} />
      <directionalLight position={[0, 1.5, 6]} intensity={1.85} color="#fff0f3" />
      <directionalLight position={[4, 5, 6]} intensity={1.9} color="#ff8070" />
      <pointLight position={[0, 1, 4]} intensity={2.0} color="#e53946" />
      <group ref={hostRef} position={[-0.2, 0.05, 0]} />
    </>
  );
}
