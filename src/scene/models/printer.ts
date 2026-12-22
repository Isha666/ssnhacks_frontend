import * as T from 'three';
import { random } from '../builders';
import { fresnelGlass } from '../labHardware';
import { PRODUCT_STUDIO, REALISM_FLAG } from '../realism';
import { applyFinishes, makeGlow } from './finishes';
import { approach, bindNodes, disposeTree } from './loadModel';

export const PRINTER_PARTS = [
  'platen',
  'paper_roll',
  'gear_a',
  'gear_b',
  'gear_c',
  'gear_d',
  'lid',
  'button',
  'knob',
  'ink',
  'float',
] as const;

export const PRINTER_LIMITS = {
  lid: 1.75,
  buttonTravel: 0.032,
  dial: 2.4,
  paperOut: [0.16, 1.62],
} as const;

const DECK_NORMAL = new T.Vector3(0, Math.cos((47 * Math.PI) / 180), Math.sin((47 * Math.PI) / 180));
const SLOT = new T.Vector3(-0.5, 1.5, 0.5);
const INK = { x: 1.08, z: -0.12, base: 1.74, height: 0.8 };
const PAPER = { width: 1.46, length: 1.8, rows: 40 };

function receiptTexture() {
  if (typeof document === 'undefined') return null; // unit tests
  const c = document.createElement('canvas');
  c.width = 876;
  c.height = 1080;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f6f1e6';
  // Torn leading edge, cut by the tear bar.
  g.beginPath();
  g.moveTo(0, c.height);
  g.lineTo(0, 10);
  for (let x = 0; x <= c.width; x += 12) g.lineTo(x, (x / 12) % 2 ? 0 : 12);
  g.lineTo(c.width, c.height);
  g.fill();

  g.fillStyle = '#1b1d22';
  g.textAlign = 'center';
  g.font = '700 82px Syne, sans-serif';
  g.fillText('SSN HACKS 1.0', 438, 150);
  g.font = '600 36px "Space Grotesk", sans-serif';
  g.fillStyle = '#4b4a48';
  g.fillText('REGISTRATION SLIP', 438, 214);
  g.setLineDash([14, 10]);
  g.strokeStyle = '#77736c';
  g.lineWidth = 3;
  for (const y of [262, 470]) {
    g.beginPath();
    g.moveTo(70, y);
    g.lineTo(806, y);
    g.stroke();
  }
  g.fillStyle = '#148a63';
  g.fillRect(120, 304, 636, 122);
  g.fillStyle = '#ffffff';
  g.font = '700 54px "Space Grotesk", sans-serif';
  g.fillText('TEAM REGISTERED', 438, 384);
  // Bar code: a fixed pattern, decoration only.
  const rand = random(70);
  g.fillStyle = '#1b1d22';
  for (let x = 130; x < 746; ) {
    const w = 3 + Math.floor(rand() * 4) * 3;
    g.fillRect(x, 520, w, 130);
    x += w + 4 + Math.floor(rand() * 3) * 4;
  }
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  t.userData.owned = true;
  return t;
}

/** Lettering for the plate on the front, in the site's display font. */
function nameplate() {
  const m = new T.MeshStandardMaterial({ color: '#e8f3ee', metalness: 0.6, roughness: 0.35, transparent: true });
  m.userData[REALISM_FLAG] = true;
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = 632;
    c.height = 144;
    const g = c.getContext('2d')!;
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '700 74px Syne, sans-serif';
    g.fillText('SSN HACKS', 316, 76);
    m.map = new T.CanvasTexture(c);
    m.map.colorSpace = T.SRGBColorSpace;
    m.map.anisotropy = 8;
    m.map.userData.owned = true;
  }
  const plate = new T.Mesh(new T.PlaneGeometry(0.79, 0.18), m);
  plate.name = 'nameplate_text';
  plate.position.set(1.08, 0.66, 1.2525);
  return plate;
}

/** The slip: a strip of paper bent along a curve, fed out of the slot by length. */
function createReceipt() {
  const geometry = new T.PlaneGeometry(PAPER.width, 1, 1, PAPER.rows);
  const material = new T.MeshStandardMaterial({
    map: receiptTexture(),
    roughness: 0.82,
    side: T.DoubleSide,
    alphaTest: 0.5,
    envMapIntensity: 0.6,
  });
  material.userData[REALISM_FLAG] = true;
  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'receipt';
  mesh.position.copy(SLOT);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;

  const feed = (out: number) => {
    const pos = geometry.attributes.position;
    const uv = geometry.attributes.uv;
    let y = 0;
    let z = 0;
    const step = out / PAPER.rows;
    for (let r = PAPER.rows; r >= 0; r--) {
      const along = (PAPER.rows - r) * step;
      const v = 1 - (out - along) / PAPER.length;
      for (const side of [0, 1]) {
        const i = r * 2 + side;
        pos.setXYZ(i, (side - 0.5) * PAPER.width, y, z);
        uv.setXY(i, side, v);
      }
      // Leaves the slot leaning back, then curls forward: memory of the roll.
      const lean = -0.2 + 0.42 * (along / PAPER.length) ** 1.5;
      y += Math.cos(lean) * step;
      z += Math.sin(lean) * step;
    }
    pos.needsUpdate = uv.needsUpdate = true;
    geometry.computeVertexNormals();
  };
  return { mesh, feed };
}

/** Every control of the registration printer. */
export function createPrinter(model: T.Object3D) {
  const root = new T.Group();
  root.name = PRODUCT_STUDIO;
  root.add(model);
  const n = bindNodes(model, PRINTER_PARTS);

  const inkMat = new T.MeshPhysicalMaterial({
    name: 'ink',
    color: '#067a55',
    roughness: 0.08,
    clearcoat: 1,
    emissive: '#0a8f63',
    emissiveIntensity: 0.4,
    envMapIntensity: 1.1,
  });
  inkMat.userData[REALISM_FLAG] = true;
  const smoked = fresnelGlass('#20302b', 0.42, 0.9);
  const led = makeGlow('#5ffad1');
  const amber = makeGlow('#ffbf5e', 0.9);
  const lampStrip = makeGlow('#d9fff0', 0.9);
  const roll = new T.MeshStandardMaterial({ name: 'roll', color: '#efe9dc', roughness: 0.9 });
  const finishes = applyFinishes(model, {
    ink: inkMat,
    smoked,
    led,
    amber,
    roll,
    glow: lampStrip,
    glass: fresnelGlass('#e4fff6', 0.07, 0.7),
  });
  const enamel = finishes.get('body') as T.MeshPhysicalMaterial;

  const receipt = createReceipt();
  root.add(receipt.mesh, nameplate());

  // Bubbles rising through the ink; they press against the glass to be seen.
  const rand = random(911);
  const seeds = Array.from({ length: 22 }, () => ({
    a: rand() * Math.PI * 2,
    r: 0.434 + rand() * 0.006,
    at: rand(),
    speed: 0.12 + rand() * 0.22,
    size: 0.006 + rand() * 0.011,
  }));
  const bubbles = new T.InstancedMesh(
    new T.SphereGeometry(1, 10, 8),
    makeGlow('#b6ffe6', 0.8),
    seeds.length,
  );
  bubbles.frustumCulled = false;
  root.add(bubbles);

  const s = { progress: 0, ink: 0.86, lid: 0, lidTarget: 0, dial: 0.35, press: 0, active: 0, idle: 0, time: 0 };
  const d = new T.Object3D();

  const apply = () => {
    const [min, max] = PRINTER_LIMITS.paperOut;
    const out = T.MathUtils.lerp(min, max, s.progress);
    receipt.feed(out);
    // The paper is what turns the drive: roller and supply roll follow its length.
    n.platen.rotation.x = -out / 0.13;
    n.paper_roll.rotation.x = -out / 0.4;
    const drive = out * 2.4 + s.idle;
    n.gear_a.rotation.z = drive;
    n.gear_b.rotation.z = (-drive * 20) / 14;
    n.gear_c.rotation.z = drive;
    n.gear_d.rotation.z = (-drive * 20) / 14;

    n.lid.rotation.x = -s.lid * PRINTER_LIMITS.lid;
    n.button.position.copy(home.button).addScaledVector(DECK_NORMAL, -s.press * PRINTER_LIMITS.buttonTravel);
    n.knob.quaternion.setFromAxisAngle(DECK_NORMAL, (0.5 - s.dial) * 2 * PRINTER_LIMITS.dial);

    n.ink.scale.y = Math.max(0.02, s.ink);
    n.float.position.y = INK.base + 0.02 + s.ink * INK.height;
    seeds.forEach((b, i) => {
      const life = (b.at + s.time * b.speed) % 1;
      d.position.set(INK.x + Math.cos(b.a) * b.r, INK.base + 0.03 + life * s.ink * INK.height * 0.94, INK.z + Math.sin(b.a) * b.r);
      d.scale.setScalar(b.size * Math.sin(Math.PI * Math.min(1, life * 1.15)));
      d.updateMatrix();
      bubbles.setMatrixAt(i, d.matrix);
    });
    bubbles.instanceMatrix.needsUpdate = true;
    led.color.set('#5ffad1').multiplyScalar(0.55 + 0.5 * s.active);
    amber.color.set('#ffbf5e').multiplyScalar(0.5 + 0.55 * s.active);
  };
  const home = { button: n.button.position.clone() };
  apply();

  const unit = (v: number) => T.MathUtils.clamp(v, 0, 1);
  return {
    root,
    /** Feed the slip: 0 = just the torn edge showing, 1 = fully printed. */
    setProgress(p: number) {
      s.progress = unit(p);
      apply();
    },
    /** Ink level in the reservoir, 0..1. The brass float rides on it. */
    setInk(level: number) {
      s.ink = unit(level);
      apply();
    },
    /** Swing the lid: 0 closed, 1 fully open. */
    open(amount = 1, snap = false) {
      s.lidTarget = unit(amount);
      if (snap) {
        s.lid = s.lidTarget;
        apply();
      }
    },
    /** Push the print button; it springs back in update(). */
    press() {
      s.press = 1;
      apply();
    },
    /** Dial position, 0..1. */
    setDial(p: number) {
      s.dial = unit(p);
      apply();
    },
    /** Machine at work: brighter lights and faster bubbles. */
    setActive(on: boolean) {
      s.active = on ? 1 : 0;
      apply();
    },
    setColor(color: T.ColorRepresentation) {
      enamel.color.set(color);
    },
    update(dt: number) {
      s.time += dt * (1 + s.active * 1.6);
      s.idle += dt * 0.25;
      s.lid = approach(s.lid, s.lidTarget, 5, dt);
      s.press = approach(s.press, 0, 7, dt);
      apply();
    },
    dispose: () => disposeTree(root),
  };
}
export type Printer = ReturnType<typeof createPrinter>;
