import * as T from 'three';
import { REALISM_FLAG } from '../realism';

/** Glass and light for the Hero chandelier: cut crystal, lit towers, and the woven reveal. */

/** The band of light that weaves surfaces into threads and back. Heights are in world units. */
export function weaveUniforms(tint: T.ColorRepresentation) {
  return {
    uWeaveY: { value: -99 },
    uWeaveBand: { value: 0.42 },
    uWeave: { value: 0 },
    uWeaveTint: { value: new T.Color(tint) },
  };
}
export type Weave = ReturnType<typeof weaveUniforms>;

export const WEAVE_VERTEX = `varying vec3 vWeave;`;
export const WEAVE_FRAGMENT = `varying vec3 vWeave;
uniform float uWeaveY, uWeaveBand, uWeave;
uniform vec3 uWeaveTint;
float weaveThread(float a) { return abs(fract(a) - .5) * 2.; }
/** Cuts the surface down to two sets of crossing threads near the light; returns the glow. */
float weaveCut() {
  if (uWeave < .001) return 0.;
  float near = uWeave * (1. - smoothstep(.3, 1., abs(vWeave.y - uWeaveY) / uWeaveBand));
  if (near < .001) return 0.;
  float turn = atan(vWeave.z, vWeave.x) * 4.7746; // 30 threads round
  float thread = max(weaveThread(turn + vWeave.y * 9.), weaveThread(turn - vWeave.y * 9.));
  // Trace the weave over the surface so the silhouette stays solid.
  return near * near * (.08 + .46 * smoothstep(.74, .96, thread));
}
`;

/** Add the woven reveal to a lit or unlit three.js material, keeping its own shader changes. */
export function woven<M extends T.Material>(m: M, weave: Weave): M {
  const before = m.onBeforeCompile.bind(m);
  const key = m.customProgramCacheKey();
  m.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer);
    Object.assign(shader.uniforms, weave);
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', `${WEAVE_VERTEX}\nvoid main() {`)
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWeave = (modelMatrix * vec4(transformed, 1.)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${WEAVE_FRAGMENT}\nvoid main() {\nfloat weaveGlow = weaveCut();`)
      .replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb += uWeaveTint * weaveGlow * 0.85;\n#include <tonemapping_fragment>');
  };
  m.customProgramCacheKey = () => `${key}|woven`;
  return m;
}

/**
 * Cut crystal with no transmission pass. Every facet bends the view ray, once
 * per colour, and looks up the studio there: that is what splits the light.
 * `heart` is a light held inside the stone.
 */
export function cutGlass(tint: T.ColorRepresentation, heart: T.ColorRepresentation = '#000000') {
  const light = { value: 1 };
  const m = new T.MeshPhysicalMaterial({
    name: 'cut',
    color: '#0a0910',
    roughness: 0.02,
    ior: 1.75,
    envMapIntensity: 2,
    flatShading: true,
  });
  m.userData[REALISM_FLAG] = true;
  const uTint = { value: new T.Color(tint) };
  const uHeart = { value: new T.Color(heart) };
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uCutTint: uTint, uCutLight: light, uCutHeart: uHeart });
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `uniform vec3 uCutTint, uCutHeart;\nuniform float uCutLight;
        vec3 bentLast(vec3 v, vec3 n) { return reflect(refract(-v, n, .62), normalize(vec3(-n.y, n.x, n.z))); }
        void main() {`)
      .replace(
        '#include <lights_fragment_begin>',
        `#include <lights_fragment_begin>
        #ifdef USE_ENVMAP
        // The back facet sends most of it round again. Mirrored about itself, a
        // direction looks the studio up exactly there.
        vec3 cutBack = normalize(vec3(normal.y, -normal.x, normal.z * 1.4));
        vec3 bentR = reflect(refract(-geometryViewDir, normal, .667), cutBack);
        vec3 bentG = reflect(refract(-geometryViewDir, normal, .641), cutBack);
        vec3 bentB = reflect(refract(-geometryViewDir, normal, .617), cutBack);
        vec3 cutSpread = vec3(getIBLRadiance(bentR, bentR, .12).r, getIBLRadiance(bentG, bentG, .12).g, getIBLRadiance(bentB, bentB, .12).b);
        // Real cut glass is mostly dark with a few facets that catch a lamp.
        vec3 cutLit = pow(cutSpread, vec3(1.5)) * 1.8;
        float cutFlash = pow(max(0., dot(bentLast(geometryViewDir, normal), normalize(vec3(-.35, .8, .5)))), 24.);
        float cutFace = dot(normal, geometryViewDir);
        totalEmissiveRadiance += uCutHeart * (.25 + .9 * cutFace * cutFace) * (.6 + cutSpread.g);
        totalEmissiveRadiance += uCutTint * (cutLit + cutFlash * 2.2) * uCutLight;
        #endif`,
      );
  };
  m.customProgramCacheKey = () => 'cutGlass';
  return { material: m, light };
}

/** Curtain-wall towers: dark reflective glass with rooms lit behind it. No textures or UVs. */
export function litTowers() {
  const power = { value: 1 };
  const m = new T.MeshPhysicalMaterial({
    name: 'tower',
    color: '#4a3f78',
    metalness: 0.55,
    roughness: 0.16,
    envMapIntensity: 1.5,
    vertexColors: true,
  });
  m.userData[REALISM_FLAG] = true;
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uRooms = power;
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'varying vec3 vWall;\nvarying vec3 vFace;\nvoid main() {')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vWall = position * vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
        vFace = normal;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        'void main() {',
        `varying vec3 vWall;\nvarying vec3 vFace;\nuniform float uRooms;
        float roomHash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
        void main() {`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        if (abs(vFace.y) < .5) {
          vec3 along = normalize(vec3(vFace.z, 0., -vFace.x));
          vec2 at = vec2(dot(vWall, along) / .0165, vWall.y / .026);
          vec2 room = floor(at), f = fract(at), soft = fwidth(at);
          vec2 pane = smoothstep(vec2(.1), vec2(.1) + soft, f) * smoothstep(vec2(.1), vec2(.1) + soft, 1. - f);
          float who = roomHash(room + floor(along.xz * 7.));
          float lit = smoothstep(.42, .5, who) * (.45 + .55 * roomHash(room * 1.7));
          vec3 warm = mix(vec3(1., .74, .42), vec3(.66, 1., .9), step(.8, roomHash(room + 9.)));
          float seen = clamp(1.2 - max(soft.x, soft.y), 0., 1.);
          totalEmissiveRadiance += warm * mix(.34, lit * pane.x * pane.y, seen) * uRooms * mix(.5, 1., vColor.r);
        }`,
      );
  };
  m.customProgramCacheKey = () => 'litTowers';
  return { material: m, power };
}

/** The light channel milled into each strand: a steady filament with pulses climbing it. */
export function lightThread(color: T.ColorRepresentation, weave: Weave) {
  const uniforms = {
    uHead: { value: 0 },
    uLevel: { value: 1 },
    uColor: { value: new T.Color(color) },
    ...weave,
  };
  const material = new T.ShaderMaterial({
    name: 'thread',
    toneMapped: false,
    uniforms,
    vertexShader: `varying vec2 vAt;varying float vAcross;${WEAVE_VERTEX}
      void main(){vAt=vec2(uv.x,floor(uv.y));vAcross=fract(uv.y)*4.-1.5;vec4 w=modelMatrix*vec4(position,1.);vWeave=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying vec2 vAt;varying float vAcross;uniform float uHead,uLevel;uniform vec3 uColor;
      ${WEAVE_FRAGMENT}
      void main(){
        float glow=weaveCut();
        float behind=fract(uHead-vAt.x+vAt.y/3.);
        float pulse=exp(-behind*9.)*smoothstep(0.,.02,behind);
        float ends=smoothstep(0.,.05,vAt.x)*smoothstep(1.,.95,vAt.x);
        float core=1.-abs(vAcross)*.75;
        vec3 c=mix(uColor,vec3(1.),core*(.55+.45*pulse))*(.7+.35*core+pulse*.5)*uLevel*mix(.4,1.,ends);
        gl_FragColor=vec4(c+uWeaveTint*glow,1.);
        #include <colorspace_fragment>
      }`,
  });
  material.userData[REALISM_FLAG] = true;
  return { material, uniforms };
}

/**
 * Blown glass seen against the page: clear face on, bright at the rim, and its
 * reflections stay at full strength however clear the glass is.
 */
export function blownGlass(tint: T.ColorRepresentation, rim = 0.6) {
  const m = new T.MeshPhysicalMaterial({
    name: 'glass',
    color: '#000000',
    roughness: 0.03,
    ior: 1.52,
    envMapIntensity: 1.5,
    transparent: true,
    depthWrite: false,
  });
  m.userData[REALISM_FLAG] = true;
  const uniforms = { uRimTint: { value: new T.Color(tint) }, uRim: { value: rim } };
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform vec3 uRimTint;\nuniform float uRim;\nvoid main() {')
      .replace(
        '#include <opaque_fragment>',
        `float edge = pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.);
        // Studio reflections only: a lamp inside would leave a stray bright dot.
        vec3 shine = reflectedLight.indirectSpecular + uRimTint * edge * uRim * .55;
        diffuseColor.a = clamp(max(edge * uRim, max(shine.r, max(shine.g, shine.b))), .012, 1.);
        outgoingLight = shine / diffuseColor.a;
        #include <opaque_fragment>`,
      );
  };
  m.customProgramCacheKey = () => 'blownGlass';
  return m;
}
