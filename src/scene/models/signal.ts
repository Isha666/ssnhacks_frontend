import * as T from 'three';
import { fresnelGlass } from '../labHardware';
import { PRODUCT_STUDIO, REALISM_FLAG } from '../realism';
import { applyFinishes, makeGlow } from './finishes';
import { approach, bindNodes, disposeTree } from './loadModel';

export const SIGNAL_PARTS = [
  'turntable',
  'signal_front',
  'signal_back',
  'lamp_rotor',
  'lamp_bulb',
  'lamp_lens',
] as const;

const LAMP_Y = 4.67;

/** Light pipe set into the tube: a steady core with pulses running around it. */
function signalMaterial() {
  const uniforms = {
    uHead: { value: 0 },
    uLevel: { value: 0.35 },
    uColor: { value: new T.Color('#6366f1') },
  };
  const material = new T.ShaderMaterial({
    name: 'signal',
    toneMapped: false,
    uniforms,
    vertexShader: `varying float vAt;varying vec3 vN,vV;
      void main(){vAt=uv.x;vec4 w=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-w.xyz);gl_Position=projectionMatrix*w;}`,
    fragmentShader: `varying float vAt;varying vec3 vN,vV;uniform float uHead,uLevel;uniform vec3 uColor;
      void main(){
        float behind=fract(uHead-vAt*2.);
        float pulse=exp(-behind*7.)*smoothstep(0.,.012,behind);
        float core=pow(max(0.,dot(normalize(vN),normalize(vV))),1.4);
        float power=.34+.5*uLevel+pulse*(.7+1.1*uLevel);
        vec3 c=uColor*power*(.55+.6*core)+vec3(.85,.88,1.)*pulse*core*(.45+.6*uLevel);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  });
  material.userData[REALISM_FLAG] = true;
  return { material, uniforms };
}

function glowSprite() {
  const size = 64;
  const data = new Uint8Array(size * size * 4).fill(255);
  for (let i = 0; i < size * size; i++) {
    const r = Math.hypot((i % size) + 0.5 - size / 2, Math.floor(i / size) + 0.5 - size / 2) / (size / 2);
    data[i * 4 + 3] = Math.round(255 * Math.max(0, 1 - r) ** 2.4);
  }
  const map = new T.DataTexture(data, size, size);
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  map.userData.owned = true;
  return new T.Sprite(
    new T.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }),
  );
}

export const SIGNAL_LIMITS = { yaw: Math.PI / 3 } as const;

/** Every control of the signal beacon. */
export function createSignal(model: T.Object3D) {
  const root = new T.Group();
  root.name = PRODUCT_STUDIO;
  root.add(model);
  const n = bindNodes(model, SIGNAL_PARTS);
  const pipe = signalMaterial();
  const lens = fresnelGlass('#dfe4ff', 0.16, 0.8);
  const bulb = makeGlow('#a5b4fc', 1);
  const seam = makeGlow('#a5b4fc', 0.9);
  applyFinishes(model, { signal: pipe.material, lens, bulb, glow: seam });

  const halo = glowSprite();
  halo.position.y = LAMP_Y;
  root.add(halo);
  const lamp = new T.PointLight('#a5b4fc', 0, 6, 2);
  lamp.position.y = LAMP_Y;
  root.add(lamp);

  const accent = new T.Color('#6366f1');
  const bright = new T.Color('#a5b4fc');
  let yaw = 0;
  let yawTarget = 0;
  let level = 0.35;
  let levelTarget = 0.35;
  let flash = 0;
  let speed = 0.32;
  let lampSpeed = 1.1;

  const apply = () => {
    const power = Math.min(1, level + flash);
    n.turntable.rotation.y = yaw;
    pipe.uniforms.uLevel.value = power;
    // The shutter hides the bulb once per turn, so the glow breathes with it.
    const open = 0.5 + 0.5 * Math.cos(n.lamp_rotor.rotation.y);
    const lit = (0.45 + 0.55 * open) * (0.55 + 0.75 * power);
    bulb.color.copy(bright).multiplyScalar(0.7 + lit * 0.6);
    halo.material.color.copy(accent).multiplyScalar(lit * 0.95);
    halo.scale.setScalar(1.5 + lit * 0.9);
    lamp.color.copy(bright);
    lamp.intensity = lit * 5;
    seam.color.copy(bright).multiplyScalar(0.65 + power * 0.35);
    pipe.uniforms.uColor.value.copy(accent);
  };
  apply();

  return {
    root,
    /** Turn the loop on its bearing, in radians (limited to 60 degrees each way). */
    setPose(next: { yaw: number }, snap = false) {
      yawTarget = T.MathUtils.clamp(next.yaw, -SIGNAL_LIMITS.yaw, SIGNAL_LIMITS.yaw);
      if (snap) {
        yaw = yawTarget;
        apply();
      }
    },
    getPose: () => ({ yaw }),
    /** Where the pulse is on the loop: 0..1 is one half lap. */
    setProgress(at: number) {
      pipe.uniforms.uHead.value = at - Math.floor(at);
    },
    /** Signal strength 0..1: brightness of the light pipe, lamp and base seam. */
    setLevel(next: number) {
      levelTarget = T.MathUtils.clamp(next, 0, 1);
    },
    /** One bright burst, for example when a message is sent. */
    pulse(strength = 1) {
      flash = T.MathUtils.clamp(strength, 0, 1);
      apply();
    },
    /** Pulse laps per second, and lamp shutter speed in radians per second. */
    setSpin(laps: number, shutter = lampSpeed) {
      speed = laps;
      lampSpeed = shutter;
    },
    setColor(color: T.ColorRepresentation) {
      accent.set(color);
      bright.set(color).lerp(new T.Color('#ffffff'), 0.45);
      apply();
    },
    update(dt: number) {
      yaw = approach(yaw, yawTarget, 2.4, dt);
      level = approach(level, levelTarget, 4, dt);
      flash = approach(flash, 0, 1.6, dt);
      n.lamp_rotor.rotation.y = (n.lamp_rotor.rotation.y + lampSpeed * dt) % (Math.PI * 2);
      pipe.uniforms.uHead.value = (pipe.uniforms.uHead.value + (speed + flash * 0.6) * dt) % 1;
      apply();
    },
    dispose: () => disposeTree(root),
  };
}
export type Signal = ReturnType<typeof createSignal>;
