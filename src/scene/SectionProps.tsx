import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as T from 'three';

/**
 * 02 — About: Suspended chrome helix ribbons around a glass globe and inner city spires.
 */
export function AboutProp() {
  const rootRef = useRef<T.Group>(null);
  const cityRef = useRef<T.Group>(null);

  const helixCurves = useMemo(() => {
    return [0, Math.PI].map((phase) => {
      const pts: T.Vector3[] = [];
      for (let i = 0; i <= 48; i++) {
        const t = i / 48;
        const a = t * Math.PI * 2.4 + phase;
        const r = 1.05 * Math.sin(t * Math.PI) ** 0.45 + 0.15;
        pts.push(new T.Vector3(Math.cos(a) * r, (t - 0.5) * 3.1, Math.sin(a) * r));
      }
      return new T.CatmullRomCurve3(pts);
    });
  }, []);

  const spires = useMemo(
    () => [
      { x: 0, z: 0, h: 0.72, r: 0.08 },
      { x: 0.24, z: 0.15, h: 0.48, r: 0.06 },
      { x: -0.22, z: 0.18, h: 0.56, r: 0.065 },
      { x: 0.18, z: -0.24, h: 0.44, r: 0.055 },
      { x: -0.25, z: -0.18, h: 0.5, r: 0.06 },
    ],
    [],
  );

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (rootRef.current) {
      rootRef.current.rotation.y = t * 0.22;
    }
    if (cityRef.current) {
      cityRef.current.rotation.y = -t * 0.15;
    }
  });

  return (
    <>
      <ambientLight intensity={0.75} />
      <directionalLight position={[3, 5, 5]} intensity={2.0} color="#d3bdf9" />
      <pointLight position={[0, 0, 2]} intensity={1.8} color="#a58ae2" />

      <group ref={rootRef} scale={0.92}>
        {/* Chandelier crown */}
        <mesh position={[0, 1.48, 0]}>
          <coneGeometry args={[0.7, 0.35, 24]} />
          <meshStandardMaterial color="#d3bdf9" metalness={0.85} roughness={0.22} />
        </mesh>

        {/* Glass city globe */}
        <mesh position={[0, -0.1, 0]}>
          <sphereGeometry args={[0.85, 28, 24]} />
          <meshPhysicalMaterial
            color="#d3bdf9"
            transparent
            opacity={0.2}
            roughness={0.08}
            metalness={0.1}
            clearcoat={1}
          />
        </mesh>

        {/* Inner miniature city spires */}
        <group ref={cityRef} position={[0, -0.45, 0]}>
          <mesh position={[0, -0.05, 0]}>
            <cylinderGeometry args={[0.62, 0.55, 0.08, 24]} />
            <meshStandardMaterial color="#362c54" metalness={0.7} roughness={0.3} />
          </mesh>
          {spires.map((s, idx) => (
            <mesh key={idx} position={[s.x, s.h * 0.5, s.z]}>
              <cylinderGeometry args={[s.r * 0.65, s.r, s.h, 8]} />
              <meshStandardMaterial
                color="#d3bdf9"
                emissive="#a58ae2"
                emissiveIntensity={0.65}
                metalness={0.75}
                roughness={0.25}
              />
            </mesh>
          ))}
        </group>

        {/* Chrome helix ribbons */}
        {helixCurves.map((curve, idx) => (
          <mesh key={idx}>
            <tubeGeometry args={[curve, 48, 0.065, 8, false]} />
            <meshStandardMaterial color="#e0d6f7" metalness={0.9} roughness={0.18} />
          </mesh>
        ))}
      </group>
    </>
  );
}

/**
 * 06 — Timeline: Crimson tesseract cage, rotating calendar drum rollers, and clock dial.
 */
export function TimelineProp() {
  const cageRef = useRef<T.Group>(null);
  const handRef = useRef<T.Mesh>(null);
  const drumRef = useRef<T.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (cageRef.current) {
      cageRef.current.rotation.y = Math.sin(t * 0.35) * 0.14;
    }
    if (handRef.current) {
      handRef.current.rotation.z = -t * 1.1;
    }
    if (drumRef.current) {
      drumRef.current.rotation.x = Math.sin(t * 0.5) * 0.4;
    }
  });

  return (
    <>
      <ambientLight intensity={0.75} />
      <directionalLight position={[3, 4, 5]} intensity={2.0} color="#ff8070" />
      <pointLight position={[0, 0, 3]} intensity={1.8} color="#e53946" />

      <group ref={cageRef} scale={0.95}>
        {/* Outer tesseract frame */}
        <mesh>
          <boxGeometry args={[2.7, 1.5, 1.3]} />
          <meshBasicMaterial color="#ff8070" wireframe transparent opacity={0.45} />
        </mesh>

        {/* Rotating calendar drum */}
        <mesh ref={drumRef} position={[-0.55, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.42, 0.42, 1.05, 24]} />
          <meshStandardMaterial
            color="#2b141c"
            emissive="#e53946"
            emissiveIntensity={0.28}
            metalness={0.85}
            roughness={0.25}
          />
        </mesh>

        {/* Clock dial */}
        <mesh position={[0.72, 0, 0.15]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.48, 0.48, 0.16, 32]} />
          <meshStandardMaterial color="#1f1218" metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh position={[0.72, 0, 0.24]}>
          <torusGeometry args={[0.48, 0.035, 12, 36]} />
          <meshStandardMaterial
            color="#ff8070"
            emissive="#e53946"
            emissiveIntensity={1.1}
          />
        </mesh>
        <mesh ref={handRef} position={[0.72, 0, 0.26]}>
          <boxGeometry args={[0.04, 0.34, 0.03]} />
          <meshBasicMaterial color="#ffe2dc" />
        </mesh>
      </group>
    </>
  );
}

/**
 * 07 — Registration: Silver ink reservoir + printing press carriage reacting to registration.
 */
export function RegistrationProp({ printed }: { printed: boolean }) {
  const groupRef = useRef<T.Group>(null);
  const slipRef = useRef<T.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(t * 0.35) * 0.14;
    }
    if (slipRef.current) {
      const targetY = printed ? -0.95 + Math.sin(t * 2) * 0.04 : -0.35;
      slipRef.current.position.y = T.MathUtils.lerp(
        slipRef.current.position.y,
        targetY,
        0.08,
      );
    }
  });

  return (
    <>
      <ambientLight intensity={0.75} />
      <directionalLight position={[3, 5, 5]} intensity={2.0} color="#9af4cf" />
      <pointLight position={[0, 1, 3]} intensity={1.8} color="#1ba88c" />

      <group ref={groupRef} scale={0.92}>
        {/* Ink glass jar */}
        <mesh position={[0, 0.72, 0]}>
          <cylinderGeometry args={[0.58, 0.58, 0.92, 24]} />
          <meshPhysicalMaterial
            color="#9af4cf"
            transparent
            opacity={0.28}
            roughness={0.08}
            clearcoat={1}
          />
        </mesh>
        {/* Mint ink liquid */}
        <mesh position={[0, 0.5, 0]}>
          <cylinderGeometry args={[0.52, 0.52, 0.42, 24]} />
          <meshStandardMaterial
            color="#1ba88c"
            emissive="#1ba88c"
            emissiveIntensity={0.9}
          />
        </mesh>
        {/* Printer chassis */}
        <mesh position={[0, -0.32, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.62, 0.62, 1.85, 24]} />
          <meshStandardMaterial color="#8aa0b4" metalness={0.88} roughness={0.22} />
        </mesh>
        {/* Receipt slip */}
        <mesh ref={slipRef} position={[0, -0.35, 0.64]}>
          <boxGeometry args={[0.92, 0.65, 0.03]} />
          <meshStandardMaterial
            color={printed ? '#9af4cf' : '#2d3a45'}
            emissive={printed ? '#1ba88c' : '#000000'}
            emissiveIntensity={printed ? 0.6 : 0}
          />
        </mesh>
      </group>
    </>
  );
}

/**
 * 08 — Submission: Turquoise glass uplink capsule + 4 orbital rings charging with progress.
 */
export function UplinkProp({ step }: { step: number }) {
  const ringsRef = useRef<T.Group>(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (ringsRef.current) {
      ringsRef.current.children.forEach((child, i) => {
        child.rotation.y = t * (0.4 + i * 0.18);
        child.rotation.x = 0.4 + i * 0.35 + Math.sin(t * 0.7 + i) * 0.15;
      });
    }
  });

  return (
    <>
      <ambientLight intensity={0.75} />
      <directionalLight position={[3, 5, 5]} intensity={2.0} color="#69bedf" />
      <pointLight position={[0, 0.5, 2.5]} intensity={2.2} color="#32d9c8" />

      <group scale={0.95}>
        <mesh position={[0, -1.1, 0]}>
          <cylinderGeometry args={[0.95, 1.15, 0.2, 32]} />
          <meshStandardMaterial color="#182430" metalness={0.85} roughness={0.24} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.48, 0.48, 1.75, 24]} />
          <meshPhysicalMaterial
            color="#32d9c8"
            emissive="#32d9c8"
            emissiveIntensity={0.2 + step * 0.25}
            transparent
            opacity={0.42}
            roughness={0.08}
          />
        </mesh>
        <group ref={ringsRef}>
          {[0, 1, 2, 3].map((i) => {
            const lit = i <= step;
            return (
              <mesh key={i}>
                <torusGeometry args={[0.85 + i * 0.16, 0.025, 10, 48]} />
                <meshStandardMaterial
                  color={lit ? '#69bedf' : '#334155'}
                  emissive={lit ? '#32d9c8' : '#000000'}
                  emissiveIntensity={lit ? 1.2 : 0}
                  metalness={0.85}
                />
              </mesh>
            );
          })}
        </group>
      </group>
    </>
  );
}

/**
 * 09 — FAQ: Metallic silver & pearl armillary sphere around an Oracle crystal.
 */
export function OracleProp({ activeFaq }: { activeFaq: number }) {
  const crystalRef = useRef<T.Mesh>(null);
  const armillaryRef = useRef<T.Group>(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (crystalRef.current) {
      crystalRef.current.rotation.y = t * 0.6 + activeFaq * 0.6;
      crystalRef.current.position.y = 0.1 + Math.sin(t * 1.4) * 0.06;
    }
    if (armillaryRef.current) {
      armillaryRef.current.children.forEach((ring, i) => {
        ring.rotation.x = t * (0.25 + i * 0.12);
        ring.rotation.y = t * (0.18 - i * 0.1);
      });
    }
  });

  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight position={[4, 5, 5]} intensity={2.0} color="#edf1f6" />
      <pointLight position={[0, 0.5, 3]} intensity={1.8} color="#9ba5b3" />

      <group scale={0.95}>
        <mesh position={[0, -1.15, 0]}>
          <cylinderGeometry args={[0.85, 1.05, 0.18, 32]} />
          <meshStandardMaterial color="#3b4252" metalness={0.9} roughness={0.22} />
        </mesh>
        <mesh position={[0, -0.58, 0]}>
          <cylinderGeometry args={[0.05, 0.08, 1.0, 12]} />
          <meshStandardMaterial color="#9ba5b3" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh ref={crystalRef} position={[0, 0.1, 0]}>
          <icosahedronGeometry args={[0.46, 0]} />
          <meshPhysicalMaterial
            color="#edf1f6"
            emissive="#9ba5b3"
            emissiveIntensity={0.55}
            metalness={0.4}
            roughness={0.12}
            clearcoat={1}
          />
        </mesh>
        <group ref={armillaryRef} position={[0, 0.1, 0]}>
          {[0.82, 0.98, 1.14].map((r, i) => (
            <mesh key={i}>
              <torusGeometry args={[r, 0.022, 10, 48]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.18} />
            </mesh>
          ))}
        </group>
      </group>
    </>
  );
}

/**
 * 10 — Contact: Electric blue infinity signal-loop beacon on a grounded chrome pedestal.
 */
export function SignalProp() {
  const loopRef = useRef<T.Group>(null);

  const infinityCurve = useMemo(() => {
    const pts: T.Vector3[] = [];
    for (let i = 0; i <= 72; i++) {
      const t = (i / 72) * Math.PI * 2;
      const denom = 1 + Math.sin(t) ** 2;
      const x = (1.35 * Math.cos(t)) / denom;
      const y = (1.1 * Math.sin(t) * Math.cos(t)) / denom;
      const z = 0.22 * Math.sin(t * 2);
      pts.push(new T.Vector3(x, y + 0.18, z));
    }
    return new T.CatmullRomCurve3(pts, true);
  }, []);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (loopRef.current) {
      loopRef.current.rotation.y = Math.sin(t * 0.45) * 0.22;
    }
  });

  return (
    <>
      <ambientLight intensity={0.75} />
      <directionalLight position={[3, 5, 5]} intensity={2.0} color="#92d5ff" />
      <pointLight position={[0, 0.6, 2.5]} intensity={2.2} color="#358ce9" />

      <group ref={loopRef} scale={0.95}>
        <mesh position={[0, -1.05, 0]}>
          <cylinderGeometry args={[0.88, 1.08, 0.18, 32]} />
          <meshStandardMaterial color="#18273c" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[0, -0.45, 0]}>
          <cylinderGeometry args={[0.06, 0.08, 1.15, 12]} />
          <meshStandardMaterial color="#92d5ff" metalness={0.85} roughness={0.2} />
        </mesh>
        <mesh>
          <tubeGeometry args={[infinityCurve, 72, 0.09, 12, true]} />
          <meshStandardMaterial
            color="#92d5ff"
            emissive="#358ce9"
            emissiveIntensity={0.85}
            metalness={0.85}
            roughness={0.18}
          />
        </mesh>
        <mesh position={[0, 0.92, 0]}>
          <sphereGeometry args={[0.11, 16, 16]} />
          <meshBasicMaterial color="#e0f2fe" />
        </mesh>
      </group>
    </>
  );
}
