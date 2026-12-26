/// <reference types="vite/client" />
import * as T from 'three';
import { pixelRatio, withinBudget } from './sharpness';
import { createSurfaceRoom } from './surfaceRoom';
import { untilReady, whileCompiling } from './untilReady';

/**
 * One WebGL renderer draws every prop and the rocket. A context per prop had to
 * compile all its shaders again each time a section arrived, which froze the page
 * while scrolling. Each prop keeps its own canvas on the page and gets a copy of
 * its picture, so shaders, textures and models are uploaded once.
 */
let shared: T.WebGLRenderer | null = null;
let pmrem: T.PMREMGenerator | null = null;
let room = createSurfaceRoom();

export function sharedRenderer() {
  if (shared) return shared;
  const renderer = new T.WebGLRenderer({
    canvas: document.createElement('canvas'),
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.setClearColor(0, 0);
  const ratio = pixelRatio(window.devicePixelRatio);
  room = createSurfaceRoom(
    Math.ceil(Math.min(window.innerWidth * ratio, 1350)),
    Math.ceil(Math.min(window.innerHeight * ratio, 1500)),
  );
  renderer.setSize(room.size.width, room.size.height, false);
  renderer.setScissorTest(true);
  // Asking for shader logs makes the page wait for the driver.
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  shared = renderer;
  return renderer;
}

/**
 * Turns a small scene into blurred reflections. The first go only asks for the shaders,
 * so the driver compiles them while the page goes on; the second one draws.
 */
export async function bakeReflections(studio: T.Scene, size: number) {
  const renderer = sharedRenderer();
  pmrem ??= new T.PMREMGenerator(renderer);
  const bake = () => pmrem!.fromScene(studio, 0.02, 0.1, 100, { size });
  const materials = new Set<T.Material>();
  const { render } = renderer;
  renderer.render = (scene, camera) => {
    for (const m of renderer.compile(scene, camera) as unknown as Set<T.Material>) materials.add(m);
  };
  try {
    bake().dispose();
  } finally {
    renderer.render = render;
  }
  await untilReady(materials, compiled, turn);
  return bake();
}

const compiled = (m: T.Material) =>
  (sharedRenderer().properties.get(m) as { currentProgram?: { isReady(): boolean } }).currentProgram?.isReady() ?? true;
const turn = () => new Promise((next) => setTimeout(next, 10));

/** The part of a renderer that a prop's canvas needs. React Three Fiber draws through this. */
export class Surface {
  readonly domElement: HTMLCanvasElement;
  readonly shadowMap = { enabled: true, type: T.PCFShadowMap, needsUpdate: false };
  toneMapping: T.ToneMapping = T.ACESFilmicToneMapping;
  outputColorSpace: string = T.SRGBColorSpace;
  /** Extra factor on the pixel ratio, lowered on a struggling machine. */
  scale = 1;
  private readonly pen: CanvasRenderingContext2D;
  private ratio = 1;
  private width = 1;
  private height = 1;

  constructor(canvas: HTMLCanvasElement) {
    sharedRenderer(); // throws here, before anything mounts, if there is no WebGL
    const pen = canvas.getContext('2d');
    if (!pen) throw new Error('no 2D canvas');
    this.domElement = canvas;
    this.pen = pen;
  }
  getPixelRatio() {
    return this.ratio;
  }
  setPixelRatio(ratio: number) {
    this.ratio = ratio;
  }
  /** Like the real renderer: the page size is fixed here, whatever the pixel ratio is. */
  setSize(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.domElement.style.width = `${width}px`;
    this.domElement.style.height = `${height}px`;
  }
  /**
   * Gets a scene ready to draw without holding up the page: shaders are compiled off
   * the main thread, then each material's meshes are drawn once, unseen, one
   * material per frame, which uploads them. False if the prop left meanwhile.
   */
  compileAsync(scene: T.Scene, camera: T.Camera, gone: () => boolean = () => false) {
    return whileCompiling(scene, this.prepare(scene, camera, gone));
  }
  private async prepare(scene: T.Scene, camera: T.Camera, gone: () => boolean) {
    const renderer = sharedRenderer();
    const materials = renderer.compile(scene, camera) as unknown as Set<T.Material>;
    await untilReady(materials, compiled, turn);
    const batches = new Map<unknown, T.Object3D[]>();
    scene.traverse((o) => {
      const { material } = o as T.Mesh;
      if (!material) return;
      const key = Array.isArray(material) ? material[0] : material;
      batches.set(key, [...(batches.get(key) ?? []), o]);
    });
    const all = [...batches.values()].flat();
    for (const batch of batches.values()) {
      await new Promise(requestAnimationFrame);
      if (gone()) return false;
      const masks = all.map((o) => o.layers.mask);
      const culled = all.map((o) => o.frustumCulled);
      for (const o of all) {
        o.layers.mask = 0;
        o.frustumCulled = false;
      }
      for (const o of batch) o.layers.mask = 1;
      renderer.setViewport(0, 0, 1, 1);
      renderer.setScissor(0, 0, 1, 1);
      renderer.render(scene, camera);
      all.forEach((o, i) => {
        o.layers.mask = masks[i];
        o.frustumCulled = culled[i];
      });
    }
    return true;
  }
  render(scene: T.Scene, camera: T.Camera) {
    const canvas = this.domElement;
    const renderer = sharedRenderer();
    const ratio = withinBudget(this.width, this.height, this.ratio) * this.scale;
    const w = Math.max(1, Math.round(this.width * ratio));
    const h = Math.max(1, Math.round(this.height * ratio));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    if (room.fit(w, h)) renderer.setSize(room.size.width, room.size.height, false);
    renderer.setViewport(0, 0, w, h);
    renderer.setScissor(0, 0, w, h);
    renderer.render(scene, camera);
    this.pen.globalCompositeOperation = 'copy';
    this.pen.drawImage(renderer.domElement, 0, room.size.height - h, w, h, 0, 0, w, h);
  }
  clear() {
    this.pen.clearRect(0, 0, this.domElement.width, this.domElement.height);
  }
}
