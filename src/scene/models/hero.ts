import * as T from 'three';
import { random } from '../builders';
import { PRODUCT_STUDIO, REALISM_FLAG } from '../realism';
import { applyFinishes, makeGlow } from './finishes';
import { blownGlass, cutGlass, lightThread, litTowers, weaveUniforms, woven } from './glassworks';
import { bindNodes, disposeTree } from './loadModel';

/*
LOOK
genre:      glass and mechanism macro
references: Waterford and Celtic Crystal chandeliers (crystal reads as rows of bright points lit from
            close by; a turned metal canopy carries them), K-41 klystron tube (glass sealed into metal
            flanges), the site's own signal beacon (a light channel milled into chrome)
time/light: dark photo studio; practicals: canopy lamp ring, city windows, light channels
palette:    silver, lavender, brass, mint, warm windows (saved for the city)
surfaces:   polished and satin metal with procedural smudges, blown glass, cut crystal, lit curtain wall
lens/move:  36 degree lens, still camera; the city turns, the chandelier follows the pointer
motion:     on ones; the light climbs once, then pulses run up the strands (secondary)
must not:   plastic towers, empty first frame, a jump when the live scene replaces the still
*/

export const HERO_PARTS = ['city', 'still_chrome', 'still_glass', 'still_cut', 'still_thread', 'city_tower'] as const;

export const HERO_LIMITS = { yaw: 0.16, bottom: -4.1, top: 4.35 } as const;

/** 0 to 1 with no speed and no acceleration at either end. */
const glide = (x: number) => {
  const t = T.MathUtils.clamp(x, 0, 1);
  return t * t * t * (t * (6 * t - 15) + 10);
};

/** The show at a moment of the prop's own clock. At 0 it is the still image. */
export const heroPose = (time: number) => ({
  weave: glide(time / 2.8),
  city: time * 0.12,
  pulse: time * 0.16,
});

const SPARKS = 220;

/** The trail itself: sparks on a rising spiral behind one bright head. */
function lightTrail(color: T.ColorRepresentation) {
  const rand = random(912);
  const seeds = new Float32Array(SPARKS * 3);
  for (let i = 0; i < SPARKS; i++) seeds.set([i / (SPARKS - 1), rand(), rand()], i * 3);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(seeds, 3));
  // The contact shadow is sized from bounds, and sparks cast none.
  geometry.boundingBox = new T.Box3(new T.Vector3(-0.1, 0, -0.1), new T.Vector3(0.1, 0.1, 0.1));
  const uniforms = { uAt: { value: 0 }, uGlow: { value: 0 }, uRatio: { value: 1 }, uColor: { value: new T.Color(color) } };
  const material = new T.ShaderMaterial({
    name: 'trail',
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms,
    vertexShader: `uniform float uAt,uGlow,uRatio;varying float vA;
      void main(){
        float back=position.x*position.x*.3;float at=max(0.,uAt-back);float a=at*12.566+.6;
        vec3 p=vec3(cos(a)*2.05,mix(${HERO_LIMITS.bottom.toFixed(1)},${HERO_LIMITS.top.toFixed(1)},at),sin(a)*2.05);
        p+=(vec3(position.y,position.z,fract(position.y*7.))-.5)*(.05+position.x*.7);
        p.y-=position.x*position.x*.3*position.z;
        vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;
        float head=step(position.x,.0001);
        gl_PointSize=mix(9.+22.*position.y*position.y,230.,head)*uRatio/-v.z;
        // Never cut by the edge of the canvas.
        vA=uGlow*mix((1.-position.x)*1.6,1.,head)*smoothstep(4.7,4.2,abs(p.y));
      }`,
    fragmentShader: `uniform vec3 uColor;varying float vA;
      void main(){float r=length(gl_PointCoord-.5)*2.;float g=exp(-r*r*6.)*smoothstep(1.,.7,r);gl_FragColor=vec4(mix(uColor,vec3(1.),g*g),g*vA);}`,
  });
  const points = new T.Points(geometry, material);
  points.name = 'light_trail';
  points.frustumCulled = false;
  points.visible = false;
  return { points, uniforms };
}

/** Every control of the Hero chandelier. At rest, before any call, it is the still image. */
export function createHero(model: T.Object3D) {
  const root = new T.Group();
  root.name = PRODUCT_STUDIO;
  root.add(model);
  const n = bindNodes(model, HERO_PARTS);
  const weave = weaveUniforms('#cbb0ff');
  const crystal = cutGlass('#efe6ff');
  const towers = litTowers();
  const thread = lightThread('#c9a8ff', weave);
  const lamp = makeGlow('#eadcff', 1);
  const park = new T.MeshStandardMaterial({ name: 'park', color: '#3f9a80', roughness: 0.85, vertexColors: true });
  park.userData[REALISM_FLAG] = true;
  const glass = blownGlass('#d9c8ff');
  const finishes = applyFinishes(
    model,
    { cut: crystal.material, tower: towers.material, thread: thread.material, lamp, park, glass },
    { chrome: { color: '#e6dff6', metalness: 0.94 }, satin: { color: '#b9b0cf' } },
  );
  for (const [name, m] of finishes) if (name !== 'thread') woven(m, weave);

  const trail = lightTrail('#c9a8ff');
  root.add(trail.points);

  // Practicals: the canopy ring lights the crystal, the windows light the globe,
  // and the head of the trail lights whatever it passes.
  const canopy = new T.PointLight('#e2d2ff', 1.6, 2.2, 2);
  canopy.position.set(0, 2.6, 0.5);
  const city = new T.PointLight('#ffd6a6', 0.5, 1.4, 2);
  city.position.set(0, 0.1, 0.75);
  const spark = new T.PointLight('#cdb0ff', 0, 2.4, 2);
  root.add(canopy, city, spark);

  const p = new T.Vector3();
  return {
    root,
    /** The trail of light: 0 below the finial, 1 above the crown. At both ends the chandelier is whole. */
    setWeave(progress: number) {
      const at = T.MathUtils.clamp(progress, 0, 1);
      const lit = T.MathUtils.smoothstep(at, 0, 0.12) * (1 - T.MathUtils.smoothstep(at, 0.88, 1));
      const y = T.MathUtils.lerp(HERO_LIMITS.bottom, HERO_LIMITS.top, at);
      const turn = at * Math.PI * 4 + 0.6;
      spark.position.set(Math.cos(turn) * 2.05, y, Math.sin(turn) * 2.05);
      spark.intensity = lit * 3;
      trail.points.visible = lit > 0;
      trail.uniforms.uAt.value = at;
      trail.uniforms.uGlow.value = lit * .64;
      root.updateWorldMatrix(true, false);
      weave.uWeaveY.value = root.localToWorld(p.set(0, y, 0)).y;
      weave.uWeave.value = lit;
    },
    /** Turn of the glass city on its stem, in radians. */
    setCity(turn: number) {
      n.city.rotation.y = turn;
    },
    /** Where the pulses are on the strands: any number, one lap per whole step. */
    setPulse(at: number) {
      thread.uniforms.uHead.value = at - Math.floor(at);
    },
    /** Turn the whole chandelier on its hook, in radians, within its limit. */
    setYaw(yaw: number) {
      root.rotation.y = T.MathUtils.clamp(yaw, -HERO_LIMITS.yaw, HERO_LIMITS.yaw);
    },
    /** Lamps, windows and strands together: 1 is normal. */
    setLevel(level: number) {
      const l = Math.max(0, level);
      towers.power.value = crystal.light.value = thread.uniforms.uLevel.value = l;
      canopy.intensity = 1.6 * l;
      city.intensity = 0.5 * l;
      lamp.color.set('#eadcff').multiplyScalar(l);
    },
    /** Colour of the trail, the strands and the canopy lamp. */
    setColor(color: T.ColorRepresentation) {
      thread.uniforms.uColor.value.set(color);
      trail.uniforms.uColor.value.set(color);
      weave.uWeaveTint.value.set(color);
      spark.color.set(color);
    },
    setPixelRatio(ratio: number) {
      trail.uniforms.uRatio.value = ratio;
    },
    dispose: () => disposeTree(root),
  };
}
export type Hero = ReturnType<typeof createHero>;

