import * as T from 'three';
import { REALISM_FLAG } from '../realism';

/**
 * Real-world finishes for the modelled props, picked by the material name
 * stored in the .glb. Wear is computed from object-space position, so it needs
 * no UVs or texture files and has the same grain size on every part.
 */
export interface FinishSpec {
  color: T.ColorRepresentation;
  metalness: number;
  roughness: number;
  clearcoat?: number;
  /** Smudges and wear: how far roughness wanders. */
  wear?: number;
  envMapIntensity?: number;
}

export const FINISHES: Record<string, FinishSpec> = {
  chrome: { color: '#eef1f6', metalness: 1, roughness: 0.17, wear: 0.1, envMapIntensity: 1.5 },
  satin: { color: '#b4bac5', metalness: 1, roughness: 0.34, wear: 0.12, envMapIntensity: 1.5 },
  dark: { color: '#20232c', metalness: 0.75, roughness: 0.36, wear: 0.12, clearcoat: 0.25, envMapIntensity: 1.3 },
  brass: { color: '#d9ab58', metalness: 1, roughness: 0.24, wear: 0.12, envMapIntensity: 1.5 },
  // Real gold: the colour comes from reflections, never from a glow.
  gold: { color: '#f3c565', metalness: 1, roughness: 0.2, wear: 0.08, envMapIntensity: 1.5 },
  // Satin, not mirror: fully metallic leaves mirror the dark studio and go black.
  leaf: { color: '#d8d2e2', metalness: 0.7, roughness: 0.28, wear: 0.08, clearcoat: 0.6, envMapIntensity: 1.3 },
  copper: { color: '#d08a5e', metalness: 1, roughness: 0.22, wear: 0.14, envMapIntensity: 1.5 },
  body: { color: '#0b4537', metalness: 0.2, roughness: 0.38, wear: 0.06, clearcoat: 0.9, envMapIntensity: 1.1 },
  // Painted aluminium of the launch vehicle, in the About section's lavender.
  hull: { color: '#cfc4f2', metalness: 0.25, roughness: 0.3, wear: 0.06, clearcoat: 0.7, envMapIntensity: 1.15 },
  violet: { color: '#5a3cc0', metalness: 0.35, roughness: 0.3, wear: 0.06, clearcoat: 0.8, envMapIntensity: 1.2 },
  rubber: { color: '#15161a', metalness: 0, roughness: 0.85, wear: 0.08, envMapIntensity: 0.5 },
  plastic: { color: '#e9ede9', metalness: 0, roughness: 0.4, wear: 0.05, envMapIntensity: 0.8 },
};

const NOISE = `
float fHash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float fNoise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(fHash(i),fHash(i+vec3(1,0,0)),f.x),mix(fHash(i+vec3(0,1,0)),fHash(i+vec3(1,1,0)),f.x),f.y),
mix(mix(fHash(i+vec3(0,0,1)),fHash(i+vec3(1,0,1)),f.x),mix(fHash(i+vec3(0,1,1)),fHash(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

export function makeFinish(name: string, override: Partial<FinishSpec> = {}) {
  const s = { ...FINISHES[name], ...override };
  const m = new T.MeshPhysicalMaterial({
    name,
    color: s.color,
    metalness: s.metalness,
    roughness: s.roughness,
    clearcoat: s.clearcoat ?? 0,
    clearcoatRoughness: 0.18,
    envMapIntensity: s.envMapIntensity ?? 1,
    vertexColors: true, // baked ambient occlusion
  });
  // Already finished: the generic pass in realism.ts would add UV-mapped
  // grain, and these meshes have no UVs.
  m.userData[REALISM_FLAG] = true;
  const wear = { value: s.wear ?? 0 };
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uWear = wear;
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'varying vec3 vObj;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position * vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));');
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `varying vec3 vObj;\nuniform float uWear;\n${NOISE}\nvoid main() {`)
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float smudge = fNoise(vObj * 6.) * .4 + fNoise(vObj * 21.) * .35 + fNoise(vObj * 80.) * .25;
        roughnessFactor = clamp(roughnessFactor + (smudge - .5) * 2. * uWear, .05, 1.);`,
      );
  };
  m.customProgramCacheKey = () => 'modelFinish';
  return m;
}

/** Self-lit part. Not tone mapped, so the section accent stays pure. */
export function makeGlow(color: T.ColorRepresentation, power = 1) {
  const m = new T.MeshBasicMaterial({ name: 'glow', toneMapped: false });
  m.color.set(color).multiplyScalar(power);
  m.userData[REALISM_FLAG] = true;
  return m;
}

/**
 * Swap the exported materials for finished ones. One material is shared by all
 * parts with the same finish, unless `special` supplies one for that name.
 */
export function applyFinishes(
  root: T.Object3D,
  special: Record<string, T.Material>,
  override: Record<string, Partial<FinishSpec>> = {},
) {
  const made = new Map<string, T.Material>(Object.entries(special));
  root.traverse((o) => {
    const mesh = o as T.Mesh;
    if (!mesh.isMesh) return;
    const old = mesh.material as T.Material;
    let next = made.get(old.name);
    if (!next) {
      if (!FINISHES[old.name]) throw new Error(`${mesh.name} has unknown finish "${old.name}"`);
      next = makeFinish(old.name, override[old.name]);
      made.set(old.name, next);
    }
    old.dispose();
    mesh.material = next;
    const solid = next instanceof T.MeshPhysicalMaterial && !next.transparent;
    mesh.castShadow = solid;
    mesh.receiveShadow = solid;
  });
  return made;
}
