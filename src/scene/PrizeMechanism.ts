import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import {
  mergeGeometries,
  mergeVertices,
} from 'three/addons/utils/BufferGeometryUtils.js';
import glyphs from './prizeGlyphs.json';
import { mesh, random, roundedDisc, type Finishes } from './builders';

export function createPrizeMechanism(f: Finishes) {
  const root = new T.Group();
  const letters: T.Group[] = [];
  const drops: { payload: T.Group; wire: T.Mesh; length: number }[] = [];
  const colliders: {
    anchor: number;
    length: number;
    width: number;
    height: number;
    mass: number;
  }[] = [];

  const frame = f.chrome.clone();
  frame.color.set('#c5c2ce');
  frame.roughness = 0.28;
  frame.envMapIntensity = 0.85;

  // Real gold: saturated warm base, fully metallic, colour comes from
  // reflections (not a cream albedo plus self-glow, which read as plastic).
  const gold = new T.MeshPhysicalMaterial({
    color: '#f3c565',
    emissive: '#ffcf7a',
    emissiveIntensity: 0.05,
    metalness: 1,
    roughness: 0.2,
    clearcoat: 0.4,
    clearcoatRoughness: 0.1,
    envMapIntensity: 1.3,
  });

  const side = new T.MeshStandardMaterial({
    color: '#c99540',
    metalness: 1,
    roughness: 0.3,
  });

  const amber = f.glow('#ffbf30', 1.6);

  const amount = '₹70,000';
  const data = glyphs as Record<
    string,
    { d: string; advance: number; units: number }
  >;
  const total = [...amount].reduce(
    (sum, char) => sum + data[char].advance / data[char].units,
    0,
  );
  const scale = 9.25 / total;
  let advance = -4.625;

  for (const char of [...amount]) {
    const glyph = data[char];
    const width = (glyph.advance / glyph.units) * scale;
    const parsed = new SVGLoader().parse(
      `<svg xmlns="http://www.w3.org/2000/svg"><path d="${glyph.d}" fill="#ffffff" fill-rule="evenodd"/></svg>`,
    );
    const pivot = new T.Group();
    pivot.position.set(advance + width * 0.5, 3.55, 0);
    root.add(pivot);
    const payload = new T.Group();
    pivot.add(payload);

    const geometries: T.ExtrudeGeometry[] = [];
    for (const path of parsed.paths) {
      for (const shape of SVGLoader.createShapes(path)) {
        geometries.push(
          new T.ExtrudeGeometry(shape, {
            depth: glyph.units * 0.22,
            bevelEnabled: true,
            bevelThickness: glyph.units * 0.025,
            bevelSize: glyph.units * 0.012,
            bevelSegments: 2,
            steps: 1,
            curveSegments: 8,
          }),
        );
      }
    }

    const bounds = new T.Box3();
    for (const geo of geometries) {
      geo.computeBoundingBox();
      bounds.union(geo.boundingBox!);
    }
    const sx = scale / glyph.units;
    const sy = char === ',' ? sx * 1.3 : 2.1 / (bounds.max.y - bounds.min.y);

    for (const geo of geometries) {
      geo.scale(sx, sy, sx);
      geo.translate(
        -width * 0.5,
        char === ',' ? -3.1 : -1.05 - bounds.max.y * sy,
        0,
      );
      payload.add(new T.Mesh(geo, [gold, side]));
    }

    const box = new T.Box3();
    for (const geo of geometries) {
      geo.computeBoundingBox();
      box.union(geo.boundingBox!);
    }
    const wireLength = Math.max(0.1, -box.max.y);
    const wire = mesh(
      new T.CylinderGeometry(0.012, 0.012, wireLength, 8),
      frame,
      pivot,
      0,
      -wireLength / 2,
      0,
    );
    mesh(
      new T.CylinderGeometry(0.045, 0.045, 0.095, 10),
      gold,
      payload,
      0,
      -wireLength,
      0,
    );
    colliders.push({
      anchor: pivot.position.x,
      length: -(box.min.y + box.max.y) / 2,
      width: box.max.x - box.min.x,
      height: box.max.y - box.min.y,
      mass: char === ',' ? 0.25 : 1,
    });
    letters.push(pivot);
    drops.push({ payload, wire, length: wireLength });
    advance += width;
    mesh(
      new T.SphereGeometry(0.025, 8, 6),
      amber,
      root,
      advance - width * 0.5,
      3.55,
      0.04,
    );
  }

  const arch = new T.CatmullRomCurve3(
    [
      new T.Vector3(-4.95, -4, 0),
      new T.Vector3(-4.95, 2.9, 0),
      new T.Vector3(-4.75, 3.65, 0),
      new T.Vector3(-4.2, 3.8, 0),
      new T.Vector3(4.2, 3.8, 0),
      new T.Vector3(4.75, 3.65, 0),
      new T.Vector3(4.95, 2.9, 0),
      new T.Vector3(4.95, -4, 0),
    ],
    false,
    'centripetal',
  );
  mesh(new T.TubeGeometry(arch, 96, 0.16, 12, false), frame, root);

  const topRail = mesh(
    new RoundedBoxGeometry(8.8, 0.6, 0.6, 4, 0.12),
    frame,
    root,
    0,
    3.7,
    0,
  );
  topRail.geometry.computeVertexNormals();

  for (const x of [-4.95, 4.95]) {
    mesh(new T.CylinderGeometry(0.53, 0.58, 0.14, 28), gold, root, x, -4.0, 0);
    mesh(new T.CylinderGeometry(0.4, 0.44, 0.32, 28), frame, root, x, -3.78, 0);
    mesh(new T.CylinderGeometry(0.19, 0.25, 0.34, 24), gold, root, x, -3.45, 0);
    const trim = mesh(
      new T.TorusGeometry(0.42, 0.016, 6, 36),
      amber,
      root,
      x,
      -3.82,
      0,
    );
    trim.rotation.x = Math.PI / 2;
  }

  mesh(new T.CylinderGeometry(1.0, 1.0, 0.78, 48), frame, root, 0, 3.65, 0.05);
  const rim = mesh(
    new T.TorusGeometry(1.0, 0.026, 8, 48),
    amber,
    root,
    0,
    3.36,
    0.05,
  );
  rim.rotation.x = Math.PI / 2;

  mesh(new T.CylinderGeometry(1.75, 1.85, 0.35, 48), frame, root, 0, -3.85, 0);
  mesh(new T.CylinderGeometry(1.72, 1.72, 0.025, 48), side, root, 0, -3.65, 0);
  const baseGlow = mesh(
    new T.TorusGeometry(1.8, 0.018, 8, 64),
    amber,
    root,
    0,
    -3.91,
    0,
  );
  baseGlow.rotation.x = Math.PI / 2;

  const lids = [1, -1].map((sign) => {
    const hinge = new T.Group();
    hinge.position.set(sign * 1.7, -3.61, 0);
    root.add(hinge);
    const geo = new T.CylinderGeometry(
      1.7,
      1.7,
      0.11,
      36,
      1,
      false,
      sign === 1 ? 0 : Math.PI,
      Math.PI,
    );
    geo.translate(-sign * 1.7, 0, 0);
    mesh(geo, frame, hinge);
    return hinge;
  });

  const laurel = new T.Group();
  root.add(laurel);
  laurel.scale.set(1.6, 1.3, 1);
  laurel.position.y = 1.08;
  const leafFinish = new T.MeshPhysicalMaterial({
    color: '#d8d2e2',
    // Satin, not mirror: fully metallic leaves mirror the dark studio and go black.
    metalness: 0.7,
    roughness: 0.24,
    clearcoat: 1,
    envMapIntensity: 1.1,
  });

  for (const sign of [-1, 1]) {
    const branch = new T.CatmullRomCurve3([
      new T.Vector3(0, -3.6, 0),
      new T.Vector3(sign * 0.7, -2.8, 0),
      new T.Vector3(sign * 1.3, -1.75, -0.1),
    ]);
    mesh(new T.TubeGeometry(branch, 28, 0.025, 7, false), gold, laurel);
    for (let i = 0; i < 5; i++) {
      const shape = new T.Shape();
      shape.moveTo(0, 0);
      shape.bezierCurveTo(0.45, 0.1, 0.65, 0.6, 0.23, 1.1);
      shape.bezierCurveTo(0.12, 0.7, -0.22, 0.38, 0, 0);
      const geo = new T.ExtrudeGeometry(shape, {
        depth: 0.035,
        bevelEnabled: true,
        bevelSize: 0.025,
        bevelThickness: 0.018,
        bevelSegments: 2,
        curveSegments: 10,
      });
      const leaf = new T.Mesh<T.BufferGeometry>(geo, [leafFinish, side]);
      laurel.add(leaf);
      leaf.position.set(
        sign * (0.12 + i * 0.22),
        -3.5 + i * 0.32,
        Math.sin(i) * 0.08,
      );
      leaf.scale.set(sign * (1 - i * 0.07), 1 - i * 0.06, 1);
      const smoothLeaf = mergeVertices(geo, 0.0001);
      smoothLeaf.computeVertexNormals();
      leaf.geometry = smoothLeaf;
      geo.dispose();
      leaf.rotation.set(0.12, sign * 0.45, sign * (-0.65 + i * 0.12));
    }
  }

  mesh(
    new T.CylinderGeometry(0.86, 0.86, 0.16, 48),
    amber,
    root,
    0,
    3.22,
    0.05,
  );
  mesh(
    new T.CylinderGeometry(0.7, 0.82, 0.12, 36),
    frame,
    root,
    0,
    3.09,
    0.05,
  );

  return {
    root,
    letters,
    drops,
    colliders,
    lids,
    laurel,
  };
}

export function createFloatingCoins(count = 20) {
  const root = new T.Group();
  const rand = random(771);
  const dummy = new T.Object3D();

  // Minted gold coins: fully metallic so faces flash as they turn.
  const finish = new T.MeshStandardMaterial({
    color: '#e0a84e',
    emissive: '#d39d4a',
    emissiveIntensity: 0.05,
    metalness: 1,
    roughness: 0.28,
  });
  const edge = new T.MeshStandardMaterial({
    color: '#f6d58a',
    emissive: '#ffcb78',
    emissiveIntensity: 0.06,
    metalness: 1,
    roughness: 0.22,
  });

  // Rounded rim like a real minted coin, not a sharp-edged puck.
  const geometry = roundedDisc(1, 1, 0.16, 32, 0.05, 3);
  geometry.rotateX(Math.PI / 2);
  const body = new T.InstancedMesh(geometry, finish, count);
  const rimGeometry = new T.TorusGeometry(0.9, 0.035, 6, 24);
  rimGeometry.translate(0, 0, 0.09);
  const rims = new T.InstancedMesh(rimGeometry, edge, count);

  const glyph = (glyphs as Record<string, { d: string }>)['₹'];
  const parsed = new SVGLoader().parse(
    `<svg xmlns="http://www.w3.org/2000/svg"><path d="${glyph.d}" fill="#fff"/></svg>`,
  );
  const shapes = parsed.paths.flatMap((path) => SVGLoader.createShapes(path));
  const markGeometry = mergeGeometries(
    shapes.map(
      (shape) =>
        new T.ExtrudeGeometry(shape, {
          depth: 30,
          bevelEnabled: false,
          curveSegments: 6,
        }),
    ),
  )!;
  markGeometry.computeBoundingBox();
  const bounds = markGeometry.boundingBox!;
  const scale = 1.12 / (bounds.max.y - bounds.min.y);
  markGeometry.translate(
    -(bounds.max.x + bounds.min.x) / 2,
    -(bounds.max.y + bounds.min.y) / 2,
    0,
  );
  markGeometry.scale(scale, scale, scale);
  markGeometry.translate(0, 0, 0.09);
  const marks = new T.InstancedMesh(markGeometry, edge, count);

  root.add(body, rims, marks);

  const seeds = Array.from({ length: count }, () => ({
    angle: rand() * Math.PI * 2,
    radius: 3.4 + rand() * 3.4,
    yOffset: (rand() - 0.5) * 5.2,
    zDepth: (rand() - 0.5) * 3.2,
    scale: 0.24 + rand() * 0.22,
    speed: 0.35 + rand() * 0.35,
  }));

  function update(time: number, arrival: number) {
    seeds.forEach((seed, i) => {
      const a = seed.angle + time * seed.speed;
      dummy.position.set(
        Math.cos(a) * seed.radius * arrival,
        seed.yOffset * arrival + Math.sin(time * 1.4 + i) * 0.35,
        Math.sin(a) * seed.zDepth * arrival,
      );
      dummy.rotation.set(Math.sin(a) * 0.4, a + time * 0.4, seed.angle);
      dummy.scale.setScalar(seed.scale * arrival);
      dummy.updateMatrix();
      body.setMatrixAt(i, dummy.matrix);
      rims.setMatrixAt(i, dummy.matrix);
      marks.setMatrixAt(i, dummy.matrix);
    });
    body.instanceMatrix.needsUpdate = true;
    rims.instanceMatrix.needsUpdate = true;
    marks.instanceMatrix.needsUpdate = true;
  }

  return { root, update };
}
