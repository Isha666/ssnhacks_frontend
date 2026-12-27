import { heroLight } from './heroLight';
import { useRef } from 'react';
import type * as T from 'three';
import modelUrl from '../assets/models/hero.glb?url';
import { Fit } from './Fit';
import { createHero, HERO_LIMITS, heroPose } from './models/hero';
import { approach, preloadModel } from './models/loadModel';
import { prefersReducedMotion, useProp } from './models/useProp';
import { usePropFrame } from './propClock';

// The page's first paint and its own code come first; the still stands in until then.
const fetchModel = () => void preloadModel(modelUrl);
if (document.readyState === 'complete') fetchModel();
else window.addEventListener('load', fetchModel, { once: true });

/**
 * The Hero chandelier: a trail of light climbs it once and weaves it, band by
 * band, into threads and back into silver and glass. Then the city inside
 * keeps turning, and the chandelier follows the pointer.
 */
export function HeroProp() {
  const hostRef = useRef<T.Group>(null);
  const hero = useProp(modelUrl, createHero, hostRef);
  const yaw = useRef(0);

  usePropFrame((dt, time, state) => {
    if (!hero || prefersReducedMotion()) return;
    const pose = heroPose(time);
    hero.setPixelRatio(state.gl.getPixelRatio());
    hero.setWeave(heroLight.simple ? 1 : pose.weave);
    hero.setCity(pose.city);
    hero.setPulse(heroLight.simple ? 0 : pose.pulse);
    hero.setLevel(1 + heroLight.arrival * .25);
    yaw.current = approach(yaw.current, state.pointer.x * HERO_LIMITS.yaw, 3, dt);
    hero.setYaw(yaw.current);
  });

  return (
    <>
      <ambientLight intensity={0.2} />
      <directionalLight position={[3.5, 5.5, 4.5]} intensity={2.2} color="#efe4ff" />
      <directionalLight position={[-4, 2, 4]} intensity={1.2} color="#a4e9db" />
      <Fit width={1.7}>
        <group ref={hostRef} position={[0, 0.02, 0]} scale={0.34} />
      </Fit>
    </>
  );
}
