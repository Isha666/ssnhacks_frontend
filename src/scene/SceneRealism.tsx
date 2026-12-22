import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as T from 'three';
import {
  applyRealism,
  buildStudioScene,
  contactShadowTexture,
  PRODUCT_STUDIO,
  sceneLightColors,
} from './realism';

/** How strongly the studio lights reflections across the whole scene. */
export const STUDIO_ENV_INTENSITY = 0.85;

/**
 * Mounted once inside every CanvasHost. Gives each prop:
 * - a dark studio environment (generated in code, tinted from the prop's own
 *   lights) so metal and glass have something real to reflect,
 * - the material realism pass (see realism.ts), re-run as props add parts,
 * - a soft contact shadow under the object's lowest point.
 */
export function SceneRealism() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const shadowRef = useRef<T.Mesh>(null);
  const frame = useRef(0);
  const envRef = useRef<{ tex: T.Texture; sig: string } | null>(null);
  const box = useMemo(() => new T.Box3(), []);
  const size = useMemo(() => new T.Vector3(), []);
  const center = useMemo(() => new T.Vector3(), []);

  const rebuildEnvIfLightsChanged = () => {
    const { key, fill } = sceneLightColors(scene);
    // Modelled props ask for the brighter product-photo studio.
    const product = Boolean(scene.getObjectByProperty('name', PRODUCT_STUDIO));
    const sig = key.getHexString() + fill.getHexString() + product;
    if (envRef.current?.sig === sig) return;
    const pmrem = new T.PMREMGenerator(gl);
    const { studio, dispose } = buildStudioScene(key, fill, product);
    const constrained = window.innerWidth <= 680 || navigator.hardwareConcurrency <= 4;
    const tex = pmrem.fromScene(studio, 0.02, 0.1, 100, { size: constrained ? 64 : 128 }).texture;
    dispose();
    pmrem.dispose();
    envRef.current?.tex.dispose();
    envRef.current = { tex, sig };
    scene.environment = tex;
    scene.environmentIntensity = STUDIO_ENV_INTENSITY;
  };

  useEffect(() => {
    return () => {
      if (envRef.current) {
        if (scene.environment === envRef.current.tex) scene.environment = null;
        envRef.current.tex.dispose();
        envRef.current = null;
      }
    };
  }, [scene]);

  useFrame(() => {
    // A model that finished downloading restarts the settling schedule below.
    if (scene.userData.modelArrived) {
      scene.userData.modelArrived = false;
      frame.current = 0;
    }
    frame.current++;
    const f = frame.current;
    // Props attach their parts in effects (some lazily), so re-scan for new
    // lights/materials for the first few seconds, then rarely.
    if (f === 2 || f === 60) {
      rebuildEnvIfLightsChanged();
      applyRealism(scene);
    }

    // Settle the contact shadow under the object once its entrance is done.
    const shadow = shadowRef.current;
    if (!shadow || (f !== 5 && f !== 65)) return;
    shadow.visible = false;
    box.makeEmpty();
    for (const object of scene.children) {
      if (object === shadow || !object.visible || object.userData.realismSkip) continue;
      box.expandByObject(object);
    }
    shadow.visible = true;
    if (box.isEmpty()) return;
    box.getSize(size);
    box.getCenter(center);
    const width = Math.max(size.x, size.z) * 1.25;
    shadow.position.set(center.x, box.min.y - 0.01, center.z);
    shadow.scale.set(width, width * 0.42, 1);
  });

  return (
    <mesh
      ref={shadowRef}
      rotation={[-Math.PI / 2, 0, 0]}
      renderOrder={-1}
      userData={{ realismSkip: true }}
    >
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial
        map={contactShadowTexture()}
        transparent
        opacity={0.6}
        depthWrite={false}
        toneMapped={false}
        userData={{ realismApplied: true }}
      />
    </mesh>
  );
}
