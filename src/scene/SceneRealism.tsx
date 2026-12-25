import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as T from 'three';
import { bakeReflections, type Surface } from './sharedRenderer';
import {
  applyRealism,
  buildStudioScene,
  contactShadowTexture,
  PRODUCT_STUDIO,
  sceneLightColors,
} from './realism';

let shadowParts: { geometry: T.PlaneGeometry; material: T.MeshBasicMaterial } | null = null;
function contactShadow() {
  if (shadowParts) return shadowParts;
  const material = new T.MeshBasicMaterial({
    map: contactShadowTexture(),
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
    toneMapped: false,
  });
  material.userData.realismApplied = true;
  return (shadowParts = { geometry: new T.PlaneGeometry(1, 1), material });
}

/** How strongly the studio lights reflections across the whole scene. */
export const STUDIO_ENV_INTENSITY = 0.85;

/**
 * Mounted once inside every CanvasHost. Gives each prop:
 * - a dark studio environment (generated in code, tinted from the prop's own
 *   lights) so metal and glass have something real to reflect,
 * - the material realism pass (see realism.ts), 
 * - a soft contact shadow under the object's lowest point.
 *
 * All of it is done, compiled and drawn once behind the still image. Only then is
 * the prop shown and its clock started, so nothing freezes, jumps or changes after.
 */
export function SceneRealism({ onShown }: { onShown: () => void }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const shadowRef = useRef<T.Mesh>(null);
  const invalidate = useThree((s) => s.invalidate);
  const stage = useRef<'waiting' | 'compiling' | 'compiled' | 'shown'>('waiting');
  const frame = useRef(0);
  /** The prop has left the page. */
  const gone = useRef(false);
  const envRef = useRef<T.Texture | null>(null);
  const box = useMemo(() => new T.Box3(), []);
  const size = useMemo(() => new T.Vector3(), []);
  const center = useMemo(() => new T.Vector3(), []);

  const lightTheRoom = async () => {
    const { key, fill } = sceneLightColors(scene);
    // Modelled props ask for the brighter product-photo studio.
    const product = Boolean(scene.getObjectByProperty('name', PRODUCT_STUDIO));
    const { studio, dispose } = buildStudioScene(key, fill, product);
    const constrained = window.innerWidth <= 680 || navigator.hardwareConcurrency <= 4;
    const { texture: tex } = await bakeReflections(studio, constrained ? 64 : 128).finally(dispose);
    if (gone.current) return tex.dispose();
    envRef.current = tex;
    scene.environment = tex;
    scene.environmentIntensity = STUDIO_ENV_INTENSITY;
  };

  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
      if (envRef.current) {
        if (scene.environment === envRef.current) scene.environment = null;
        envRef.current.dispose();
        envRef.current = null;
      }
    };
  }, [scene]);

  const settleShadow = () => {
    const shadow = shadowRef.current;
    if (!shadow) return;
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
  };

  // Priority 1: this decides when the scene is drawn. Props pose themselves first.
  useFrame(({ camera }) => {
    if (stage.current === 'waiting') {
      if (scene.userData.modelPending) return; // useProp asks for a frame when it arrives
      // Props attach their parts in effects; let those run.
      if (++frame.current < 3) return invalidate();
      stage.current = 'compiling';
      const go = (ready: boolean) => {
        if (!ready || gone.current) return;
        stage.current = 'compiled';
        invalidate();
      };
      const prepare = async () => {
        await lightTheRoom();
        if (gone.current) return false;
        applyRealism(scene);
        settleShadow();
        return (gl as unknown as Surface).compileAsync(scene, camera, () => gone.current);
      };
      prepare().then(go, () => go(true));
    }
    if (stage.current === 'compiling') return;
    gl.render(scene, camera);
    if (stage.current !== 'compiled') return;
    stage.current = 'shown';
    // The first draw uploads everything. Wait until that frame is on the canvas.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        scene.userData.shown = true;
        onShown();
        invalidate();
      }),
    );
  }, 1);

  return (
    <mesh
      ref={shadowRef}
      rotation={[-Math.PI / 2, 0, 0]}
      renderOrder={-1}
      userData={{ realismSkip: true }}
      geometry={contactShadow().geometry}
      material={contactShadow().material}
      // Shared by every prop, so it stays when one leaves.
      dispose={null}
    />
  );
}
