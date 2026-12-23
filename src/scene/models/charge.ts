import * as T from 'three';
import { REALISM_FLAG } from '../realism';

/** Light and liquid for the Uplink machine. All of it is computed: no textures. */

/** The charge in the chamber: deep at the foot, bright at the surface, bubbles always rising. */
export function chargeLiquid(color: T.ColorRepresentation) {
  const uniforms = {
    uTime: { value: 0 },
    uTop: { value: 0 },
    uGlow: { value: 1 },
    uColor: { value: new T.Color(color) },
  };
  const m = new T.MeshPhysicalMaterial({
    name: 'liquid',
    color: '#061436',
    roughness: 0.12,
    ior: 1.33,
    envMapIntensity: 0.7,
  });
  m.userData[REALISM_FLAG] = true;
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'varying vec3 vCharge;\nvoid main() {')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvCharge = (modelMatrix * vec4(transformed, 1.)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        'void main() {',
        `varying vec3 vCharge;\nuniform float uTime, uTop, uGlow;\nuniform vec3 uColor;
        float chargeHash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
        float chargeNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
          return mix(mix(chargeHash(i), chargeHash(i + vec2(1, 0)), f.x), mix(chargeHash(i + vec2(0, 1)), chargeHash(i + vec2(1, 1)), f.x), f.y); }
        /** One sheet of bubbles: each column climbs at its own speed. */
        float bubbles(vec2 at, float size) {
          float column = floor(at.x);
          at.y += 9. * chargeHash(vec2(column, 8.)) - uTime * (.5 + chargeHash(vec2(column, 3.)) * .9);
          vec2 cell = vec2(column, floor(at.y));
          float r = size * (.4 + .6 * chargeHash(cell + 7.));
          vec2 d = fract(at) - vec2(.3 + .4 * chargeHash(cell + 1.), .5);
          float q = length(d) / r;
          return step(.45, chargeHash(cell + 5.)) * (smoothstep(1., .8, q) * .35 + smoothstep(.35, 0., length(d / r + vec2(.3, -.35))));
        }
        void main() {`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float depth = max(0., uTop - vCharge.y);
        float round = atan(vCharge.x, vCharge.z);
        float facing = clamp(dot(normalize(vViewPosition), normal), 0., 1.);
        float drift = chargeNoise(vec2(round * 3. + uTime * .12, vCharge.y * 6. - uTime * .5));
        float body = .2 + .55 * exp(-depth * 3.2) + drift * drift * .3;
        float skin = smoothstep(.022, .004, depth);
        float foam = bubbles(vec2(round * 7., vCharge.y * 13.), .3) + bubbles(vec2(round * 13. + 4., vCharge.y * 23.), .28) * .6;
        vec3 lit = uColor * body * (.45 + .75 * facing) + vec3(.62, .84, 1.) * (skin * .75 + foam * .55 * facing);
        if (normal.y > .85) lit = uColor * .95 + vec3(.1, .16, .2);
        totalEmissiveRadiance += lit * uGlow;`,
      );
  };
  m.customProgramCacheKey = () => 'chargeLiquid';
  return { material: m, uniforms };
}

/** Pilot lamps: one lens per step (uv.x), dark glass until its step is reached. */
export function pilotLamps(color: T.ColorRepresentation) {
  const uniforms = { uLit: { value: 1 }, uColor: { value: new T.Color(color) } };
  const material = new T.ShaderMaterial({
    name: 'pilot',
    toneMapped: false,
    uniforms,
    vertexShader: `varying float vStep;varying vec3 vN,vV;
      void main(){vStep=floor(uv.x);vec4 w=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-w.xyz);gl_Position=projectionMatrix*w;}`,
    fragmentShader: `varying float vStep;varying vec3 vN,vV;uniform float uLit;uniform vec3 uColor;
      void main(){
        float on=smoothstep(0.,1.,uLit-vStep);
        float face=clamp(dot(normalize(vN),normalize(vV)),0.,1.);
        float glint=pow(clamp(dot(reflect(-normalize(vV),normalize(vN)),normalize(vec3(.4,.8,.5))),0.,1.),40.);
        vec3 off=uColor*(.05+.12*(1.-face));
        vec3 lamp=mix(uColor,vec3(.9,.96,1.),face*face*.8)*1.1;
        gl_FragColor=vec4(mix(off,lamp,on)+glint*.7,1.);
        #include <colorspace_fragment>
      }`,
  });
  material.userData[REALISM_FLAG] = true;
  return { material, uniforms };
}

/** The upward beam: rings of light that leave the horn and thin out before the picture ends. */
export function uplinkBeam(color: T.ColorRepresentation, height: number) {
  const uniforms = { uTime: { value: 0 }, uPower: { value: 0 }, uColor: { value: new T.Color(color) } };
  const geometry = new T.CylinderGeometry(0.42, 0.2, height, 28, 1, true);
  geometry.translate(0, height / 2, 0);
  const material = new T.ShaderMaterial({
    name: 'beam',
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    toneMapped: false,
    uniforms,
    vertexShader: `varying float vUp;varying vec3 vN,vV;
      void main(){vUp=uv.y;vec4 w=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-w.xyz);gl_Position=projectionMatrix*w;}`,
    fragmentShader: `varying float vUp;varying vec3 vN,vV;uniform float uTime,uPower;uniform vec3 uColor;
      void main(){
        float soft=pow(abs(dot(normalize(vN),normalize(vV))),1.6);
        float ring=pow(.5+.5*sin((uTime*.7-vUp*1.5)*6.283),5.);
        float fade=pow(1.-vUp,1.5);
        gl_FragColor=vec4(mix(uColor,vec3(1.),ring*.5),soft*fade*(.45+ring*1.2)*uPower);
        #include <colorspace_fragment>
      }`,
  });
  material.userData[REALISM_FLAG] = true;
  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'beam';
  return { mesh, uniforms };
}
