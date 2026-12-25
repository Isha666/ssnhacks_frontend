import * as T from 'three';
import type { PendulumShape } from '../../motion/pendulums';
import { PRODUCT_STUDIO } from '../realism';
import { applyFinishes, makeGlow } from './finishes';
import { approach, bindNodes, disposeTree } from './loadModel';

/** The seven hanging pieces, left to right: rupee sign, 7, 0, comma, 0, 0, 0. */
const PIECES = [0, 1, 2, 3, 4, 5, 6] as const;
const COMMA = 3;

export const PRIZE_PARTS = [
  'lid_left',
  'lid_right',
  'laurel',
  'coin',
  ...PIECES.map((i) => `numeral_${i}` as const),
  ...PIECES.map((i) => `drop_${i}` as const),
  ...PIECES.map((i) => `wire_${i}` as const),
  ...PIECES.map((i) => `numeral_${i}_body` as const),
] as const;

export const PRIZE_LIMITS = { lid: 1.92, drop: 1.45, swing: 0.42 } as const;

/** Repeatable random numbers, so the coins sit in the same places every visit. */
function random(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** Every control of the prize gantry. Starts closed: lids shut, numerals up, no coins. */
export function createPrize(model: T.Object3D, coinCount = 18) {
  const root = new T.Group();
  root.name = PRODUCT_STUDIO;
  root.add(model);
  const n = bindNodes(model, PRIZE_PARTS);
  const amber = makeGlow('#ffbf30');
  applyFinishes(model, { amber });
  root.updateMatrixWorld(true);

  // Measured from the model, so the collisions always match what is drawn.
  const box = new T.Box3();
  const colliders: PendulumShape[] = PIECES.map((i) => {
    const pivot = n[`numeral_${i}`].getWorldPosition(new T.Vector3());
    box.setFromObject(n[`numeral_${i}_body`]);
    return {
      anchor: pivot.x,
      length: pivot.y - (box.min.y + box.max.y) / 2,
      width: box.max.x - box.min.x,
      height: box.max.y - box.min.y,
      mass: i === COMMA ? 0.25 : 1,
    };
  });
  const wires = PIECES.map((i) => {
    box.setFromObject(n[`wire_${i}`]);
    return box.max.y - box.min.y;
  });

  // One struck coin in the file, drawn many times.
  const fromCoin = n.coin.matrixWorld.clone().invert();
  const coins: T.InstancedMesh[] = [];
  n.coin.traverse((o) => {
    const src = o as T.Mesh;
    if (!src.isMesh) return;
    const geometry = src.geometry.clone().applyMatrix4(
      new T.Matrix4().multiplyMatrices(fromCoin, src.matrixWorld),
    );
    const mesh = new T.InstancedMesh(geometry, src.material, coinCount);
    mesh.name = `coins_${src.name}`;
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    coins.push(mesh);
    root.add(mesh);
  });
  n.coin.visible = false;
  const rnd = random(771);
  const seeds = Array.from({ length: coinCount }, (_, i) => ({
    angle: (i / coinCount) * Math.PI * 2 + rnd() * 0.5,
    radius: 3.4 + rnd() * 3.4,
    y: (rnd() - 0.5) * 5.2,
    depth: (rnd() - 0.5) * 3.2,
    scale: 0.22 + rnd() * 0.18,
    speed: 0.35 + rnd() * 0.35,
  }));

  let opened = 0;
  let openTarget = 0;
  let coinsOut = 0;
  let time = 0;
  const m = new T.Matrix4();
  const q = new T.Quaternion();
  const e = new T.Euler();
  const p = new T.Vector3();
  const v = new T.Vector3();

  const placeCoins = () => {
    seeds.forEach((s, i) => {
      const a = s.angle + time * 0.12 * s.speed;
      p.set(
        Math.cos(a) * s.radius * coinsOut,
        s.y * coinsOut + Math.sin(time * s.speed + i) * 0.22,
        Math.sin(a) * 1.8 + s.depth,
      );
      q.setFromEuler(e.set(time * s.speed + i, time * s.speed * 1.4 + i * 2, i));
      m.compose(p, q, v.setScalar(Math.max(1e-4, s.scale * coinsOut)));
      for (const c of coins) c.setMatrixAt(i, m);
    });
    for (const c of coins) {
      c.visible = coinsOut > 0.01;
      c.instanceMatrix.needsUpdate = true;
    }
  };
  const applyOpen = () => {
    const lids = Math.min(1, opened / 0.7);
    n.lid_right.rotation.z = -lids * PRIZE_LIMITS.lid;
    n.lid_left.rotation.z = lids * PRIZE_LIMITS.lid;
    const grown = T.MathUtils.smoothstep(opened, 0.35, 1);
    n.laurel.visible = grown > 0.01;
    n.laurel.scale.setScalar(Math.max(0.01, grown));
  };
  const setDrop = (i: number, progress: number) => {
    const at = T.MathUtils.clamp(progress, 0, 1);
    const lift = Math.min(PRIZE_LIMITS.drop, wires[i] * 0.9) * (1 - at);
    n[`drop_${i}` as 'drop_0'].position.y = dropRest[i] + lift;
    n[`wire_${i}` as 'wire_0'].scale.y = (wires[i] - lift) / wires[i];
  };
  const dropRest = PIECES.map((i) => n[`drop_${i}`].position.y);

  applyOpen();
  PIECES.forEach((i) => setDrop(i, 0));
  placeCoins();

  return {
    root,
    colliders,
    /** Pedestal 0 (shut) to 1 (lids back, laurel raised). Eases there; `snap` jumps. */
    open(progress: number, snap = false) {
      openTarget = T.MathUtils.clamp(progress, 0, 1);
      if (snap) {
        opened = openTarget;
        applyOpen();
      }
    },
    /** Lower one numeral from the winch: 0 is up at the beam, 1 is hanging. */
    setDrop,
    /** Swing one numeral on its wire, in radians, limited so it stays under the beam. */
    setSwing(i: number, angle: number) {
      n[`numeral_${i}` as 'numeral_0'].rotation.z = T.MathUtils.clamp(
        angle,
        -PRIZE_LIMITS.swing,
        PRIZE_LIMITS.swing,
      );
    },
    /** Coins: 0 hidden, 1 orbiting at full spread. */
    setCoins(progress: number) {
      coinsOut = T.MathUtils.clamp(progress, 0, 1);
      placeCoins();
    },
    /** Colour of the winch lamp and pedestal light. */
    setColor(color: T.ColorRepresentation) {
      amber.color.set(color);
    },
    update(dt: number) {
      time += dt;
      if (Math.abs(openTarget - opened) > 1e-4) {
        opened = approach(opened, openTarget, 3.2, dt);
        applyOpen();
      }
      if (coinsOut > 0.01) placeCoins();
    },
    dispose() {
      for (const c of coins) c.dispose();
      disposeTree(root);
    },
  };
}
export type Prize = ReturnType<typeof createPrize>;
