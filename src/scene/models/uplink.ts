import * as T from 'three';
import { PRODUCT_STUDIO } from '../realism';
import { chargeLiquid, pilotLamps, uplinkBeam } from './charge';
import { applyFinishes, makeGlow } from './finishes';
import { blownGlass, cutGlass } from './glassworks';
import { approach, bindNodes, disposeTree } from './loadModel';

/*
LOOK
genre:      explainer machine
references: K-41 klystron tube (glass sealed between metal flanges with copper discs), the site's own
            printer (glass jar, copper pipe, level that moves) and signal beacon (stepped base, light seam)
time/light: product studio; practicals: the charge in the chamber, the horn lamp, four pilot lamps
palette:    satin steel, dark steel, copper, and one accent, electric blue, which always means "your idea"
surfaces:   polished, satin and dark metal with procedural wear, thick glass, bubbling liquid, cut crystal
lens/move:  36 degree lens, still camera, still stand
motion:     on ones; cause first (level rises), result second (horn answers); rings never turn back
must not:   glow on everything, thin floating parts, rings that touch the chamber
*/

export const UPLINK_PARTS = ['ring_a', 'ring_b', 'ring_c', 'core', 'liquid', 'still_pilot', 'still_emitter'] as const;

export const UPLINK_STEPS = 4;

/** Foot and full height of the charge, matching the level marks on the glass. */
const LEVEL = { foot: 1.485, full: 1.44 } as const;
const degrees = Math.PI / 180;
/** Tilt of each ring in its roller blocks, where it starts, and its resting speed (radians a second). */
const RINGS = [
  { part: 'ring_a', tilt: 26 * degrees, from: 0, speed: 0.62 },
  { part: 'ring_b', tilt: -24 * degrees, from: 0.4, speed: -0.46 },
  { part: 'ring_c', tilt: -3 * degrees, from: 0.2, speed: 0.34 },
] as const;

/** Every control of the Uplink machine. At rest, on step 0, it is the still image. */
export function createUplink(model: T.Object3D) {
  const root = new T.Group();
  root.name = PRODUCT_STUDIO;
  root.add(model);
  const n = bindNodes(model, UPLINK_PARTS);
  const charge = chargeLiquid('#2f74ff');
  const pilots = pilotLamps('#4f93ff');
  const crystal = cutGlass('#cfe2ff', '#4f93ff');
  const horn = makeGlow('#8fbaff');
  const seam = makeGlow('#5b9bff');
  applyFinishes(
    model,
    {
      liquid: charge.material,
      pilot: pilots.material,
      cut: crystal.material,
      emitter: horn,
      glow: seam,
      bead: makeGlow('#a9cdff'),
      etch: makeGlow('#c9dcf7', 0.6),
      glass: blownGlass('#a9ccff', 0.75),
    },
    { satin: { color: '#aeb9cc', wear: 0.06 }, dark: { color: '#262c3a' } },
  );
  // The shadow is drawn once, so only what stands still may cast one.
  for (const { part } of RINGS) n[part].traverse((o) => void (o.castShadow = false));
  n.core.traverse((o) => void (o.castShadow = false));
  n.liquid.traverse((o) => void (o.castShadow = false));

  const beam = uplinkBeam('#5b9bff', 0.85);
  beam.mesh.position.y = 5.0;
  root.add(beam.mesh);

  // Practicals: the charge lights the rings and the dome, the horn lamp its own rim.
  const glow = new T.PointLight('#5b9bff', 0, 1.7, 2);
  const lamp = new T.PointLight('#a9cdff', 0, 1.6, 2);
  lamp.position.set(0, 5.2, 0);
  root.add(glow, lamp);

  const s = { fill: 0, fillTarget: 0, lit: 0, send: 0, sendTarget: 0, kick: 0, time: 0 };
  const turn = RINGS.map((r) => r.from as number);
  const spin = { x: 0.35, y: 0.5 };
  let step = -1;
  const top = new T.Vector3();
  const cold = new T.Color('#3f6fc4');
  const hot = new T.Color('#e4f0ff');

  const apply = () => {
    const level = LEVEL.foot + LEVEL.full * s.fill;
    n.liquid.scale.y = Math.max(0.02, s.fill);
    root.updateWorldMatrix(true, false);
    charge.uniforms.uTop.value = root.localToWorld(top.set(0, level, 0)).y;
    charge.uniforms.uTime.value = beam.uniforms.uTime.value = s.time;
    charge.uniforms.uGlow.value = 1 + s.kick * 0.5;
    // The idea floats on the charge: a real float bobs a little. Kept off the top flange.
    n.core.position.y = Math.min(3.15, level + 0.09 + Math.sin(s.time * 1.3) * 0.025);
    n.core.rotation.set(spin.x, spin.y, 0);
    RINGS.forEach((r, i) => n[r.part].rotation.set(r.tilt, turn[i], 0));
    pilots.uniforms.uLit.value = s.lit;
    const send = Math.min(1, s.send + s.kick * 0.8);
    beam.uniforms.uPower.value = send;
    beam.mesh.visible = send > 0.01;
    horn.color.copy(cold).lerp(hot, send);
    lamp.intensity = 0.5 + send * 3;
    glow.position.set(0, level - 0.2, 1.05);
    glow.intensity = 1 + s.fill * 1.6 + s.kick * 1.5;
  };

  const controls = {
    root,
    /** Submission step 0..3: how full the chamber is and how many pilot lamps are lit. The last one opens the horn. */
    setStep(next: number, snap = false) {
      const to = T.MathUtils.clamp(Math.round(next), 0, UPLINK_STEPS - 1);
      if (!snap && to > step) controls.pulse();
      step = to;
      s.fillTarget = (to + 1) / UPLINK_STEPS;
      s.sendTarget = to === UPLINK_STEPS - 1 ? 1 : 0;
      if (snap) {
        s.fill = s.fillTarget;
        s.send = s.sendTarget;
        s.lit = to + 1;
        apply();
      }
    },
    getLevel: () => s.fill,
    /** One burst: the rings run faster for a moment, always the same way, and the horn answers. */
    pulse(strength = 1) {
      s.kick = T.MathUtils.clamp(strength, 0, 1);
    },
    /** Turn of each ring so far, in radians. */
    getTurns: () => [...turn],
    setColor(color: T.ColorRepresentation) {
      charge.uniforms.uColor.value.set(color);
      pilots.uniforms.uColor.value.set(color);
      beam.uniforms.uColor.value.set(color);
      seam.color.set(color);
      glow.color.set(color);
    },
    update(dt: number) {
      s.time += dt;
      s.fill = approach(s.fill, s.fillTarget, 2.2, dt);
      s.lit = approach(s.lit, step + 1, 6, dt);
      s.send = approach(s.send, s.sendTarget, 2.4, dt);
      s.kick = approach(s.kick, 0, 1.3, dt);
      const pace = 0.8 + s.fill * 0.6 + s.kick * 2.2; // never below zero, so nothing turns back
      RINGS.forEach((r, i) => (turn[i] += r.speed * pace * dt));
      spin.y += 0.5 * pace * dt;
      apply();
    },
    dispose: () => disposeTree(root),
  };
  controls.setStep(0, true);
  return controls;
}
export type Uplink = ReturnType<typeof createUplink>;
