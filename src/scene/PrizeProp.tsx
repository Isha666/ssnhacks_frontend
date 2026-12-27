import { useEffect, useMemo, useRef, useState } from 'react';
import * as T from 'three';
import modelUrl from '../assets/models/prize.glb?url';
import { createPendulums, stepPendulums } from '../motion/pendulums';
import { Fit } from './Fit';
import { KeyLight } from './models/KeyLight';
import { preloadModel } from './models/loadModel';
import { createPrize } from './models/prize';
import { prefersReducedMotion, useProp } from './models/useProp';
import { usePropFrame } from './propClock';

// This module is fetched when the section comes near, so fetch its model too.
void preloadModel(modelUrl);

/**
 * The reward gantry: the ₹70,000 numerals hang from winch trolleys, swing and
 * knock into each other over the open pedestal and its laurel.
 */
export function PrizeProp() {
  const [phone, setPhone] = useState(() => window.matchMedia('(max-width: 680px)').matches);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 680px)');
    const update = () => setPhone(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  const hostRef = useRef<T.Group>(null);
  const prize = useProp(modelUrl, createPrize, hostRef);
  const pendulums = useMemo(() => (prize ? createPendulums(prize.colliders) : null), [prize]);

  useEffect(() => {
    if (!prize) return;
    // Everything is already in place, as in the still image; then the numerals start to swing.
    prize.open(1, true);
    prize.colliders.forEach((_, i) => prize.setDrop(i, 1));
    prize.setCoins(1);
  }, [prize]);

  usePropFrame((dt, t) => {
    if (!prize || !pendulums || prefersReducedMotion()) return;
    const swing = T.MathUtils.smoothstep(t, 0, 1.6);
    stepPendulums(pendulums, dt);
    pendulums.bodies.forEach((body, i) => {
      prize.setSwing(i, body.angle * swing);
    });
    prize.update(dt);
  });

  return (
    <>
      <ambientLight intensity={0.25} />
      <KeyLight position={[3.5, 5, 6]} intensity={2.4} color="#ffe2a0" />
      <directionalLight position={[-4, 2, 4]} intensity={1.1} color="#e6b35b" />
      <pointLight position={[0, 0.9, 0.9]} intensity={1.6} color="#ffd199" />
      <Fit width={4.3}>
        <group ref={hostRef} position={[0, -0.02, 0]} scale={phone ? 0.38 : 0.33} />
      </Fit>
    </>
  );
}
