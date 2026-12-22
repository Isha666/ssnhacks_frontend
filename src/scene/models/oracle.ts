import * as T from 'three';
import { applyFinishes, makeGlow } from './finishes';
import { approach, bindNodes, disposeTree } from './loadModel';
import { PRODUCT_STUDIO, REALISM_FLAG } from '../realism';

export const ORACLE_PARTS = [
  'gimbal_outer',
  'gimbal_mid',
  'gimbal_inner',
  'crystal_pivot',
  'crystal',
  'base_light',
] as const;

/**
 * Cut crystal without a transmission pass (which would render the scene twice
 * and turn black over this page's transparent canvas). Each flat facet bends
 * the view ray, and the bent ray is tested against a glowing heart inside the
 * stone, so the light breaks from facet to facet as the stone turns.
 */
function crystalMaterial() {
  const uniforms = {
    uTime: { value: 0 },
    uPulse: { value: 0 },
    uTint: { value: new T.Color('#edf1f6') },
    uDeep: { value: new T.Color('#2a3650') },
  };
  const m = new T.MeshPhysicalMaterial({
    name: 'crystal',
    color: '#0b0d12',
    metalness: 0,
    roughness: 0.03,
    ior: 2.1,
    envMapIntensity: 1.9,
    flatShading: true,
  });
  m.userData[REALISM_FLAG] = true;
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'varying vec3 vStone;\nvarying vec3 vEye;\nvoid main() {')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec3 stoneScale = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
        vStone = position * stoneScale;
        vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz * stoneScale;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        'void main() {',
        `varying vec3 vStone;\nvarying vec3 vEye;
        uniform float uTime, uPulse;\nuniform vec3 uTint, uDeep;
        float stoneFacet(vec3 p, vec3 rd, float turn) {
          // A second set of facets seen through the first: the far side of the stone.
          vec3 q = p + rd * .62;
          float a = atan(q.z, q.x) * 1.7507 + turn;
          return abs(fract(a) - .5) * 2. * (.55 + .45 * sin(q.y * 11. + floor(a) * 2.4));
        }
        void main() {`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        vec3 sN = normalize(cross(dFdx(vStone), dFdy(vStone)));
        vec3 sV = normalize(vStone - vEye);
        if (dot(sN, sV) > 0.) sN = -sN;
        vec3 spread;
        for (int i = 0; i < 3; i++) {
          vec3 rd = refract(sV, sN, 1. / (1.62 + float(i) * .035));
          float along = -dot(vStone, rd);
          float miss = length(vStone + rd * along);
          float heart = exp(-miss * miss * 34.) * 1.1 + exp(-miss * miss * 9.) * .12;
          float back = stoneFacet(vStone, rd, 0.);
          spread[i] = heart * (1. + uPulse * 1.6) + back * back * back * (.3 + uPulse * .4);
        }
        // Facets that happen to line up with a studio lamp flash white.
        float flash = pow(max(0., dot(reflect(sV, sN), normalize((vec3(.5, .75, .45))))), 60.);
        spread += flash * 1.4;
        totalEmissiveRadiance += mix(uDeep, uTint, clamp(spread, 0., 1.)) * (spread + .03);`,
      );
  };
  m.customProgramCacheKey = () => 'cutCrystal';
  return { material: m, uniforms };
}

export interface OraclePose {
  outer: number;
  mid: number;
  inner: number;
}

/** Every control of the Oracle instrument. Angles in radians. */
export function createOracle(model: T.Object3D) {
  const root = new T.Group();
  root.name = PRODUCT_STUDIO;
  root.add(model);
  const n = bindNodes(model, ORACLE_PARTS);
  const stone = crystalMaterial();
  const light = makeGlow('#dfe6f0', 0.95);
  applyFinishes(model, { crystal: stone.material, glow: light });

  const target: OraclePose = { outer: -0.38, mid: 0.65, inner: -0.5 };
  const pose = { ...target };
  let spin = 0.35;
  let kick = 0;
  let pulse = 0;
  let accent = new T.Color('#dfe6f0');

  const apply = () => {
    // Each ring only turns on the axis its bearings allow.
    n.gimbal_outer.rotation.set(pose.outer, 0, 0);
    n.gimbal_mid.rotation.set(0, pose.mid, 0);
    n.gimbal_inner.rotation.set(pose.inner, 0, 0);
    stone.uniforms.uPulse.value = pulse;
    light.color.copy(accent).multiplyScalar(0.8 + pulse * 0.35);
  };
  apply();

  return {
    root,
    /** Aim the three gimbal rings; they swing there on their bearings. */
    setPose(next: Partial<OraclePose>, snap = false) {
      Object.assign(target, next);
      if (snap) {
        Object.assign(pose, target);
        apply();
      }
    },
    getPose: () => ({ ...pose }),
    /** Resting speed of the crystal, radians per second. */
    setSpin(speed: number) {
      spin = speed;
    },
    /** Answer flash: 0 = calm, 1 = full. Fades by itself in update(). */
    pulse(strength = 1) {
      pulse = T.MathUtils.clamp(strength, 0, 1);
      kick = pulse * 5;
      apply();
    },
    setColor(color: T.ColorRepresentation) {
      accent = new T.Color(color);
      stone.uniforms.uTint.value.set(color);
      apply();
    },
    update(dt: number) {
      for (const k of ['outer', 'mid', 'inner'] as const) {
        pose[k] = approach(pose[k], target[k], k === 'outer' ? 1.6 : k === 'mid' ? 2.1 : 2.7, dt);
      }
      n.crystal_pivot.rotation.y += (spin + kick) * dt;
      kick = approach(kick, 0, 1.7, dt);
      pulse = approach(pulse, 0, 1.9, dt);
      stone.uniforms.uTime.value += dt;
      apply();
    },
    dispose: () => disposeTree(root),
  };
}
export type Oracle = ReturnType<typeof createOracle>;
