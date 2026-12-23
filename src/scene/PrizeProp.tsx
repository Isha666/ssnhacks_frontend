import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as T from 'three';
import modelUrl from '../assets/models/prize.glb?url';
import { createPendulums, stepPendulums } from '../motion/pendulums';
import { Fit } from './Fit';
import { KeyLight } from './models/KeyLight';
import { preloadModel } from './models/loadModel';
import { createPrize } from './models/prize';
import { prefersReducedMotion, useProp } from './models/useProp';

// This module is fetched when the section comes near, so fetch its model too.
void preloadModel(modelUrl);

/**
 * The reward gantry: a winch lowers the ₹70,000 numerals, which swing and
 * knock into each other, while the pedestal opens to raise a laurel.
 */
export function PrizeProp() {
  const hostRef = useRef<T.Group>(null);
  const prize = useProp(modelUrl, createPrize, hostRef);
  const pendulums = useMemo(() => (prize ? createPendulums(prize.colliders) : null), [prize]);
  const elapsed = useRef(0);

  useEffect(() => {
    if (!prize) return;
    elapsed.current = 0;
    prize.open(1, prefersReducedMotion());
    if (!prefersReducedMotion()) return;
    prize.colliders.forEach((_, i) => prize.setDrop(i, 1));
    prize.setCoins(1);
  }, [prize]);

  useFrame((_, frameDelta) => {
    if (!prize || !pendulums || prefersReducedMotion()) return;
    const dt = Math.min(frameDelta, 0.05);
    elapsed.current += dt;
    const t = elapsed.current;
    const arrival = T.MathUtils.smoothstep(t, 0.1, 1.35);
    stepPendulums(pendulums, dt);
    pendulums.bodies.forEach((body, i) => {
      prize.setDrop(i, T.MathUtils.smoothstep(t - i * 0.09, 0.15, 1.05));
      prize.setSwing(i, body.angle * arrival);
    });
    prize.setCoins(arrival);
    prize.update(dt);
    if (hostRef.current) hostRef.current.rotation.y = Math.sin(t * 0.3) * 0.06;
  });

  return (
    <>
      <ambientLight intensity={0.25} />
      <KeyLight position={[3.5, 5, 6]} intensity={2.4} color="#ffe2a0" />
      <directionalLight position={[-4, 2, 4]} intensity={1.1} color="#e6b35b" />
      <pointLight position={[0, 0.9, 0.9]} intensity={1.6} color="#ffd199" />
      <Fit width={3.9}>
        <group ref={hostRef} position={[0, -0.02, 0]} scale={0.33} />
      </Fit>
    </>
  );
}
