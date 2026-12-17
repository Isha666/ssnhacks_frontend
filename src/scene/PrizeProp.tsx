import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as T from 'three';
import { materials } from './builders';
import { createFloatingCoins, createPrizeMechanism } from './PrizeMechanism';
import { createPendulums, stepPendulums } from '../motion/pendulums';

/**
 * Scaled-down real 3D Reward mechanism from the original site:
 * silver/copper chassis, opening pedestal lids, falling ₹70,000 numerals
 * with pendulum collision physics, and orbiting minted rupee coins.
 */
export function PrizeProp() {
  const hostRef = useRef<T.Group>(null);
  const startTimeRef = useRef<number | null>(null);

  const sceneData = useMemo(() => {
    const f = materials();
    const prize = createPrizeMechanism(f);
    const pendulums = createPendulums(prize.colliders);
    const coins = createFloatingCoins(18);
    prize.root.scale.setScalar(0.32);
    coins.root.scale.setScalar(0.32);
    return { prize, pendulums, coins };
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    host.add(sceneData.prize.root, sceneData.coins.root);
    return () => {
      host.remove(sceneData.prize.root, sceneData.coins.root);
    };
  }, [sceneData]);

  useFrame((state, frameDelta) => {
    const delta = Math.min(frameDelta, .05);
    const t = state.clock.getElapsedTime();
    if (startTimeRef.current === null) {
      startTimeRef.current = t;
    }
    const elapsed = t - startTimeRef.current;
    const arrival = T.MathUtils.smoothstep(elapsed, 0.1, 1.35);

    stepPendulums(sceneData.pendulums, delta);

    // Open pedestal lids smoothly on arrival
    sceneData.prize.lids.forEach((hinge, idx) => {
      const sign = idx === 0 ? 1 : -1;
      hinge.rotation.z = sign * arrival * 0.95;
    });

    // Staggered falling numerals + pendulum swing
    sceneData.prize.letters.forEach((pivot, i) => {
      const dropDelay = i * 0.09;
      const dropProgress = T.MathUtils.smoothstep(
        elapsed - dropDelay,
        0.15,
        1.05,
      );
      const drop = sceneData.prize.drops[i];
      if (drop) {
        drop.payload.position.y = (1 - dropProgress) * 1.45;
        drop.wire.scale.y = Math.max(0.15, dropProgress);
      }
      const body = sceneData.pendulums.bodies[i];
      if (body) {
        pivot.rotation.z = body.angle * arrival;
      }
    });

    sceneData.coins.update(t, arrival);

    if (hostRef.current) {
      hostRef.current.rotation.y = Math.sin(t * 0.3) * 0.06;
    }
  });

  return (
    <>
      <ambientLight intensity={0.25} />
      <directionalLight position={[4, 6, 6]} intensity={2.2} color="#ffe2a0" />
      <directionalLight position={[-4, 2, 4]} intensity={1.1} color="#e6b35b" />
      <pointLight position={[0, 1.5, 3]} intensity={2.4} color="#ffd199" />
      <group ref={hostRef} position={[0, 0, 0]} />
    </>
  );
}
