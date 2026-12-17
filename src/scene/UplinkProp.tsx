import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as T from 'three';
import { materials } from './builders';
import { createUplinkForge } from './UplinkForge';

/**
 * Scaled-down real 3D Uplink Forge from WorkshopParts.ts:
 * glass capsule, liquid energy fill shader, orbiting tetrahedral shards,
 * 3 gyroscope rings, and 4 curved clamp arms.
 */
export function UplinkProp({ step }: { step: number }) {
  const hostRef = useRef<T.Group>(null);
  const dummy = useMemo(() => new T.Object3D(), []);

  const forge = useMemo(() => {
    const f = materials();
    const built = createUplinkForge(f);
    built.root.scale.setScalar(0.50);
    return built;
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    host.add(forge.root);
    return () => {
      host.remove(forge.root);
    };
  }, [forge]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const charge = (step + 1) / 4;

    forge.glass.uniforms.time.value = t;
    forge.liquid.uniforms.time.value = t;
    forge.liquid.uniforms.fill.value = T.MathUtils.lerp(
      forge.liquid.uniforms.fill.value,
      charge,
      0.08,
    );

    forge.core.rotation.y = t * (0.7 + charge);
    forge.core.rotation.x = t * 0.45;

    forge.gyros.forEach((g, i) => {
      g.rotation.z = t * (0.35 + i * 0.2 + charge * 0.5);
    });

    forge.shardSeeds.forEach((s, i) => {
      const a = s.angle + t * s.speed * (0.6 + charge);
      dummy.position.set(
        Math.cos(a) * s.radius,
        s.y + Math.sin(t * 1.3 + i) * 0.14,
        Math.sin(a) * s.radius,
      );
      dummy.rotation.set(t + i, a, t * 0.5);
      dummy.scale.setScalar(0.7 + charge * 0.35);
      dummy.updateMatrix();
      forge.shards.setMatrixAt(i, dummy.matrix);
    });
    forge.shards.instanceMatrix.needsUpdate = true;

    if (hostRef.current) {
      hostRef.current.rotation.y = Math.sin(t * 0.28) * 0.12;
    }
  });

  return (
    <>
      <ambientLight intensity={0.25} />
      <directionalLight position={[4, 5, 5]} intensity={2.4} color="#dbeafe" />
      <directionalLight position={[-4, 2, 4]} intensity={1.4} color="#60a5fa" />
      <pointLight position={[0, 1, 3]} intensity={2.6} color="#3b82f6" />
      <group ref={hostRef} position={[0, 0.1, 0]} />
    </>
  );
}
