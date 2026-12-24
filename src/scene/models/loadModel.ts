import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

/**
 * Loads the .glb props that ship inside this site's own bundle.
 *
 * The bytes are cached once; every mount parses its own copy, so a prop can
 * recolour, move and dispose its parts without touching another instance
 * (ViewportProp unmounts distant canvases and mounts them again later).
 */
// Unpack models off the main thread, so a section arriving does not hold up scrolling.
if (typeof Worker !== 'undefined') MeshoptDecoder.useWorkers(1);

const bytes = new Map<string, Promise<ArrayBuffer>>();

/** The build packs models with gzip (scripts/fastLoad.ts); on the dev server they arrive plain. */
export async function unpack(data: ArrayBuffer): Promise<ArrayBuffer> {
  const [a, b] = new Uint8Array(data, 0, 2);
  if (a !== 0x1f || b !== 0x8b) return data;
  if (typeof DecompressionStream !== 'undefined') {
    return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }
  const { gunzipSync } = await import('three/addons/libs/fflate.module.js');
  return gunzipSync(new Uint8Array(data)).buffer as ArrayBuffer;
}

export function preloadModel(url: string) {
  let pending = bytes.get(url);
  if (!pending) {
    pending = (new T.FileLoader()
      .setResponseType('arraybuffer')
      .loadAsync(url) as Promise<ArrayBuffer>).then(unpack);
    // A failed download must not poison later attempts.
    pending.catch(() => bytes.delete(url));
    bytes.set(url, pending);
  }
  return pending;
}

export async function parseModel(data: ArrayBuffer) {
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data, '');
  return gltf.scene as T.Group;
}

export async function loadModel(url: string) {
  return parseModel(await preloadModel(url));
}

/** Look up every part a controller needs, and name the missing ones. */
export function bindNodes<const K extends string>(root: T.Object3D, names: readonly K[]) {
  const found = {} as Record<K, T.Object3D>;
  const missing: string[] = [];
  for (const name of names) {
    const node = root.getObjectByName(name);
    if (node) found[name] = node;
    else missing.push(name);
  }
  if (missing.length) throw new Error(`model is missing parts: ${missing.join(', ')}`);
  return found;
}

/** Free every GPU resource under a prop. */
export function disposeTree(root: T.Object3D) {
  root.traverse((o) => {
    const m = o as T.Mesh;
    if (!m.isMesh && !(o as T.Points).isPoints && !(o as T.Sprite).isSprite) return;
    m.geometry?.dispose();
    for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
      for (const v of Object.values(mat)) if (v instanceof T.Texture && v.userData.owned) v.dispose();
      mat.dispose();
    }
  });
  root.removeFromParent();
}

/** Move `value` towards `target`, frame-rate independent. `rate` is 1/seconds. */
export const approach = (value: number, target: number, rate: number, dt: number) =>
  target + (value - target) * Math.exp(-rate * dt);
