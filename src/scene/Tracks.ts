import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TRACKS } from '../content/event';
import { fresnelGlass } from './labHardware';
import { applyFinishes, makeFinish, makeGlow } from './models/finishes';
import { approach, bindNodes, disposeTree } from './models/loadModel';
import { printed } from './models/printed';
import { PRODUCT_STUDIO } from './realism';

/** Moving parts of tracks.glb. The stand under the table never moves. */
export const TRACKS_PARTS = ['carousel', 'rotor', 'chain', 'pulse', 'crop', 'hat'] as const;

const TURN = Math.PI * 2;
const BAYS = TRACKS.length;
const STEP = TURN / BAYS;
const bay = (n: number) => ((Math.round(n) % BAYS) + BAYS) % BAYS;
/** Middle of the front bell. */
const BELL = { y: 1.45, z: 1.42 };
const FONT = '"Local Space Grotesk", "Space Grotesk", Arial, sans-serif';
/** Direction the turbine faces: out of its own bay, the fourth. */
export const ROTOR_AXIS = new T.Vector3(Math.sin(STEP * 3), 0, Math.cos(STEP * 3));
const PLATE = { width: 1.5, height: 0.32 };

/** One name plate per bell, drawn on one sheet. */
function plateTexture() {
  const [w, h] = [1024, 220];
  return printed(w, h * BAYS, (g) => {
    g.fillStyle = '#0a1518';
    g.fillRect(0, 0, w, h * BAYS);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    TRACKS.forEach((track, i) => {
      const y = i * h;
      g.fillStyle = track.accent;
      g.font = `700 50px ${FONT}`;
      g.fillText(`TRACK ${track.number}`, w / 2, y + 48);
      g.font = `700 106px ${FONT}`;
      const size = Math.min(106, (106 * (w - 50)) / g.measureText(track.title).width);
      g.font = `700 ${Math.floor(size)}px ${FONT}`;
      g.fillStyle = '#eefcfd';
      g.fillText(track.title, w / 2, y + 143);
    });
  });
}

/** The printed faces, lying on the plates of tracks.sculta (62 degrees, 2.25 out, 0.545 up). */
function plateFaces() {
  const parts = TRACKS.map((_, i) => {
    const g = new T.PlaneGeometry(PLATE.width, PLATE.height);
    const uv = g.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setY(k, (BAYS - 1 - i + uv.getY(k)) / BAYS);
    g.translate(0, 0, 0.033);
    g.rotateX((62 * Math.PI) / 180);
    g.translate(0, -2.25, 0.545);
    g.rotateZ(STEP * i);
    return g.rotateX(-Math.PI / 2);
  });
  const all = mergeGeometries(parts);
  parts.forEach((g) => g.dispose());
  return all;
}

/**
 * Every control of the Tracks laboratory: five instruments under glass on an
 * indexing table. Like a real tool changer the table only indexes one way, unless a hand turns it.
 */
export function createTracks(model: T.Object3D) {
  const root = new T.Group();
  root.name = PRODUCT_STUDIO;
  root.add(model);
  const n = bindNodes(model, TRACKS_PARTS);
  const accents = TRACKS.map((t) => new T.Color(t.accent));
  const leds = accents.map(() => makeGlow('#ffffff'));
  const seam = makeGlow('#42c9dc', 0.9);
  applyFinishes(
    model,
    {
      ...Object.fromEntries(leds.map((m, i) => [`led_${i}`, m])),
      glow: seam,
      glass: fresnelGlass('#d9fbff', 0.045, 0.55),
      cell: makeFinish('dark', { color: '#0b2140', metalness: 0.4, roughness: 0.14, clearcoat: 0 }),
    },
    {
      body: { color: '#0e4a56', metalness: 0.3, roughness: 0.27, clearcoat: 0 },
      dark: { color: '#2a303b', clearcoat: 0, wear: 0.05 },
      satin: { color: '#98a0ab' },
    },
  );
  const plates = new T.Mesh(plateFaces(), new T.MeshBasicMaterial({ map: plateTexture(), toneMapped: false }));
  plates.name = 'plate_print';
  n.carousel.add(plates);

  // The studio's window lamps on the front bell. They belong to the room, so they do not turn with the table.
  const panes = mergeGeometries(
    [[-0.95, 0.2], [0.72, 0.09]].map(([from, wide]) => {
      const g = new T.CylinderGeometry(0.684, 0.684, 1.12, 8, 1, true, from, wide * 2);
      return g.translate(0, BELL.y, BELL.z);
    }),
  );
  const shine = new T.Mesh(
    panes,
    new T.MeshBasicMaterial({ color: '#e6ffff', transparent: true, depthWrite: false, toneMapped: false }),
  );
  shine.name = 'shine';
  shine.renderOrder = 3;
  root.add(shine);

  let active = 0;
  let stops = 0; // the bay the table is going to, counted on from the start
  let flick = 0;
  const table = { at: 0, speed: 0 };
  /** Held or let go by hand: only then may the table also turn back. */
  let hand: 'off' | 'held' | 'free' = 'off';
  const focus: number[] = TRACKS.map((_, i) => (i === 0 ? 1 : 0));
  let rotor = 0;
  let chain = 0;
  let time = 0;
  const hatRest = n.hat.position.y;
  const swayAxis = new T.Vector3(Math.sin(4 * STEP), 0, Math.cos(4 * STEP));

  const apply = () => {
    n.carousel.rotation.y = -table.at * STEP;
    n.rotor.quaternion.setFromAxisAngle(ROTOR_AXIS, -rotor);
    n.chain.rotation.y = -chain;
    // Two short beats followed by a rest.
    const beat = time % 1.45;
    const pulse = (t: number) => Math.exp(-180 * t * t);
    n.pulse.scale.setScalar(1 + focus[0] * (0.42 * pulse(beat - 0.25) + 0.28 * pulse(beat - 0.49)));
    const lift = focus[1] * (0.5 - 0.5 * Math.cos(time * 2));
    n.hat.position.y = hatRest + 0.21 * lift;
    n.hat.rotation.y = 0.65 * lift;
    const wind = Math.sin(time * 1.9) + 0.35 * Math.sin(time * 3.2);
    n.crop.quaternion.setFromAxisAngle(swayAxis, wind * (0.025 + 0.065 * focus[4]));
    // Seen only while a bell stands under the lamps.
    const off = Math.abs(table.at - Math.round(table.at));
    shine.material.opacity = 0.2 * (1 - T.MathUtils.smoothstep(off, 0.02, 0.2));
    leds.forEach((m, i) => {
      const breath = 1 + 0.09 * Math.sin(time * 2.2);
      m.color.copy(accents[i]).multiplyScalar(0.3 + 0.75 * focus[i] * breath);
    });
  };
  apply();

  return {
    root,
    /** Bring a track to the front. The table takes the next bays in order until it gets there. */
    setTrack(index: number, snap = false) {
      const next = bay(index);
      if (next === active && !snap) return;
      hand = 'off';
      stops += (next - active + BAYS) % BAYS;
      active = next;
      if (!snap) return;
      Object.assign(table, { at: stops, speed: 0 });
      focus.forEach((_, i) => (focus[i] = i === active ? 1 : 0));
      apply();
    },
    /** True while the table travels, so the shadow has to follow it. */
    turning: () => hand === 'held' || table.at !== stops,
    /** Turn the table by hand, in radians; positive turns the front to the right. */
    drag(angle: number) {
      hand = 'held';
      const by = -angle / STEP;
      table.at += by;
      flick = by;
      apply();
    },
    /** Let go: the table finds the nearest bay, a flick carries it one further. Returns that track. */
    release() {
      if (hand !== 'held') return active;
      hand = 'free';
      stops = Math.round(table.at + Math.max(-0.6, Math.min(0.6, flick * 9)));
      flick = table.speed = 0;
      active = bay(stops);
      return active;
    },
    /** The track whose bell stands at this place, in the space of `root`. */
    trackAt(x: number, z: number) {
      return bay(table.at + Math.atan2(x, z) / STEP);
    },
    update(dt: number) {
      time += dt;
      // Critically damped: leaves and arrives gently, and never swings back.
      const k = 17;
      if (hand !== 'held') {
        const way = Math.sign(stops - table.at);
        table.speed += ((stops - table.at) * k - table.speed * 2 * Math.sqrt(k)) * dt;
        if (hand === 'off') table.speed = Math.max(0, table.speed);
        table.at += table.speed * dt;
        if (way && Math.sign(stops - table.at) !== way) table.at = stops;
      }
      // Within a tenth of a degree it has landed; the shadow can rest too.
      if (hand !== 'held' && Math.abs(stops - table.at) < 0.0015) Object.assign(table, { at: stops, speed: 0 });
      const near = 1 - T.MathUtils.smoothstep(Math.abs(stops - table.at), 0.05, 0.6);
      focus.forEach((v, i) => (focus[i] = approach(v, i === active ? near : 0, 6, dt)));
      rotor += dt * (0.7 + 2.2 * focus[3]);
      chain += dt * (0.18 + 0.4 * focus[2]);
      apply();
    },
    dispose: () => disposeTree(root),
  };
}
export type TracksLab = ReturnType<typeof createTracks>;
