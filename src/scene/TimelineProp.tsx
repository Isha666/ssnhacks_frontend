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
  const phaseRef = useRef(activeMilestone);
  const gearSpinRef = useRef(0);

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

  const reducedMotion = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)'), []);

  useFrame((state, frameDelta) => {
    const delta = Math.min(frameDelta, .05);
    const t = state.clock.getElapsedTime();
    const turn = Math.PI * 2;
    const blend = reducedMotion.matches ? 1 : 1 - Math.exp(-10 * delta);
    const prevPhase = phaseRef.current;
    phaseRef.current += (activeMilestone - prevPhase) * blend;
    const milestoneGap = Math.abs(activeMilestone - phaseRef.current);

    const angle = ((activeMilestone + 0.5) / MILESTONES.length) * turn;
    engine.rollers.forEach((roller) => {
      const distance = Math.atan2(Math.sin(angle - roller.rotation.x), Math.cos(angle - roller.rotation.x));
      roller.rotation.x += distance * (reducedMotion.matches ? 1 : 1 - Math.exp(-12 * delta));
    });

    const clk = indiaClockAngles(Date.now());
    const phaseSweep = (phaseRef.current / MILESTONES.length) * turn;
    engine.hands[0].rotation.z = -(clk.hour + phaseSweep);
    engine.hands[1].rotation.z = -(clk.minute + phaseSweep * 3);
    engine.hands[2].rotation.z = -(clk.second + phaseSweep * 6);

    gearSpinRef.current += delta * (0.18 + milestoneGap * 1.4);
    engine.rearGears.forEach((cog, idx) => {
      cog.rotation.z = gearSpinRef.current * (idx % 2 ? -1 : 1);
    });

    engine.cubeGroup.traverse((obj) => {
      if (obj instanceof T.Mesh && obj.material instanceof T.ShaderMaterial) {
        obj.material.uniforms.uTime.value = t;
      }
    });
    engine.nodeRimMat.opacity = 0.68 + 0.28 * Math.sin(t * 1.8);

    if (hostRef.current) {
      hostRef.current.rotation.y = -0.075;
    }
  });

  return (
    <>
      <ambientLight intensity={0.25} />
      <directionalLight position={[0, 1.5, 6]} intensity={1.85} color="#fff0f3" />
      <directionalLight position={[4, 5, 6]} intensity={1.9} color="#ff8070" />
      <pointLight position={[0, 1, 4]} intensity={2.0} color="#e53946" />
      <group ref={hostRef} position={[-0.2, 0.05, 0]} />
    </>
  );
}
