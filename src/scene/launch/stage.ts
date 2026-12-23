import * as T from 'three';
import modelUrl from '../../assets/models/rocket.glb?url';
import { loadModel } from '../models/loadModel';
import { createRocket } from '../models/rocket';
import { buildStudioScene } from '../realism';
import { sharedPmrem, Surface } from '../sharedRenderer';
import { createFlame, createGlow, createSmoke } from './exhaust';
import { TILT, VEHICLE, type Flight } from './flight';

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
 * must not:   cover words or labels, leave the beam, point anywhere but along its path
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
  // Cap the pixels, not just the ratio: a 2400 px wide window is sharp enough already.
  const byArea = Math.sqrt((lite ? 1.1e6 : 3.2e6) / (window.innerWidth * window.innerHeight));
  return { lite, pixelRatio: Math.max(0.75, Math.min(window.devicePixelRatio || 1, 1.5, byArea)) };
}

/** From `rest` to `target` as t goes 0 to 1, with no speed at either end. */
export function catchUp(rest: number, target: number, t: number) {
  if (t >= 1) return target;
  const p = Math.max(0, t);
  return rest + (target - rest) * p * p * p * (p * (p * 6 - 15) + 10);
}

/**
 * The part of the window worth drawing: the pad with its smoke and the climb
 * above it, or just the vehicle in flight. Screen pixels, y down.
 */
export function window3d(
  l: { viewWidth: number; viewHeight: number; padX: number; unit: number },
  pad: boolean,
  deck: number,
  x: number,
  y: number,
  unit: number,
) {
  const wide = pad ? 10.4 * l.unit : 7.4 * unit;
  const left = Math.max(0, Math.floor((pad ? l.padX : x) - wide / 2));
  const right = Math.min(l.viewWidth, Math.ceil((pad ? l.padX : x) + wide / 2));
  const top = Math.max(0, Math.floor(pad ? Math.min(deck - 7 * l.unit, y - 2.4 * unit) : y - wide / 2));
  const bottom = Math.min(l.viewHeight, Math.ceil(pad ? deck + 2 * l.unit : y + wide / 2));
  return { x: left, y: top, width: Math.max(1, right - left), height: Math.max(1, bottom - top) };
}

export async function createLaunchStage(canvas: HTMLCanvasElement, quality: Quality) {
  const model = await loadModel(modelUrl);
  const gl = new Surface(canvas);
  gl.setPixelRatio(quality.pixelRatio);

  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(0, 1, 0, -1, -4000, 4000);
  const { studio, dispose: disposeStudio } = buildStudioScene(new T.Color('#e9e2ff'), new T.Color('#9b7cf0'), true);
  const env = sharedPmrem().fromScene(studio, 0.02, 0.1, 100, { size: quality.lite ? 64 : 128 });
  disposeStudio();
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

  let flight: Flight | null = null;
  let smoke: ReturnType<typeof createSmoke> | null = null;
  /** Shaders are compiled off the main thread; nothing is drawn before they are ready. */
  let compiled = false;
  let shown = NaN;
  let since = NaN;
  let lastDraw = -Infinity;
  let lastTime = 0;
  let blank = true;
  let slow = 0;
  let thinned = false;
  const turn = new T.Quaternion();
  const spin = new T.Quaternion();
  const lean = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), TILT);
  const Y = new T.Vector3(0, 1, 0);
  const Z = new T.Vector3(0, 0, 1);

  return {
    /** New page layout: new path, new canvas size. */
    setFlight(next: Flight) {
      flight = next;
      const l = next.layout;
      if (smoke) {
        padSpace.remove(smoke.mesh);
        smoke.dispose();
      }
      smoke = createSmoke(
        quality.lite ? 30 : 76,
        quality.lite ? 9 : 22,
        (clock) => next.at(next.ignite + clock * l.viewHeight).lift,
        quality.lite ? 2 : 4,
      );
      if (thinned) smoke.thin(0.55);
      padSpace.add(smoke.mesh);
      if (!compiled) {
        const go = () => {
          compiled = true;
        };
        gl.compileAsync(scene, camera).then(go, go);
      }
      lastDraw = -Infinity;
    },
    /** Draw for this page scroll. Called from the page's one animation loop. False until it can draw. */
    frame(now: number, scroll: number, time: number) {
      if (!flight || !compiled) return false;
      const l = flight.layout;
      const dt = Math.min(0.1, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;
      // A mouse wheel jumps 100 px at a time: glide after it, never far behind.
      if (Number.isNaN(shown) || Math.abs(scroll - shown) > l.viewHeight * 1.5) shown = scroll;
      shown = scroll + (shown - scroll) * Math.exp(-dt / 0.11);
      const max = 0.3 * l.viewHeight;
      shown = Math.max(scroll - max, Math.min(scroll + max, shown));
      if (Math.abs(scroll - shown) < 0.2) shown = scroll;

      // Arriving mid-launch: start on the pad, as the still showed it, and catch up from rest.
      if (Number.isNaN(since)) since = shown > flight.ignite && shown < flight.gone ? now : -Infinity;
      const pose = flight.at(catchUp(flight.ignite, shown, (now - since) / 1400), time);
      const u = pose.unit;
      const deck = l.deckY - scroll;
      const y = pose.y - scroll;
      const padSeen = deck > -3.4 * l.unit && deck < l.viewHeight + 4.5 * l.unit;
      const craftSeen = u > 0.5 && pose.presence > 0.01 && y > -4.6 * u && y < l.viewHeight + 4.6 * u;
      canvas.dataset.phase = pose.phase;
      canvas.dataset.heading = String(Math.round((pose.heading * 180) / Math.PI));
      canvas.dataset.presence = pose.presence.toFixed(2);
      if (!padSeen && !craftSeen) {
        if (!blank) gl.clear();
        blank = true;
        return true;
      }

      // Nothing here needs 60 frames a second while the page is still.
      const moving = shown !== scroll || pose.shake > 0;
      const rest = pose.phase === 'ready' ? 90 : quality.lite ? 48 : 30;
      if (!moving && now - lastDraw < rest) return true;
      if (moving && quality.lite && !thinned) {
        // A phone that cannot keep up gets a simpler cloud and fewer pixels.
        const gap = now - lastDraw;
        slow = gap > 45 && gap < 400 ? slow + 1 : Math.max(0, slow - 0.5);
        if (slow > 14) {
          thinned = true;
          smoke?.thin(0.55);
          gl.setPixelRatio(Math.min(1, quality.pixelRatio));
        }
      }
      lastDraw = now;

      const s = now / 1000;
      const riding = pose.phase === 'beam';
      const near = riding ? 0 : Math.exp(-pose.lift * 0.75);
      const power = pose.throttle * (0.9 + 0.1 * Math.sin(s * 47) * Math.sin(s * 31));
      padSpace.visible = padSeen;
      padSpace.position.set(l.padX, -deck, 0);
      padSpace.scale.setScalar(l.unit);
      // Clamps and masts let go just before the vehicle moves.
      rocket.setRelease((pose.clock - 0.17) / 0.09);
      rocket.setHeat(riding ? power : power * Math.max(near, 0.2));
      rocket.setGimbal(Math.sin(s * 3.1) * 0.04 * power, Math.sin(s * 2.3) * 0.05 * power);

      const jolt = pose.shake * 0.011 * u;
      flightSpace.visible = jetSpace.visible = craftSeen;
      flightSpace.position.set(
        pose.x + Math.sin(s * 71) * jolt,
        -y + Math.sin(s * 83 + 1) * jolt * 0.6,
        (VEHICLE.nozzle + VEHICLE.centre) * l.unit * Math.sin(TILT),
      );
      flightSpace.scale.setScalar(u);
      turn.setFromAxisAngle(Z, -pose.heading);
      flightSpace.quaternion.copy(turn).multiply(lean).multiply(spin.setFromAxisAngle(Y, pose.roll));
      jetSpace.position.copy(flightSpace.position);
      jetSpace.scale.setScalar(u);
      jetSpace.quaternion.copy(turn);

      const nozzle = -VEHICLE.centre * Math.cos(TILT);
      const full = riding ? 1.7 : 1.1 + 2.5 * pose.throttle;
      // Near the pad the jet is stopped by the trench floor.
      const room = riding || pose.phase === 'turn' ? Infinity : pose.lift + VEHICLE.nozzle + 0.42;
      const length = Math.min(full, room);
      flame.mesh.position.set(0, nozzle + 0.06, 0);
      flame.mesh.scale.set(riding ? 0.95 : 1.35, length, 1);
      flame.uniforms.uTime.value = s % 60;
      flame.uniforms.uPower.value = pose.throttle;
      flame.uniforms.uCut.value = length < full ? 1 : 0;
      halo.mesh.position.set(0, nozzle - 0.15, 0.4);
      halo.mesh.scale.setScalar(riding ? 1.1 : 2.8);
      halo.uniforms.uPower.value = power * 0.3;
      splash.mesh.scale.setScalar(1.22);
      splash.uniforms.uPower.value = power * near * 1.1;
      fire.position.set(
        pose.x - Math.sin(pose.heading) * 2.1 * u,
        -y - Math.cos(pose.heading) * 2.1 * u,
        flightSpace.position.z + 0.9 * u,
      );
      fire.intensity = power * 2.6 * u * u;

      ring.material.uniforms.uTime.value = s % 1000;
      ring.material.uniforms.uFade.value = 1 - Math.min(1, Math.max(0, pose.clock / 0.2)) * 0.85;
      if (smoke) {
        smoke.mesh.visible = pose.clock > 0.06 && pose.clock < 1.1;
        smoke.uniforms.uClock.value = pose.clock;
        smoke.uniforms.uTime.value = s % 1000;
        smoke.uniforms.uFire.value = power * (0.25 + 0.75 * near);
        smoke.uniforms.uLift.value = pose.lift;
      }
      canvas.style.opacity = pose.presence.toFixed(3);
      const box = window3d(l, padSeen && pose.phase !== 'beam', deck, pose.x, y, u);
      gl.setSize(box.width, box.height);
      camera.left = box.x;
      camera.right = box.x + box.width;
      camera.top = -box.y;
      camera.bottom = -box.y - box.height;
      camera.updateProjectionMatrix();
      canvas.style.transform = `translate(${box.x}px,${box.y}px)`;
      gl.render(scene, camera);
      blank = false;
      return true;
    },
    dispose() {
      smoke?.dispose();
      rocket.dispose();
      for (const m of [flame.mesh, halo.mesh, splash.mesh, ring]) {
        m.geometry.dispose();
        m.material.dispose();
      }
      env.dispose();
    },
  };
}
export type LaunchStage = Awaited<ReturnType<typeof createLaunchStage>>;
