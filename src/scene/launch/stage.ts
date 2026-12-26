import * as T from 'three';
import modelUrl from '../../assets/models/rocket.glb?url';
import { loadModel } from '../models/loadModel';
import { createRocket } from '../models/rocket';
import { buildStudioScene } from '../realism';
import { createHand } from '../hand';
import { bakeReflections, Surface } from '../sharedRenderer';
import { pixelRatio } from '../sharpness';
import { createFlame, createGlow, createSmoke } from './exhaust';
import type { Flight, Pad } from './flight';
import { createPilot } from './pilot';
import { TILT, VEHICLE } from './vehicle';

/**
 * LOOK
 * genre:      night launch inside a dark, lavender web page
 * references: NASA photos KSC-06pp2751 and KSC-00pp1803 (night lift-offs, studied only): the jet is
 *             overexposed white and widens; the smoke is low, lumpy, lit from inside; the hull is lit from below
 * light:      key = the page's light beam (upper right), fill = studio panels, fire = the engine
 * palette:    near-black violet, lavender hull, violet fins, white-pink fire, blue veil
 * surfaces:   painted aluminium, chrome, dark deck: finishes.ts, wear in object space
 * camera:     orthographic, tipped 14 degrees, locked to the page; the vehicle is the only mover
 * motion:     heavy: hold, creep, accelerate; secondary action = masts and clamps falling away
 * must not:   leave the beam, hide words from someone who has stopped to read, vanish, or slip against the page
 */
export interface Quality {
  lite: boolean;
  pixelRatio: number;
}

export function pickQuality(): Quality {
  const lite =
    (navigator.hardwareConcurrency || 8) <= 4 ||
    window.matchMedia('(pointer: coarse)').matches ||
    window.innerWidth <= 680;
  // The boxes drawn here are small on a phone, whose screen shows every missing pixel.
  return { lite, pixelRatio: Math.min(pixelRatio(window.devicePixelRatio), lite ? 2 : 1.5) };
}

/** The part of the window worth drawing: a box round a point, cut to the window. Screen pixels, y down. */
export function frameOf(
  l: { viewWidth: number; viewHeight: number },
  x: number,
  y: number,
  width: number,
  height: number,
) {
  const left = Math.max(0, Math.floor(x - width / 2));
  const right = Math.min(l.viewWidth, Math.ceil(x + width / 2));
  const top = Math.max(0, Math.floor(y - height / 2));
  const bottom = Math.min(l.viewHeight, Math.ceil(y + height / 2));
  return { x: left, y: top, width: Math.max(1, right - left), height: Math.max(1, bottom - top) };
}

export async function createLaunchStage(
  /** Behind the words: the pad in view, and the rocket while it stands there. */
  groundCanvas: HTMLCanvasElement,
  /** Above the cards: the rocket in flight. */
  skyCanvas: HTMLCanvasElement,
  quality: Quality,
) {
  const model = await loadModel(modelUrl);
  const ground = new Surface(groundCanvas);
  const sky = new Surface(skyCanvas);
  ground.setPixelRatio(quality.pixelRatio);
  sky.setPixelRatio(quality.pixelRatio);

  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(0, 1, 0, -1, -4000, 4000);
  const { studio, dispose: disposeStudio } = buildStudioScene(new T.Color('#e9e2ff'), new T.Color('#9b7cf0'), true);
  const env = await bakeReflections(studio, quality.lite ? 64 : 128).finally(disposeStudio);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.9;
  const key = new T.DirectionalLight('#f3ecff', 1.9);
  key.position.set(3, 5, 5);
  const rim = new T.DirectionalLight('#8f6bff', 1.5);
  rim.position.set(-5, 1.5, -1);
  scene.add(key, rim);

  const rocket = createRocket(model, VEHICLE.centre);
  const padSpace = new T.Group(); // one unit = one model unit
  padSpace.rotation.x = TILT;
  padSpace.add(rocket.pad);
  const flightSpace = new T.Group();
  flightSpace.add(rocket.vehicle);
  const jetSpace = new T.Group(); // follows the nose, but not the roll
  scene.add(padSpace, flightSpace, jetSpace);

  const flame = createFlame();
  const halo = createGlow('#c9a8ff', 2.4);
  halo.mesh.renderOrder = 4;
  jetSpace.add(flame.mesh, halo.mesh);
  const splash = createGlow('#ffd9f4', 1.6);
  splash.mesh.rotation.x = -Math.PI / 2;
  splash.mesh.position.y = 0.03;
  splash.mesh.renderOrder = 1;
  padSpace.add(splash.mesh);
  // The engine really lights the hull, the deck and the masts. Distances are in pixels.
  const fire = new T.PointLight('#ffd6f2', 0, 0, 2);
  scene.add(fire);

  // Orbit ring: passes behind the vehicle and in front of it, as a ring should.
  const ring = new T.Mesh(
    new T.TorusGeometry(2.24, 0.014, 6, quality.lite ? 96 : 160),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      uniforms: { uTime: { value: 0 }, uFade: { value: 1 } },
      vertexShader: 'varying float vA;void main(){vA=atan(position.y,position.x);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying float vA;uniform float uTime,uFade;void main(){float s=fract(vA/6.28318-uTime*.11);
        float sweep=pow(s,5.);gl_FragColor=vec4(mix(vec3(.60,.50,.95),vec3(.86,.97,1.),sweep),(.34+.66*sweep)*uFade);
        #include <colorspace_fragment>
        }`,
    }),
  );
  ring.rotation.set(-1.18, 0.14, 0);
  ring.position.y = 1.85;
  padSpace.add(ring);

  // Soft shadow on the cards the vehicle flies over.
  const shadow = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      toneMapped: false,
      vertexShader: 'varying vec2 vP;void main(){vP=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 vP;void main(){float d=length(vP);gl_FragColor=vec4(.02,.012,.05,.5*pow(max(0.,1.-d),1.4));}',
    }),
  );
  shadow.renderOrder = -2;
  shadow.frustumCulled = false;
  scene.add(shadow);

  const pilot = createPilot();
  /** Turns the rocket about its own axis while it stands on the pad. */
  const hand = createHand();
  let flight: Flight | null = null;
  const smoke = createSmoke(
    quality.lite ? 60 : 76,
    quality.lite ? 18 : 22,
    (clock) => Math.min(2.4, Math.max(0, clock - 0.3) * 12),
    quality.lite ? 3 : 4,
  );
  padSpace.add(smoke.mesh);
  /** Shaders are compiled off the main thread; nothing is drawn before they are ready. */
  let compiled = false;
  const go = () => {
    compiled = true;
  };
  sky.compileAsync(scene, camera).then(go, go);

  let lastDraw = -Infinity;
  let lastScroll = NaN;
  let stoppedAt = -Infinity;
  let shade = 1;
  let lastTime = NaN;
  let slow = 0;
  let thinned = false;
  const live = { ground: false, sky: false };
  const turn = new T.Quaternion();
  const spin = new T.Quaternion();
  const lean = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), TILT);
  const Y = new T.Vector3(0, 1, 0);
  const Z = new T.Vector3(0, 0, 1);

  /** `slide`: page scroll for the canvas that lies on the page, 0 for the one that lies on the window. */
  const draw = (surface: Surface, box: ReturnType<typeof frameOf>, slide = 0) => {
    surface.setSize(box.width, box.height);
    camera.left = box.x;
    camera.right = box.x + box.width;
    camera.top = -box.y;
    camera.bottom = -box.y - box.height;
    camera.updateProjectionMatrix();
    surface.domElement.style.transform = `translate(${box.x}px,${box.y + slide}px)`;
    surface.render(scene, camera);
  };
  const wipe = (which: 'ground' | 'sky') => {
    if (live[which]) (which === 'sky' ? sky : ground).clear();
    live[which] = false;
  };

  return {
    hand,
    /** New page layout: new route and pads. */
    setFlight(next: Flight) {
      flight = next;
      pilot.setFlight(next);
      lastDraw = -Infinity;
    },
    /** Draw for this page scroll. Called from the page's one animation loop. False until it can draw. */
    frame(now: number, scroll: number, time = 0) {
      if (!flight || !compiled) return false;
      const l = flight.layout;
      const dt = Number.isNaN(lastTime) ? 0 : Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;
      const pose = pilot.step(dt, scroll, time);
      if (!pose) return false;
      const u = pose.unit;
      hand.step(dt);
      const seen = (pad: Pad) => {
        const deck = pad.y - scroll;
        return deck > -3.4 * pad.unit && deck < l.viewHeight + 4.5 * pad.unit;
      };
      // Never both: the page is far longer than the window.
      const which = seen(l.dock) && !(pose.at === 'pad' && seen(l.pad)) ? 'dock' : seen(l.pad) ? 'pad' : null;
      const data = skyCanvas.dataset;
      data.phase = pose.at;
      data.heading = String(Math.round((pose.heading * 180) / Math.PI));
      data.spot = [pose.x, pose.y, u].map((v) => v.toFixed(1)).join(',');

      // Standing on a pad with nothing burning, it needs few frames.
      const quiet = pose.throttle === 0 && pose.smoke === 0 && !hand.moving;
      const rest = quiet ? 90 : quality.lite && pose.at === 'air' ? 25 : 15;
      if (now - lastDraw < rest) return true;
      if (quality.lite && !quiet && !thinned) {
        // A phone that cannot keep up gets a simpler cloud and fewer pixels.
        const gap = now - lastDraw;
        slow = gap > 48 && gap < 400 ? slow + 1 : Math.max(0, slow - 0.5);
        if (slow > 14) {
          thinned = true;
          smoke.thin(0.55);
          sky.setPixelRatio(Math.min(1.5, quality.pixelRatio));
          ground.setPixelRatio(Math.min(1.5, quality.pixelRatio));
        }
      }
      lastDraw = now;

      const s = now / 1000;
      const power = pose.throttle * (0.9 + 0.1 * Math.sin(s * 47) * Math.sin(s * 31));
      const home = which && pose.lift < 9 && (which === 'pad') === (pilot.smokeAt() === 'pad');
      const near = home ? Math.exp(-pose.lift * 0.75) : 0;

      // ---- the vehicle ----
      const jolt = pose.shake * Math.max(0.011 * u, 0.85);
      flightSpace.position.set(pose.x + Math.sin(s * 71) * jolt, -pose.y + Math.sin(s * 83 + 1) * jolt * 0.6, 0);
      const base = pose.at === 'air' ? null : l[pose.at];
      if (base) flightSpace.position.z = (VEHICLE.nozzle + VEHICLE.centre) * base.unit * Math.sin(TILT);
      flightSpace.scale.setScalar(u);
      turn.setFromAxisAngle(Z, -pose.heading);
      flightSpace.quaternion.copy(turn).multiply(lean).multiply(spin.setFromAxisAngle(Y, pose.roll + hand.yaw));
      jetSpace.position.copy(flightSpace.position);
      jetSpace.scale.setScalar(u);
      jetSpace.quaternion.copy(turn);
      rocket.setGimbal(Math.sin(s * 3.1) * 0.04 * power, Math.sin(s * 2.3) * 0.05 * power);

      const nozzle = -VEHICLE.centre * Math.cos(TILT);
      const strong = pose.at === 'air' ? 0 : 1;
      const full = 0.55 + pose.throttle * (0.95 + 1.9 * strong);
      // Near a pad the jet is stopped by the trench floor.
      const room = strong ? pose.lift + VEHICLE.nozzle + 0.42 : Infinity;
      const length = Math.min(full, room);
      flame.mesh.position.set(0, nozzle + 0.06, 0);
      flame.mesh.scale.set(0.95 + 0.4 * strong, length, 1);
      flame.uniforms.uTime.value = s % 60;
      flame.uniforms.uPower.value = Math.min(1, pose.throttle * 1.6);
      flame.uniforms.uCut.value = length < full ? 1 : 0;
      halo.mesh.position.set(0, nozzle - 0.15, 0.4);
      halo.mesh.scale.setScalar(1.3 + 1.5 * strong);
      halo.uniforms.uPower.value = power * 0.34;
      fire.position.set(
        pose.x - Math.sin(pose.heading) * 2.1 * u,
        -pose.y - Math.cos(pose.heading) * 2.1 * u,
        flightSpace.position.z + 0.9 * u,
      );
      fire.intensity = power * 2.6 * u * u;
      shadow.position.set(pose.x + 0.5 * u, -pose.y - 0.75 * u, -900);
      shadow.scale.set(1.15 * u, 2.5 * u, 1);
      shadow.quaternion.copy(turn);

      // ---- the pad in view, behind the page's words ----
      const inside = pose.at !== 'air' && pose.at === which;
      padSpace.visible = which !== null;
      shadow.visible = false;
      flightSpace.visible = jetSpace.visible = inside;
      if (which) {
        const pad = l[which];
        const deck = pad.y - scroll;
        padSpace.position.set(pad.x, -deck, 0);
        padSpace.scale.setScalar(pad.unit);
        rocket.setRelease(pose.open[which]);
        rocket.setHeat(power * Math.max(near, home ? 0.15 : 0));
        // The dock's lights wake up when the rocket is down.
        rocket.setColor(which === 'pad' ? '#cbb8ff' : pose.open.dock < 0.5 ? '#ffe3b0' : '#6f63a8');
        splash.uniforms.uPower.value = power * near * 1.1;
        ring.visible = which === 'pad';
        ring.material.uniforms.uTime.value = s % 1000;
        ring.material.uniforms.uFade.value = 1 - pose.open.pad * 0.85;
        smoke.mesh.visible = pose.smoke > 0 && pilot.smokeAt() === which;
        smoke.uniforms.uClock.value = pose.smoke;
        smoke.uniforms.uTime.value = s % 1000;
        smoke.uniforms.uFire.value = power * (0.25 + 0.75 * near);
        smoke.uniforms.uLift.value = Math.min(pose.lift, 9);
        smoke.uniforms.uDust.value = which === 'dock' ? 1 : 0;
        // This canvas lies on the page and scrolls with it, so the pad cannot slip between two
        // drawings. That is why the box is not cut to the window, only to the page.
        const size = 11.4 * pad.unit;
        const above = Math.max(0, pad.y - 8 * pad.unit);
        const below = Math.min(l.end + l.viewHeight, above + size);
        const box = frameOf(l, pad.x, 0, 10.4 * pad.unit, 1);
        draw(ground, { ...box, y: above - scroll, height: below - above }, scroll);
        live.ground = true;
      } else wipe('ground');

      // ---- in flight, above the cards ----
      if (!inside) {
        padSpace.visible = false;
        flightSpace.visible = jetSpace.visible = shadow.visible = true;
        // Someone who stops to read gets to read: the rocket thins out over words.
        if (scroll !== lastScroll) stoppedAt = now;
        lastScroll = scroll;
        const see = !pose.over ? 1 : now - stoppedAt > 350 ? 0.24 : 0.85;
        if (see !== shade) skyCanvas.style.opacity = String((shade = see));
        draw(sky, frameOf(l, pose.x, pose.y, 7.6 * u, 7.6 * u));
        live.sky = true;
      } else wipe('sky');
      return true;
    },
    /** True from the moment the clamps let go until it stands on the launch pad again. */
    away: () => pilot.state().launch > 1,
    dispose() {
      smoke.dispose();
      rocket.dispose();
      for (const m of [flame.mesh, halo.mesh, splash.mesh, ring, shadow]) {
        m.geometry.dispose();
        m.material.dispose();
      }
      env.dispose();
    },
  };
}
export type LaunchStage = Awaited<ReturnType<typeof createLaunchStage>>;
