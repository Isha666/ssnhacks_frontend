import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as T from 'three';
import { materials } from './builders';
import { createRegistrationPrinter } from './RegistrationPrinter';
import { printerCycle } from './PrinterCycle';

/**
 * Scaled-down real 3D Ink Reservoir & Receipt Printer from Registration.ts.
 */
export function RegistrationProp({ printed, printSequence }: { printed: boolean; printSequence: number }) {
  const hostRef = useRef<T.Group>(null);
  const cycle = useRef({ sequence: printSequence, elapsed: 4 });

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

  useFrame((state, frameDelta) => {
    const delta = Math.min(frameDelta, .05);
    const t = state.clock.getElapsedTime();
    if (cycle.current.sequence !== printSequence) {
      cycle.current.sequence = printSequence;
      cycle.current.elapsed = 0;
    }
    cycle.current.elapsed = Math.min(4, cycle.current.elapsed + Math.min(delta, 0.1));
    const { fill, progress, printing } = printerCycle(cycle.current.elapsed);
    machine.liquidMat.uniforms.uTime.value = t;
    machine.liquidMat.uniforms.uFill.value = fill;
    machine.liquidMat.uniforms.uActive.value = printing ? 1 : 0.25;
    machine.bubbleMat.uniforms.uTime.value = t;
    machine.bubbleMat.uniforms.uFill.value = fill;
    machine.pipeFlowMat.uniforms.uTime.value = t;
    machine.pipeFlowMat.uniforms.uBoost.value = printing ? 1 : 0;

    machine.roller.rotation.x += delta * (printing ? 2.4 : 0.35);
    machine.internalGears.forEach((cog) => {
      cog.rotation.x += delta * Number(cog.userData.dir ?? 1) * (printing ? 1.8 : 0.4);
    });

    machine.receipt.position.y = T.MathUtils.lerp(-0.25, -0.92, printed ? progress : 0);
    machine.receipt.position.z = T.MathUtils.lerp(1.02, 1.38, printed ? progress : 0);

    if (hostRef.current) {
      hostRef.current.rotation.y = Math.sin(t * 0.32) * 0.14 + 0.24;
    }
  });

  return (
    <>
      <ambientLight intensity={0.25} />
      <directionalLight position={[4, 6, 5]} intensity={2.1} color="#9af4cf" />
      <pointLight position={[0, 1.5, 3.5]} intensity={2.2} color="#1ba88c" />
      <group ref={hostRef} position={[0, -0.1, 0]} />
    </>
  );
}
