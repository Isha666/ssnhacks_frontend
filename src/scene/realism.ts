import * as T from 'three';

/**
 * Shared realism pass for every 3D prop.
 *
 * Why: the props were built from primitives with metal/glass materials but no
 * environment to reflect, so metal read as flat plastic and dark parts went
 * pure black. This module gives every scene:
 *   1. fine surface detail (micro roughness + brushed grain) on metal,
 *   2. sane reflection strength per material class,
 *   3. a soft contact shadow texture to ground the object.
 * The studio environment itself is built in SceneRealism.tsx (needs a renderer).
 */

export const REALISM_FLAG = 'realismApplied';

/** A prop whose root has this name is lit by the product-photo studio. */
export const PRODUCT_STUDIO = 'productStudio';

/** Deterministic PRNG so textures are identical on every load. */
function prng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

let surfaceCache: { roughness: T.DataTexture; grain: T.DataTexture } | null =
  null;

/**
 * Tileable surface detail, generated in code (no network, no DOM):
 * - roughness: soft blotchy variation so highlights break up like real metal
 * - grain: horizontal brushed streaks used as a bump map
 */
export function surfaceTextures() {
  if (surfaceCache) return surfaceCache;
  const size = 256;
  const rand = prng(0x55a1);

  // Value noise at a few octaves, wrapped so the texture tiles.
  const octave = (cells: number) => {
    const grid = new Float32Array(cells * cells).map(() => rand());
    const out = new Float32Array(size * size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const gx = (x / size) * cells;
        const gy = (y / size) * cells;
        const x0 = Math.floor(gx) % cells;
        const y0 = Math.floor(gy) % cells;
        const x1 = (x0 + 1) % cells;
        const y1 = (y0 + 1) % cells;
        const fx = gx - Math.floor(gx);
        const fy = gy - Math.floor(gy);
        const sx = fx * fx * (3 - 2 * fx);
        const sy = fy * fy * (3 - 2 * fy);
        const a = grid[y0 * cells + x0] * (1 - sx) + grid[y0 * cells + x1] * sx;
        const b = grid[y1 * cells + x0] * (1 - sx) + grid[y1 * cells + x1] * sx;
        out[y * size + x] = a * (1 - sy) + b * sy;
      }
    }
    return out;
  };

  const o1 = octave(8);
  const o2 = octave(32);
  const o3 = octave(64);
  const rough = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    // Centered near mid-grey: roughnessMap multiplies material.roughness, so
    // values around 0.8-1.1x keep each material's tuned look but add life.
    const v = 0.5 * o1[i] + 0.3 * o2[i] + 0.2 * o3[i];
    const byte = Math.round(T.MathUtils.clamp(170 + (v - 0.5) * 120, 0, 255));
    rough[i * 4] = byte;
    rough[i * 4 + 1] = byte; // three reads roughness from G
    rough[i * 4 + 2] = byte;
    rough[i * 4 + 3] = 255;
  }

  const grain = new Uint8Array(size * size * 4);
  const rowSeed = new Float32Array(size).map(() => rand());
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Long horizontal streaks with tiny per-pixel jitter = brushed metal.
      const streak = rowSeed[y] * 0.7 + rand() * 0.3;
      const byte = Math.round(110 + streak * 40);
      const i = (y * size + x) * 4;
      grain[i] = byte;
      grain[i + 1] = byte;
      grain[i + 2] = byte;
      grain[i + 3] = 255;
    }
  }

  const make = (data: Uint8Array, repeat: number) => {
    const tex = new T.DataTexture(data, size, size, T.RGBAFormat);
    tex.wrapS = T.RepeatWrapping;
    tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.magFilter = T.LinearFilter;
    tex.minFilter = T.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.colorSpace = T.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  surfaceCache = { roughness: make(rough, 2), grain: make(grain, 3) };
  return surfaceCache;
}

export type MaterialClass = 'emissive' | 'glass' | 'metal' | 'dielectric';

export function classifyMaterial(m: T.Material): MaterialClass {
  // Glow parts are unlit by design; never touch them.
  if (!(m instanceof T.MeshStandardMaterial)) return 'emissive';
  if (m.toneMapped === false) return 'emissive';
  const phys = m instanceof T.MeshPhysicalMaterial ? m : null;
  if ((phys && phys.transmission > 0) || (m.transparent && m.opacity < 0.75)) {
    return 'glass';
  }
  if (m.metalness >= 0.5) return 'metal';
  return 'dielectric';
}

/** Reflection strength per class, tuned against the studio environment. */
export const ENV_INTENSITY: Record<Exclude<MaterialClass, 'emissive'>, number> =
  {
    metal: 1.15,
    glass: 1.4,
    dielectric: 0.6,
  };

/** Upgrade one material in place. Idempotent. */
export function upgradeMaterial(m: T.Material) {
  if (m.userData[REALISM_FLAG]) return;
  m.userData[REALISM_FLAG] = true;
  const kind = classifyMaterial(m);
  if (kind === 'emissive' || !(m instanceof T.MeshStandardMaterial)) return;

  const tex = surfaceTextures();
  // Keep any per-material hand-tuned reflection above our floor.
  m.envMapIntensity = Math.max(
    m.envMapIntensity === 1 ? 0 : m.envMapIntensity,
    ENV_INTENSITY[kind],
  );

  if (kind === 'metal') {
    if (!m.roughnessMap) m.roughnessMap = tex.roughness;
    if (!m.bumpMap && !m.normalMap) {
      m.bumpMap = tex.grain;
      m.bumpScale = 0.35;
    }
    // Perfectly smooth metal looks CG; perfectly rough looks like plastic.
    m.roughness = T.MathUtils.clamp(m.roughness, 0.14, 0.55);
    if (m instanceof T.MeshPhysicalMaterial && m.clearcoat > 0) {
      m.clearcoatRoughness = Math.max(m.clearcoatRoughness, 0.08);
    }
  } else if (kind === 'glass') {
    if (m instanceof T.MeshPhysicalMaterial) {
      m.ior = m.ior === 1.5 ? 1.52 : m.ior;
      m.specularIntensity = Math.max(m.specularIntensity, 1);
      if (m.clearcoat === 0) {
        m.clearcoat = 1;
        m.clearcoatRoughness = 0.04;
      }
    }
    m.roughness = Math.min(m.roughness, 0.12);
  } else {
    if (!m.roughnessMap) m.roughnessMap = tex.roughness;
  }
  m.needsUpdate = true;
}

/** Walk a scene graph and upgrade every lit material once. Returns count. */
export function applyRealism(root: T.Object3D) {
  let upgraded = 0;
  root.traverse((obj) => {
    if (obj.userData.realismSkip) return;
    const mesh = obj as T.Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      if (!m || m.userData[REALISM_FLAG]) continue;
      upgradeMaterial(m);
      upgraded++;
    }
  });
  return upgraded;
}

/**
 * A dark photo studio with a few softboxes, used as the reflection source.
 * Dark surroundings + bright strips is what makes metal read as metal (a
 * uniformly bright room washes everything to grey). Strip colours come from
 * the scene's own key/fill lights so each section keeps its palette.
 */
export function buildStudioScene(key: T.Color, fill: T.Color, product = false) {
  const studio = new T.Scene();
  const own: { geometry: T.BufferGeometry; material: T.Material }[] = [];
  const add = (
    geometry: T.BufferGeometry,
    color: T.Color,
    power: number,
    pos: [number, number, number],
    look: [number, number, number] = [0, 0, 0],
    side: T.Side = T.DoubleSide,
  ) => {
    const material = new T.MeshBasicMaterial({
      color: color.clone().multiplyScalar(power),
      side,
    });
    const m = new T.Mesh(geometry, material);
    m.position.set(...pos);
    m.lookAt(...look);
    studio.add(m);
    own.push({ geometry, material });
    return m;
  };

  // Near-black walls with a faint floor bounce.
  add(new T.SphereGeometry(10, 32, 16), new T.Color('#0c0c12'), 1, [0, 0, 0], [0, 0, 1], T.BackSide);
  add(new T.PlaneGeometry(20, 20), new T.Color('#1a1a22'), 1, [0, -4, 0], [0, 0, 0]);

  const white = new T.Color('#ffffff');
  // Overhead softbox: the main broad highlight along tops of objects.
  add(new T.PlaneGeometry(6, 3), white, 2.2, [0, 6, 1]);
  // Key strip (front-right), tinted toward the scene's key light.
  add(new T.PlaneGeometry(1.2, 6), white.clone().lerp(key, 0.45), 3.2, [5, 1.5, 4]);
  // Rim strip (back-left), the section accent: gives edges a coloured line.
  add(new T.PlaneGeometry(0.8, 6), fill, 3.0, [-5, 1, -3]);
  // Broad front softbox behind the camera: chrome facing the viewer mirrors
  // this, so it reads as polished metal instead of a black hole.
  add(new T.PlaneGeometry(9, 3.2), white.clone().lerp(key, 0.25), 1.25, [0, 0.8, 8]);
  // Low side card for a second, softer reflection band on rounded forms.
  add(new T.PlaneGeometry(2.5, 2.5), white.clone().lerp(fill, 0.3), 0.8, [-6, -1, 3]);

  if (product) {
    // Fully metallic models mirror everything, so they need what a product
    // photographer uses: tall soft side panels that fade out towards the edge,
    // giving long gradients instead of one hard strip on black.
    const panel = (w: number, h: number, color: T.Color, power: number, pos: [number, number, number]) => {
      const m = add(new T.PlaneGeometry(w, h, 12, 1), color, power, pos);
      const p = m.geometry.attributes.position;
      const c = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) {
        const fade = Math.cos((p.getX(i) / w) * Math.PI) ** 1.5;
        c.fill(Number.isFinite(fade) ? fade : 0, i * 3, i * 3 + 3);
      }
      m.geometry.setAttribute('color', new T.BufferAttribute(c, 3));
      (m.material as T.MeshBasicMaterial).vertexColors = true;
    };
    panel(7, 9, white.clone().lerp(key, 0.3), 1.5, [7, 2, 1.5]);
    panel(6, 9, white.clone().lerp(fill, 0.5), 1.1, [-7, 2, 2]);
    panel(12, 5, white.clone().lerp(key, 0.2), 0.8, [0, 5, 7]);
    panel(14, 4, white.clone().lerp(fill, 0.4), 0.75, [0, -3.4, 6]);
    panel(8, 6, white.clone().lerp(fill, 0.3), 0.7, [0, 3, -8]);
  }

  const dispose = () => own.forEach((o) => (o.geometry.dispose(), o.material.dispose()));
  return { studio, dispose };
}

/** Pick key (brightest) and fill (most saturated other) light colours. */
export function sceneLightColors(root: T.Object3D) {
  const lights: { color: T.Color; intensity: number }[] = [];
  root.traverse((o) => {
    const l = o as T.Light;
    if ((l as T.DirectionalLight).isDirectionalLight || (l as T.PointLight).isPointLight) {
      lights.push({ color: l.color.clone(), intensity: l.intensity });
    }
  });
  if (!lights.length) {
    return { key: new T.Color('#ffffff'), fill: new T.Color('#9aa4b8') };
  }
  lights.sort((a, b) => b.intensity - a.intensity);
  const key = lights[0].color;
  const hsl = { h: 0, s: 0, l: 0 };
  const sat = (c: T.Color) => c.getHSL(hsl).s;
  const rest = lights.slice(1);
  const fill = rest.length
    ? rest.reduce((a, b) => (sat(b.color) > sat(a.color) ? b : a)).color
    : key.clone();
  return { key, fill };
}

let shadowTex: T.DataTexture | null = null;

/** Soft radial falloff used for the contact shadow under each prop. */
export function contactShadowTexture() {
  if (shadowTex) return shadowTex;
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x + 0.5) / size - 0.5;
      const dy = (y + 0.5) / size - 0.5;
      const r = Math.sqrt(dx * dx + dy * dy) * 2;
      // Dense core, long soft tail: reads as ambient occlusion on a floor.
      const a = Math.pow(T.MathUtils.clamp(1 - r, 0, 1), 2.2);
      const i = (y * size + x) * 4;
      data[i] = 0;
      data[i + 1] = 0;
      data[i + 2] = 0;
      data[i + 3] = Math.round(a * 255);
    }
  }
  shadowTex = new T.DataTexture(data, size, size, T.RGBAFormat);
  shadowTex.magFilter = T.LinearFilter;
  shadowTex.minFilter = T.LinearFilter;
  shadowTex.needsUpdate = true;
  return shadowTex;
}
