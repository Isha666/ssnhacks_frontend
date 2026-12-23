import { useEffect, useRef } from 'react';
import type * as T from 'three';
import modelUrl from '../assets/models/printer.glb?url';
import { Fit } from './Fit';
import { KeyLight } from './models/KeyLight';
import { preloadModel } from './models/loadModel';
import { createPrinter } from './models/printer';
import { prefersReducedMotion, useProp } from './models/useProp';
import { usePropFrame } from './propClock';
import { printerCycle } from './PrinterCycle';

const DONE = 4;

// This module is fetched when the section comes near, so fetch its model too.
void preloadModel(modelUrl);

/**
 * The registration printer. Sending the form presses its button, feeds the
 * slip out and draws the ink down, then the reservoir refills.
 */
export function RegistrationProp({ printed, printSequence }: { printed: boolean; printSequence: number }) {
  const hostRef = useRef<T.Group>(null);
  const printer = useProp(modelUrl, createPrinter, hostRef);
  const cycle = useRef({ sequence: printSequence, elapsed: DONE });

  useEffect(() => {
    if (!printer) return;
    const isNew = cycle.current.sequence !== printSequence;
    cycle.current.sequence = printSequence;
    if (isNew && !prefersReducedMotion()) {
      cycle.current.elapsed = 0;
      printer.press();
      return;
    }
    const { fill, progress } = printerCycle(cycle.current.elapsed);
    printer.setInk(fill);
    printer.setProgress(printed ? progress : 0);
  }, [printer, printed, printSequence]);

  usePropFrame((dt, time) => {
    if (!printer || prefersReducedMotion()) return;
    if (cycle.current.elapsed < DONE) {
      cycle.current.elapsed = Math.min(DONE, cycle.current.elapsed + dt);
      const { fill, progress, printing } = printerCycle(cycle.current.elapsed);
      printer.setActive(printing);
      printer.setInk(fill);
      printer.setProgress(printed ? progress : 0);
    }
    printer.update(dt);
    if (hostRef.current) hostRef.current.rotation.y = Math.sin(time * 0.32) * 0.13 + 0.2;
  });

  return (
    <>
      <ambientLight intensity={0.25} />
      <KeyLight position={[3.2, 5.5, 5]} intensity={2.4} color="#dffcee" />
      <pointLight position={[-2.5, 1.2, 3]} intensity={3} color="#1ba88c" />
      <Fit width={3.1}>
        <group ref={hostRef} position={[0, -1.02, 0]} rotation-y={0.2} scale={0.73} />
      </Fit>
    </>
  );
}
