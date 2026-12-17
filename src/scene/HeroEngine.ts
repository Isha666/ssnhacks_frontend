import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mesh, random, type Finishes } from './builders';

function ribbon(phase = 0, height = 8.6, turns = 1.08, widthScale = 0.62) {
  const positions: number[] = [];
  const uv: number[] = [];
  const indices: number[] = [];
  const rings = 140;
  const sides = 14;
  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    const a = t * Math.PI * 2 * turns + phase;
    const r0 =
      1.65 +
      0.31 * Math.sin(t * 9 + phase) +
      0.35 * Math.exp(-Math.pow((t - 0.5) * 5, 2));
    const edgeA = Math.min(1, t / 0.1);
    const edgeB = Math.min(1, (1 - t) / 0.1);
    const envelope =
      edgeA * edgeA * (3 - 2 * edgeA) * edgeB * edgeB * (3 - 2 * edgeB);
    const r = r0 * envelope;
    const y = (t - 0.5) * height;
    const centre = new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r * 0.77);
    const tangent = new T.Vector3(
      -Math.sin(a) * r * turns * 6.28,
      height,
      Math.cos(a) * r * 0.77 * turns * 6.28,
    ).normalize();
    const normal = new T.Vector3(Math.cos(a), 0, Math.sin(a)).normalize();
    const binormal = new T.Vector3().crossVectors(tangent, normal).normalize();
    const width =
      (0.26 + 0.29 * Math.sin(t * 6.28 + phase) ** 2) *
      (0.35 + 0.65 * Math.sin(Math.PI * t) ** 0.35);
    const thick = 0.095 + 0.055 * Math.sin(t * 11 + phase) ** 2;
    const twist = t * 7 + phase;
    for (let j = 0; j <= sides; j++) {
      const theta = (j / sides) * 6.28;
      const xx =
        Math.cos(theta) * width * widthScale * (0.12 + 0.88 * envelope);
      const zz = Math.sin(theta) * thick * (0.12 + 0.88 * envelope);
      const u = xx * Math.cos(twist) - zz * Math.sin(twist);
      const v = xx * Math.sin(twist) + zz * Math.cos(twist);
      const p = centre
        .clone()
        .addScaledVector(normal, u)
        .addScaledVector(binormal, v);
      positions.push(p.x, p.y, p.z);
      uv.push(j / sides, t);
    }
  }
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < sides; j++) {
      const k = i * (sides + 1) + j;
      indices.push(
        k,
        k + 1,
        k + sides + 1,
        k + 1,
        k + sides + 2,
        k + sides + 1,
      );
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function createCity(f: Finishes) {
  const root = new T.Group();
  const rand = random(74);
  const windowPoints: T.Vector3[] = [];
  const treePoints: T.Vector3[] = [];

  const building = new T.MeshPhysicalMaterial({
    color: '#a89bc8',
    metalness: 0.5,
    roughness: 0.22,
    clearcoat: 1,
  });
  const roof = new T.MeshStandardMaterial({
    color: '#d9b6ff',
    metalness: 0.68,
    roughness: 0.22,
  });
  const grass = new T.MeshStandardMaterial({
    color: '#53786c',
    roughness: 0.8,
  });
  const levels = [
    { x: 0, y: -0.9, z: 0, r: 1.15 },
    { x: -0.3, y: -0.2, z: -0.08, r: 0.8 },
    { x: 0.3, y: 0.47, z: -0.24, r: 0.5 },
  ];

  for (const [level, p] of levels.entries()) {
    mesh(
      new T.CylinderGeometry(p.r, p.r * 0.97, 0.075, 32),
      f.pearl,
      root,
      p.x,
      p.y,
      p.z,
    );
    mesh(
      new T.CylinderGeometry(p.r * 0.96, p.r * 0.96, 0.018, 32),
      grass,
      root,
      p.x,
      p.y + 0.047,
      p.z,
    );
    const rim = mesh(
      new T.TorusGeometry(p.r, 0.018, 6, 40),
      f.glow('#d3bdf9'),
      root,
      p.x,
      p.y + 0.028,
      p.z,
    );
    rim.rotation.x = Math.PI / 2;

    for (let j = 0; j < 12 - level * 2; j++) {
      const a = j * 2.399;
      const r = p.r * (0.25 + rand() * 0.58);
      const x = p.x + Math.cos(a) * r;
      const z = p.z + Math.sin(a) * r;
      const h = 0.2 + rand() * (level === 0 ? 0.48 : 0.58);
      const w = 0.055 + rand() * 0.06;
      mesh(
        new T.BoxGeometry(w, h, w * 0.9),
        building,
        root,
        x,
        p.y + 0.05 + h / 2,
        z,
      );
      mesh(
        new T.ConeGeometry(w * 0.74, 0.12, 4),
        roof,
        root,
        x,
        p.y + h + 0.1,
        z,
      ).rotation.y = Math.PI / 4;
      for (let k = 0; k < 4; k++) {
        windowPoints.push(
          new T.Vector3(x + w * 0.51, p.y + 0.1 + (k * h) / 5, z),
        );
      }
      treePoints.push(
        new T.Vector3(
          p.x + Math.cos(a + 0.3) * p.r * 0.82,
          p.y + 0.09,
          p.z + Math.sin(a + 0.3) * p.r * 0.82,
        ),
      );
    }
  }

  mesh(new T.BoxGeometry(0.38, 0.7, 0.38), f.pearl, root, 0.1, 0.2, 0.15);
  mesh(
    new T.ConeGeometry(0.31, 0.32, 4),
    roof,
    root,
    0.1,
    0.71,
    0.15,
  ).rotation.y = Math.PI / 4;

  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const x = 0.1 + Math.cos(a) * 0.45;
    const z = 0.15 + Math.sin(a) * 0.45;
    const h = 0.75 + (i % 2) * 0.22;
    mesh(
      new T.CylinderGeometry(0.055, 0.075, h, 8),
      building,
      root,
      x,
      -0.2 + h / 2,
      z,
    );
    mesh(new T.ConeGeometry(0.09, 0.23, 8), roof, root, x, -0.2 + h + 0.1, z);
  }

  const batches = new Map<T.Material, T.BufferGeometry[]>();
  for (const object of [...root.children]) {
    if (object instanceof T.Mesh) {
      object.updateMatrix();
      const entries = batches.get(object.material) || [];
      entries.push(object.geometry.clone().applyMatrix4(object.matrix));
      batches.set(object.material, entries);
      root.remove(object);
      object.geometry.dispose();
    }
  }
  for (const [material, geometries] of batches) {
    const merged = mergeGeometries(
      geometries.map((g) => (g.index ? g.toNonIndexed() : g)),
    );
    if (merged) root.add(new T.Mesh(merged, material));
    geometries.forEach((g) => g.dispose());
  }

  const dummy = new T.Object3D();
  const windows = new T.InstancedMesh(
    new T.BoxGeometry(0.008, 0.026, 0.025),
    f.glow('#c4f9ed', 1.6),
    windowPoints.length,
  );
  windowPoints.forEach((p, i) => {
    dummy.position.copy(p);
    dummy.updateMatrix();
    windows.setMatrixAt(i, dummy.matrix);
  });
  root.add(windows);

  const trees = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.047, 0),
    grass,
    treePoints.length,
  );
  treePoints.forEach((p, i) => {
    dummy.position.copy(p);
    dummy.scale.set(1, 1.4, 1);
    dummy.updateMatrix();
    trees.setMatrixAt(i, dummy.matrix);
  });
  root.add(trees);

  return root;
}

export function createAboutEngine(f: Finishes) {
  const root = new T.Group();
  const spiral = new T.Group();
  root.add(spiral);

  for (let i = 0; i < 3; i++) {
    const material = f.chrome.clone();
    material.color.set('#e0d8f4');
    const geo = ribbon(i * 2.094, 8.2, 1.08, 0.6);
    mesh(geo, material, spiral);
  }

  // Tiered chandelier crown
  const capProfile = [
    new T.Vector2(0, 0),
    new T.Vector2(0.22, 0),
    new T.Vector2(0.85, 0.12),
    new T.Vector2(1.08, 0.24),
    new T.Vector2(1.02, 0.33),
    new T.Vector2(0.76, 0.52),
    new T.Vector2(0.46, 0.7),
    new T.Vector2(0.24, 0.87),
    new T.Vector2(0.1, 1.02),
    new T.Vector2(0, 1.05),
  ];
  mesh(new T.LatheGeometry(capProfile, 48), f.chrome, root, 0, 3.0, 0);

  for (const [radius, y] of [
    [1.04, 3.24],
    [0.78, 3.51],
    [0.26, 3.87],
  ]) {
    const ring = mesh(
      new T.TorusGeometry(radius, 0.018, 8, 48),
      f.glow('#d3bdf9', 1.1),
      root,
      0,
      y,
      0,
    );
    ring.rotation.x = Math.PI / 2;
  }

  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const crystal = mesh(
      new T.OctahedronGeometry(0.085, 0),
      f.pearl,
      root,
      Math.cos(a) * 0.94,
      2.85,
      Math.sin(a) * 0.94,
    );
    crystal.scale.y = 1.9;
  }

  // Lower base finial
  const baseProfile = [
    new T.Vector2(0, 0),
    new T.Vector2(0.13, 0),
    new T.Vector2(0.24, 0.12),
    new T.Vector2(0.58, 0.24),
    new T.Vector2(0.95, 0.36),
    new T.Vector2(1.01, 0.43),
    new T.Vector2(0.86, 0.5),
    new T.Vector2(0, 0.5),
  ];
  mesh(new T.LatheGeometry(baseProfile, 40), f.chrome, root, 0, -2.35, 0);

  for (const y of [1.58, -1.87]) {
    mesh(
      new T.CylinderGeometry(0.88, 0.88, 0.13, 40, 1, true),
      f.chrome,
      root,
      0,
      y,
      0,
    );
    const hoop = mesh(
      new T.TorusGeometry(0.87, 0.022, 8, 48),
      f.pearl,
      root,
      0,
      y + 0.07,
      0,
    );
    hoop.rotation.x = Math.PI / 2;
  }

  const city = createCity(f);
  root.add(city);
  city.position.y = -0.17;

  // Six cage ribs + translucent glass shell
  const glass = new T.MeshPhysicalMaterial({
    color: '#d3bdf9',
    metalness: 0.05,
    roughness: 0.06,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    side: T.DoubleSide,
    clearcoat: 1,
  });

  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const pts: T.Vector3[] = [];
    for (let k = 0; k <= 24; k++) {
      const t = k / 24;
      const r = 0.87 + 0.84 * Math.sin(t * Math.PI);
      pts.push(new T.Vector3(Math.cos(a) * r, 1.58 - t * 3.45, Math.sin(a) * r));
    }
    mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 24, 0.022, 6, false), f.chrome, root);
  }

  mesh(new T.SphereGeometry(1.66, 28, 22), glass, root, 0, -0.15, 0);

  return { root, spiral, city };
}
