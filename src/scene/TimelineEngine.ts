import * as T from 'three';
import { mesh, type Finishes } from './builders';
import { fresnelGlass } from './labHardware';
import { crystalDome, domeZAt, gearWheel, meshAngle, outerRadius, taperedHand } from './clockParts';
import { applyFinishes, makeFinish } from './models/finishes';
import { approach, bindNodes, disposeTree } from './models/loadModel';
import { printed, unshaded } from './models/printed';
import { PRODUCT_STUDIO, REALISM_FLAG } from './realism';

export interface TimelineMilestoneItem {
  id: string;
  label: string;
  date: string;
  confirmed: boolean;
}

/** Moving parts of timeline.glb. Everything else in it stands still. */
export const TIMELINE_PARTS = [
  'drum_0',
  'drum_1',
  'drum_2',
  'pinion_0',
  'pinion_1',
  'pinion_2',
] as const;

/** Tooth counts and places of the machine; timeline.sculta is cut to the same numbers. */
export const TIMELINE_GEARS = {
  ring: 60,
  pinion: 12,
  /** Direction from the drum axle down to the index shaft, about +X from +Y to +Z. */
  pinionAt: Math.PI / 2 + (57 * Math.PI) / 180,
  train: { module: 0.036, teeth: [40, 20, 30], x: [1.75, 1.42, 1.82], side: [1, 0, -1] },
} as const;

/** The still image shows this moment, and every visit starts from it. */
export const STILL_TIME = Date.UTC(2027, 0, 9, 4, 38, 36); // 10:08:36 in India

const TURN = Math.PI * 2;
const AXLE = 2.02;
const DRUMS = [-3.0, -1.55, -0.1];
const DRUM = { radius: 1.25, width: 1.3 };
const CLOCK_X = 3.35;
const DIAL = { z: 0.226, radius: 1.34 };
const FONT = '"Local Space Grotesk", "Space Grotesk", Arial, sans-serif';

function drumTokens(item: TimelineMilestoneItem, index: number): [string, string, string] {
  if (item.id === 'start') return ['09', '10', 'JAN 2027'];
  if (item.id === 'ppt') return ['01', 'PPT', 'PENDING'];
  if (item.id === 'finalists') return ['30', 'TEAMS', 'SHORTLIST'];
  if (item.id === 'submission') return ['04', 'BUILD', 'PENDING'];
  if (item.id === 'judging') return ['05', 'DEMO', 'PENDING'];
  if (item.id === 'closing') return ['06', 'FINALE', 'PENDING'];
  return [String(index + 1).padStart(2, '0'), 'EVENT', 'TBD'];
}

/** Drum angle that turns a milestone's row to the reading window. */
export const drumAngle = (milestone: number, count: number) => ((milestone + 0.5) / count) * TURN;

/** All three drums on one sheet: one row per drum, one cell per milestone. */
function drumTexture(milestones: readonly TimelineMilestoneItem[]) {
  const [cell, row] = [288, 288];
  return printed(cell * milestones.length, row * 3, (g) => {
    g.fillStyle = '#e9e2d6';
    g.fillRect(0, 0, cell * milestones.length, row * 3);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    milestones.forEach((item, index) =>
      drumTokens(item, index).forEach((value, slot) => {
        const [x, y] = [index * cell, slot * row];
        // Engraved row lines and a graduated edge, filled with ink.
        g.fillStyle = '#a3182b';
        g.fillRect(x - 1.5, y + 8, 3, row - 16);
        g.fillStyle = '#4a3f45';
        for (let k = 1; k < 12; k++) {
          const long = k === 6 ? 20 : 11;
          g.fillRect(x + (k * cell) / 12 - 1, y + 8, 2, long);
          g.fillRect(x + (k * cell) / 12 - 1, y + row - 8 - long, 2, long);
        }
        const lines = value === 'JAN 2027' ? ['JAN', '2027'] : [value];
        const wanted = lines.length > 1 ? 104 : value.length < 3 ? 180 : 132;
        g.font = `700 ${wanted}px ${FONT}`;
        const widest = Math.max(...lines.map((line) => g.measureText(line).width));
        const size = Math.floor(wanted * Math.min(1, (row - 40) / widest));
        g.save();
        g.translate(x + cell / 2, y + row / 2);
        g.rotate(Math.PI / 2);
        g.font = `700 ${size}px ${FONT}`;
        lines.forEach((line, k) => {
          const at = (k - (lines.length - 1) / 2) * size * 0.94 + size * 0.05;
          // A light lower lip makes the numerals sit in the surface.
          g.fillStyle = '#ffffff';
          g.fillText(line, 1.5, at + 2.5);
          g.fillStyle = '#17101a';
          g.fillText(line, 0, at);
        });
        g.restore();
      }),
    );
  });
}

/** Printed dial: crimson sunburst, minute track, four numerals, the time zone. */
function dialTexture() {
  const size = 768;
  const c = size / 2;
  return printed(size, size, (g) => {
    const bg = g.createRadialGradient(c, c * 0.8, 30, c, c, c);
    bg.addColorStop(0, '#5a1624');
    bg.addColorStop(0.6, '#2c0a13');
    bg.addColorStop(1, '#120407');
    g.fillStyle = bg;
    g.fillRect(0, 0, size, size);
    // Sunray brushing: two bright fans, as a real dial shows under one lamp.
    for (let i = 0; i < 720; i++) {
      const a = (i / 720) * TURN;
      const fan = Math.abs(Math.cos(a - 0.9)) ** 6;
      g.strokeStyle = `rgba(255,190,190,${(0.02 + 0.13 * fan) * (i % 2 ? 0.7 : 1)})`;
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(c, c);
      g.lineTo(c + Math.cos(a) * c, c + Math.sin(a) * c);
      g.stroke();
    }
    g.fillStyle = '#fbeff0';
    for (let i = 0; i < 60; i++) {
      g.save();
      g.translate(c, c);
      g.rotate((i / 60) * TURN);
      const five = i % 5 === 0;
      g.fillRect(five ? -3.5 : -1.75, -c * 0.965, five ? 7 : 3.5, c * (five ? 0.06 : 0.045));
      g.restore();
    }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `700 112px ${FONT}`;
    for (const [value, a] of [['12', 0], ['3', 1], ['6', 2], ['9', 3]] as const) {
      const angle = (a * Math.PI) / 2;
      g.fillText(value, c + Math.sin(angle) * c * 0.72, c - Math.cos(angle) * c * 0.72 + 6);
    }
    g.fillStyle = '#ff9aa6';
    g.font = `700 46px ${FONT}`;
    g.fillText('IST', c, c + c * 0.38);
    g.font = `700 32px ${FONT}`;
    g.fillStyle = '#f3dfe1';
    g.fillText('SSN HACKS', c, c - c * 0.36);
  });
}

/** Printed enamel. The rims and frame keep light off the top and bottom of a drum. */
function printMaterial(map: T.Texture | null, look: T.MeshStandardMaterialParameters) {
  const m = new T.MeshStandardMaterial({ map, ...look });
  m.userData[REALISM_FLAG] = true;
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      '#include <map_fragment>\ndiffuseColor.rgb *= mix(vec3(.16,.09,.1), vec3(1.), smoothstep(.05, .92, normalize(vNormal).z));',
    );
  };
  m.customProgramCacheKey = () => 'drumPrint';
  return m;
}

/** Light strips of the tesseract: a steady line with soft pulses running along it. */
function stripMaterial(color: T.ColorRepresentation) {
  const uniforms = { uTime: { value: 0 }, uColor: { value: new T.Color(color) } };
  const material = new T.ShaderMaterial({
    name: 'signal',
    toneMapped: false,
    uniforms,
    vertexShader: `varying float vAt;
      void main(){vec4 w=modelMatrix*vec4(position,1.);vAt=dot(w.xyz,vec3(1.3,1.7,1.1));gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying float vAt;uniform float uTime;uniform vec3 uColor;
      void main(){
        float pulse=pow(.5+.5*sin(vAt*2.2-uTime*2.1),3.);
        gl_FragColor=vec4(uColor*(.62+.38*pulse)+vec3(.4,.24,.24)*pulse,1.);
        #include <colorspace_fragment>
      }`,
  });
  material.userData[REALISM_FLAG] = true;
  return { material, uniforms };
}

/** Baked shading for a wheel: dark flanks and hub, a brushed cross on the face that shows it turning. */
function turnedShade(g: T.BufferGeometry) {
  const { position: p, normal: n } = g.attributes;
  const shade = new Uint8Array(p.count * 4).fill(255);
  g.computeBoundingSphere();
  for (let i = 0; i < p.count; i++) {
    const [x, y] = [p.getX(i), p.getY(i)];
    const out = Math.hypot(x, y) / g.boundingSphere!.radius;
    const cross = 0.5 + 0.5 * Math.cos(2 * Math.atan2(y, x));
    const value = n.getZ(i) > 0.5 ? (0.42 + 0.38 * out) * (0.72 + 0.5 * cross) : 0.3;
    shade.fill(Math.min(255, Math.round(255 * value)), i * 4, i * 4 + 3);
  }
  return g.setAttribute('color', new T.BufferAttribute(shade, 4, true));
}

export function indiaClockAngles(nowMs: number) {
  const istMs = nowMs + 19800000;
  const s = (istMs / 1000) % 60;
  const m = (istMs / 60000) % 60;
  const h = (istMs / 3600000) % 12;
  return {
    second: (s / 60) * TURN,
    minute: (m / 60) * TURN,
    hour: (h / 12) * TURN,
  };
}

interface Spring {
  at: number;
  speed: number;
}

/** A heavy part on a detent: starts gently, passes its stop a little, settles. */
function spring(s: Spring, target: number, stiffness: number, damping: number, dt: number) {
  s.speed += ((target - s.at) * stiffness - s.speed * 2 * damping * Math.sqrt(stiffness)) * dt;
  s.at += s.speed * dt;
}

/**
 * Every control of the time machine. The body, drums and pinions come from
 * timeline.glb; prints, dial, hands and the visible train are made here.
 * Without a model (unit tests) only the parts made here exist.
 *
 * Only the drums and their pinions turn both ways. The train and the hands
 * always run forward; a new milestone speeds them up for a moment.
 */
export function createTimelineEngine(
  f: Finishes,
  milestones: readonly TimelineMilestoneItem[],
  model?: T.Object3D,
) {
  const count = milestones.length;
  const root = new T.Group();
  root.name = PRODUCT_STUDIO;
  const strip = stripMaterial('#ff5265');
  const glow = f.glow('#ff5265', 1.05);

  const rollers: T.Object3D[] = [];
  const pinions: T.Object3D[] = [];
  let finishes = new Map<string, T.Material>();
  if (model) {
    root.add(model);
    const n = bindNodes(model, TIMELINE_PARTS);
    rollers.push(n.drum_0, n.drum_1, n.drum_2);
    pinions.push(n.pinion_0, n.pinion_1, n.pinion_2);
    finishes = applyFinishes(
      model,
      { signal: strip.material, glow },
      {
        body: { color: '#6a0d1c', metalness: 0.3, roughness: 0.27, clearcoat: 0 },
        dark: { clearcoat: 0 },
        satin: { color: '#8b8d99' },
        brass: { color: '#c89a50' },
      },
    );
  } else {
    for (const x of DRUMS) {
      const drum = new T.Group();
      drum.position.set(x, AXLE, 0);
      root.add(drum);
      rollers.push(drum);
    }
  }

  // Printed sleeves. One sheet and one material for all three drums.
  const sheet = printMaterial(drumTexture(milestones), { roughness: 0.46, envMapIntensity: 0.55 });
  rollers.forEach((drum, slot) => {
    const sleeve = new T.CylinderGeometry(DRUM.radius, DRUM.radius, DRUM.width, 72, 1, true);
    sleeve.rotateZ(Math.PI / 2);
    const uv = sleeve.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, (2 - slot + uv.getY(i)) / 3);
    mesh(sleeve, sheet, drum).receiveShadow = true;
  });

  // Clock head. Hands stay under the crystal everywhere they sweep.
  const clock = new T.Group();
  clock.position.set(CLOCK_X, AXLE, 0);
  root.add(clock);
  const face = printMaterial(dialTexture(), { roughness: 0.4, metalness: 0.15 });
  mesh(new T.CircleGeometry(DIAL.radius, 72), face, clock, 0, 0, DIAL.z);
  const dome = crystalDome(1.37, 0.17, 0.39);
  const lacquer = makeFinish('plastic', { color: '#fff4f2', roughness: 0.32 });
  const shade = new T.MeshBasicMaterial({ color: '#0a0204', transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false });
  const handSpecs = [
    { length: 0.74, width: 0.15, z: DIAL.z + 0.035, material: lacquer, cw: 0 },
    { length: 1.12, width: 0.105, z: DIAL.z + 0.065, material: lacquer, cw: 0 },
    { length: 1.2, width: 0.034, z: DIAL.z + 0.095, material: glow, cw: 0.065 },
  ];
  const shadows: T.Object3D[] = [];
  const hands = handSpecs.map(({ length, width, z, material, cw }, i) => {
    const pivot = new T.Group();
    clock.add(pivot);
    const shape = unshaded(taperedHand(length, width, 0.016, cw));
    mesh(shape, material, pivot, 0, 0, z);
    // The key light is up and to the right, so each hand shades the dial down-left.
    const drop = (z - DIAL.z) * 0.8;
    const shadow = mesh(shape, shade, clock, -drop, -drop, DIAL.z + 0.002 + i * 0.001);
    shadow.scale.z = 0.01;
    shadows.push(shadow);
    return pivot;
  });
  clock.userData.handClearance = Math.min(...handSpecs.map((h) => domeZAt(h.length, dome) - (h.z + 0.04)));
  const crystal = mesh(dome.geometry, fresnelGlass('#fff3f3', 0.05, 0.5), clock);
  crystal.renderOrder = 2;
  // The studio's window lamp, reflected in the crystal: a soft-edged arc near its rim.
  const glint = mesh(
    new T.RingGeometry(1.0, 1.25, 28, 1, 0.45, 0.95),
    new T.MeshBasicMaterial({ color: '#ffe9ec', transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false }),
    clock,
    0,
    0,
    0.5,
  );
  glint.renderOrder = 3;

  // One jewel lamp per milestone in the base panel; the active one is lit.
  const lamps = new T.InstancedMesh(new T.SphereGeometry(0.052, 10, 6), new T.MeshBasicMaterial({ toneMapped: false }), count);
  lamps.material.userData[REALISM_FLAG] = true;
  const place = new T.Matrix4();
  for (let i = 0; i < count; i++) lamps.setMatrixAt(i, place.makeTranslation(0.38 + (i - (count - 1) / 2) * 0.5, 0.385, 1.262));
  root.add(lamps);
  const [dim, lit] = [new T.Color('#4a0f18'), new T.Color('#ffb3bb')];
  const tint = new T.Color();

  // The visible train between the drums and the clock: 40, 20 and 30 teeth.
  const brass = finishes.get('brass') ?? makeFinish('brass');
  const copper = makeFinish('copper');
  const { module, teeth, x, side } = TIMELINE_GEARS.train;
  const reach = (k: number) => (module * (teeth[1] + teeth[k])) / 2;
  const axles = teeth.map((_, k) => {
    const dx = x[k] - x[1];
    return new T.Vector2(x[k], AXLE + side[k] * Math.sqrt(Math.max(0, reach(k) ** 2 - dx * dx)));
  });
  const rearGears = teeth.map((z, k) => {
    const wheel = mesh(turnedShade(gearWheel(z, outerRadius(z, module), 0.09)), k === 1 ? copper : brass, root, axles[k].x, axles[k].y, -0.56);
    wheel.castShadow = wheel.receiveShadow = true;
    return wheel;
  });
  const toward = (a: number, b: number) => Math.atan2(axles[b].y - axles[a].y, axles[b].x - axles[a].x);

  const drums: Spring[] = rollers.map(() => ({ at: drumAngle(0, count), speed: 0 }));
  // Extra whole turns of the hands: one per stop travelled, always forward.
  const wind: Spring = { at: 0, speed: 0 };
  let windTarget = 0;
  const drift = { hour: 0, minute: 0, second: 0 };
  const units = ['hour', 'minute', 'second'] as const;
  const levels: number[] = milestones.map((_, i) => (i === 0 ? 1 : 0));
  let target = 0;
  let drive = 0;
  let now = STILL_TIME;

  const apply = () => {
    rollers.forEach((drum, i) => {
      drum.rotation.x = drums[i].at;
      const { ring, pinion, pinionAt } = TIMELINE_GEARS;
      if (pinions[i]) pinions[i].rotation.x = meshAngle(drums[i].at, ring, pinion, pinionAt);
    });
    // Whole turns between stops, so at rest the hands always show the real time.
    const time = indiaClockAngles(now);
    units.forEach((k, i) => {
      const at = time[k] + drift[k] + wind.at * TURN * (i === 1 ? 2 : 1);
      hands[i].rotation.z = shadows[i].rotation.z = -at;
    });
    for (let i = 0; i < count; i++) lamps.setColorAt(i, tint.lerpColors(dim, lit, levels[i]));
    lamps.instanceColor!.needsUpdate = true;
    const first = meshAngle(drive, teeth[0], teeth[1], toward(0, 1));
    rearGears[0].rotation.z = drive;
    rearGears[1].rotation.z = first;
    rearGears[2].rotation.z = meshAngle(first, teeth[1], teeth[2], toward(1, 2));
  };
  apply();

  return {
    root,
    rollers,
    pinions,
    hands,
    rearGears,
    /** Roll every drum to a milestone, the short way round. */
    setMilestone(index: number, snap = false) {
      const next = T.MathUtils.clamp(Math.round(index), 0, count - 1);
      if (snap) {
        for (const d of drums) Object.assign(d, { at: drumAngle(next, count), speed: 0 });
      } else windTarget += Math.min(2, Math.abs(next - target));
      target = next;
      if (!snap) return;
      levels.forEach((_, i) => (levels[i] = i === target ? 1 : 0));
      apply();
    },
    /** Set the clock. Unless `snap`, the hands run forward to the new time. */
    setTime(ms: number, snap = false) {
      const [from, to] = [indiaClockAngles(now), indiaClockAngles(ms)];
      for (const k of units) {
        const behind = (((to[k] - from[k] - drift[k]) % TURN) + TURN) % TURN;
        drift[k] = snap ? 0 : -behind;
      }
      now = ms;
      apply();
    },
    /** Advance by `dt` seconds of motion while the clock follows `ms`. */
    update(dt: number, ms: number) {
      now = ms;
      for (const k of units) drift[k] = approach(drift[k], 0, 2.2, dt);
      levels.forEach((v, i) => (levels[i] = approach(v, i === target ? 1 : 0, 7, dt)));
      drums.forEach((d, i) => {
        const gap = drumAngle(target, count) - d.at;
        spring(d, d.at + Math.atan2(Math.sin(gap), Math.cos(gap)), 120 - i * 26, 0.8, dt);
      });
      spring(wind, windTarget, 22, 1, dt);
      wind.speed = Math.max(0, wind.speed);
      drive += dt * (0.18 + wind.speed * 0.7);
      strip.uniforms.uTime.value += dt;
      apply();
    },
    dispose: () => disposeTree(root),
  };
}
export type TimelineEngine = ReturnType<typeof createTimelineEngine>;
