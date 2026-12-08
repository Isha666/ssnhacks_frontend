import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as T from 'three';
import { materials } from './builders';
import { createRegistrationPrinter } from './RegistrationPrinter';

/**
 * Scaled-down real 3D Ink Reservoir & Receipt Printer from Registration.ts.
 */
export function RegistrationProp({ printed }: { printed: boolean }) {
  const hostRef = useRef<T.Group>(null);

  const machine = useMemo(() => {
    const f = materials();
    const built = createRegistrationPrinter(f);
    built.printer.scale.setScalar(0.57);
    return built;
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    host.add(machine.printer);
    return () => {
      host.remove(machine.printer);
    };
  }, [machine]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    machine.liquidMat.uniforms.uTime.value = t;
    machine.liquidMat.uniforms.uFill.value = printed ? 0.86 : 0.55;
    machine.liquidMat.uniforms.uActive.value = printed ? 1 : 0.25;
    machine.bubbleMat.uniforms.uTime.value = t;
    machine.bubbleMat.uniforms.uFill.value = printed ? 0.86 : 0.55;
    machine.pipeFlowMat.uniforms.uTime.value = t;
    machine.pipeFlowMat.uniforms.uBoost.value = printed ? 1 : 0;

    machine.roller.rotation.x = t * (printed ? 2.4 : 0.35);
    machine.internalGears.forEach((cog) => {
      cog.rotation.x = t * Number(cog.userData.dir ?? 1) * (printed ? 1.8 : 0.4);
    });

    const targetY = printed ? -0.92 : -0.25;
    machine.receipt.position.y = T.MathUtils.lerp(
      machine.receipt.position.y,
      targetY,
      0.08,
    );
    machine.receipt.position.z = T.MathUtils.lerp(
      machine.receipt.position.z,
      printed ? 1.38 : 1.02,
      0.08,
    );

    if (hostRef.current) {
      hostRef.current.rotation.y = Math.sin(t * 0.32) * 0.14 + 0.24;
    }
  });

  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight position={[4, 6, 5]} intensity={2.1} color="#9af4cf" />
      <pointLight position={[0, 1.5, 3.5]} intensity={2.2} color="#1ba88c" />
      <group ref={hostRef} position={[0, -0.1, 0]} />
    </>
  );
}
