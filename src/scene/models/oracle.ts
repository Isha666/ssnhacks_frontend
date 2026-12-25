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

const RINGS = ['outer', 'mid', 'inner'] as const;
/**
 * Calm speed of each ring, radians per second. Neighbours turn opposite ways, and
 * the three rates share no small ratio, so the rings seldom line up.
 */
export const RING_SPEED = { outer: 0.21, mid: -0.34, inner: 0.55 } as const;
/** How many times faster a push makes a ring, at its strongest. */
export const RING_PUSH = 4;
const TURN = Math.PI * 2;

/** Every control of the Oracle instrument. Angles in radians. */
export function createOracle(model: T.Object3D) {
  const root = new T.Group();
  root.name = PRODUCT_STUDIO;
  root.add(model);
  const n = bindNodes(model, ORACLE_PARTS);
  const stone = crystalMaterial();
  const light = makeGlow('#dfe6f0', 0.95);
  applyFinishes(model, { crystal: stone.material, glow: light });

  const pose: OraclePose = { outer: -0.38, mid: 0.65, inner: -0.5 };
  let speed = 1;
  /** Extra speed still to play out, and the one the rings feel, which follows it smoothly. */
  let kick = 0;
  let push = 0;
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
    /** Put the rings at exact angles. */
    setPose(next: Partial<OraclePose>) {
      Object.assign(pose, next);
      apply();
    },
    getPose: () => ({ ...pose }),
    /** Speed of rings and stone: 1 is calm, 0 stops them. They only ever turn their own way. */
    setSpin(factor: number) {
      speed = Math.max(0, factor);
    },
    /** Answer: a flash and a push along each ring's own way. Both fade in update(). */
    pulse(strength = 1) {
      pulse = T.MathUtils.clamp(strength, 0, 1);
      kick = pulse * RING_PUSH;
      apply();
    },
    setColor(color: T.ColorRepresentation) {
      accent = new T.Color(color);
      stone.uniforms.uTint.value.set(color);
      apply();
    },
    update(dt: number) {
      push = approach(push, kick, 5, dt);
      kick = approach(kick, 0, 1.3, dt);
      const turn = speed * (1 + push) * dt;
      for (const ring of RINGS) pose[ring] = (pose[ring] + RING_SPEED[ring] * turn) % TURN;
      n.crystal_pivot.rotation.y = (n.crystal_pivot.rotation.y + 0.35 * turn) % TURN;
      pulse = approach(pulse, 0, 1.9, dt);
      stone.uniforms.uTime.value += dt;
      apply();
    },
    dispose: () => disposeTree(root),
  };
}
export type Oracle = ReturnType<typeof createOracle>;
