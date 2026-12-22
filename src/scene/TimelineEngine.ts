import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mesh, roundedDisc, type Finishes } from './builders';
import { fresnelGlass } from './labHardware';
import {
  clockCase,
  crystalDome,
  domeZAt,
  gearWheel,
  taperedHand,
} from './clockParts';

export interface TimelineMilestoneItem {
  id: string;
  label: string;
  date: string;
  confirmed: boolean;
}

const CRIMSON = '#ff6072';
const CORAL = '#ff8070';
const DEEP_RED = '#e53946';

function drumTokens(
  item: TimelineMilestoneItem,
  index: number,
): [string, string, string] {
  if (item.id === 'start') return ['09', '10', 'JAN 2027'];
  if (item.id === 'ppt') return ['01', 'PPT', 'PENDING'];
  if (item.id === 'finalists') return ['30', 'TEAMS', 'SHORTLIST'];
  if (item.id === 'submission') return ['04', 'BUILD', 'PENDING'];
  if (item.id === 'judging') return ['05', 'DEMO', 'PENDING'];
  if (item.id === 'closing') return ['06', 'FINALE', 'PENDING'];
  return [String(index + 1).padStart(2, '0'), 'EVENT', 'TBD'];
}

function rollerTexture(
  milestones: readonly TimelineMilestoneItem[],
  slot: number,
) {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;
  const width = canvas.width / milestones.length;
  milestones.forEach((item, index) => {
    const value = drumTokens(item, index)[slot] ?? '—';
    const x = index * width;
    const grad = ctx.createLinearGradient(x, 0, x + width, 0);
    grad.addColorStop(0, index % 2 ? '#cbc4db' : '#d5cee6');
    grad.addColorStop(0.28, '#f0ebf8');
    grad.addColorStop(0.5, '#ffffff');
    grad.addColorStop(0.72, '#ede7f7');
    grad.addColorStop(1, index % 2 ? '#cbc4db' : '#d5cee6');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, width, canvas.height);

    ctx.strokeStyle = 'rgba(229, 57, 70, 0.55)';
    ctx.lineWidth = 4;
    ctx.strokeRect(x + 2, 12, width - 4, canvas.height - 24);

    ctx.save();
    ctx.translate(x + width / 2, canvas.height / 2);
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#120d1c';
    const fontSize = value === 'JAN 2027' ? 94 : value.length > 5 ? 86 : 126;
    ctx.font = `900 ${fontSize}px Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (value === 'JAN 2027') {
      ctx.fillText('JAN', 0, -53, canvas.height - 24);
      ctx.fillText('2027', 0, 53, canvas.height - 24);
    } else {
      ctx.fillText(value, 0, 0, canvas.height - 24);
    }
    ctx.restore();
  });
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Printed dial: deep crimson-black sunburst, minute track, small text. */
function dialTexture() {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const c = size / 2;
    const bg = ctx.createRadialGradient(c, c * 0.8, 40, c, c, c);
    bg.addColorStop(0, '#3a1420');
    bg.addColorStop(0.65, '#1e0b12');
    bg.addColorStop(1, '#0d0508');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);
    // Sunburst brushing: fine radial lines catch light like a real dial.
    ctx.globalAlpha = 0.07;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    for (let i = 0; i < 720; i++) {
      const a = (i / 720) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a) * 40, c + Math.sin(a) * 40);
      ctx.lineTo(c + Math.cos(a) * c, c + Math.sin(a) * c);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Minute track (dial radius 1.74 maps to c).
    const R = (r: number) => (r / 1.74) * c;
    ctx.strokeStyle = '#f6e9ec';
    for (let i = 0; i < 60; i++) {
      if (i % 5 === 0) continue; // hour markers are raised 3D parts
      const a = (i / 60) * Math.PI * 2;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(c + Math.sin(a) * R(1.5), c - Math.cos(a) * R(1.5));
      ctx.lineTo(c + Math.sin(a) * R(1.62), c - Math.cos(a) * R(1.62));
      ctx.stroke();
    }
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(c, c, R(1.65), 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f6e9ec';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 44px "Space Grotesk", Arial, sans-serif';
    ctx.fillText('SSN HACKS', c, c - R(0.62));
    ctx.fillStyle = '#ff6072';
    ctx.font = '600 32px "Space Grotesk", Arial, sans-serif';
    ctx.fillText('IST  ·  24H BUILD', c, c + R(0.66));
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

const cubeEdgePairs: [number, number][] = [
  [4, 5],
  [5, 7],
  [7, 6],
  [6, 4],
  [0, 1],
  [1, 3],
  [3, 2],
  [2, 0],
  [0, 4],
  [1, 5],
  [2, 6],
  [3, 7],
];

function cubeCorners(
  cx: number,
  cy: number,
  cz: number,
  hx: number,
  hy: number,
  hz: number,
) {
  const pts: T.Vector3[] = [];
  for (let bits = 0; bits < 8; bits++) {
    pts.push(
      new T.Vector3(
        cx + (bits & 1 ? hx : -hx),
        cy + (bits & 2 ? hy : -hy),
        cz + (bits & 4 ? hz : -hz),
      ),
    );
  }
  return pts;
}

function connectStrut(
  parent: T.Group,
  a: T.Vector3,
  b: T.Vector3,
  radius: number,
  material: T.Material,
  radialSegments = 10,
) {
  const dir = b.clone().sub(a);
  const len = dir.length();
  const cyl = new T.Mesh(
    new T.CylinderGeometry(radius, radius, len, radialSegments, 1, false),
    material,
  );
  cyl.position.copy(a).addScaledVector(dir, 0.5);
  cyl.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
  parent.add(cyl);
  return cyl;
}

export function indiaClockAngles(nowMs: number) {
  const istMs = nowMs + 19800000;
  const s = (istMs / 1000) % 60;
  const m = (istMs / 60000) % 60;
  const h = (istMs / 3600000) % 12;
  return {
    second: (s / 60) * Math.PI * 2,
    minute: (m / 60) * Math.PI * 2,
    hour: (h / 12) * Math.PI * 2,
  };
}

export function createTimelineEngine(
  f: Finishes,
  milestones: readonly TimelineMilestoneItem[],
) {
  const root = new T.Group();
  const machine = new T.Group();
  root.add(machine);

  const dark = new T.MeshPhysicalMaterial({
    color: '#18121a',
    metalness: 0.75,
    roughness: 0.24,
    clearcoat: 0.85,
  });
  const cubeChrome = new T.MeshPhysicalMaterial({
    color: '#ded6ec',
    metalness: 0.94,
    roughness: 0.14,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.45,
  });
  const glow = f.glow(CRIMSON, 1.05);

  const pulseMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPhase: { value: 0 },
      uColorA: { value: new T.Color(DEEP_RED) },
      uColorB: { value: new T.Color(CORAL) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uPhase;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      void main() {
        float wave = 0.5 + 0.5 * sin(vUv.y * 6.28318 * 1.5 - uTime * 2.1 + uPhase);
        float pulse = pow(wave, 2.2);
        vec3 col = mix(uColorA, uColorB, 0.35 + 0.65 * wave);
        gl_FragColor = vec4(col * (0.65 + 0.85 * pulse), 0.38 + 0.48 * pulse);
      }
    `,
  });

  // Left axle inlet pedestal
  mesh(new RoundedBoxGeometry(0.42, 2.75, 0.62, 3, 0.07), dark, machine, -5.1, -1.15, 0.2);
  const leftCap = mesh(
    roundedDisc(0.62, 0.68, 0.62, 64, 0.08),
    cubeChrome,
    machine,
    -5.2,
    0.15,
    0.2,
  );
  leftCap.rotation.z = Math.PI / 2;
  const leftCapGlow = mesh(
    new T.TorusGeometry(0.52, 0.032, 8, 36),
    glow,
    machine,
    -5.52,
    0.15,
    0.2,
  );
  leftCapGlow.rotation.y = Math.PI / 2;

  // Three brushed metallic calendar drums on one continuous axle
  const rollers: T.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const x = -3.2 + i * 2.35;
    const group = new T.Group();
    machine.add(group);
    group.position.set(x, 0.15, 0.2);
    const geometry = new T.CylinderGeometry(1.48, 1.48, 2.02, 48, 1, false);
    geometry.rotateZ(Math.PI / 2);
    const drumTex = rollerTexture(milestones, i);
    const material = new T.MeshPhysicalMaterial({
      map: drumTex,
      emissiveMap: drumTex,
      emissive: new T.Color('#ffffff'),
      emissiveIntensity: 0.3,
      metalness: 0.2,
      roughness: 0.34,
      clearcoat: 0.25,
      clearcoatRoughness: 0.18,
    });
    mesh(geometry, material, group);
    for (const side of [-1, 1]) {
      const ring = mesh(
        new T.TorusGeometry(1.48, 0.075, 10, 48),
        cubeChrome,
        group,
        side * 0.98,
        0,
        0,
      );
      ring.rotation.y = Math.PI / 2;
      const inner = mesh(
        new T.TorusGeometry(1.26, 0.024, 6, 36),
        glow,
        group,
        side * 0.99,
        0,
        0,
      );
      inner.rotation.y = Math.PI / 2;
    }
    rollers.push(group);
  }

  // Continuous central axle
  mesh(
    new T.CylinderGeometry(0.21, 0.21, 10.6, 24),
    cubeChrome,
    machine,
    -0.2,
    0.15,
    0.2,
  ).rotation.z = Math.PI / 2;

  // Alignment cursor above center drum
  mesh(new T.BoxGeometry(0.08, 0.56, 0.06), glow, machine, -0.85, 1.88, 1.18);
  mesh(
    new T.ConeGeometry(0.12, 0.2, 3),
    glow,
    machine,
    -0.85,
    1.56,
    1.2,
  ).rotation.z = Math.PI;

  // Clock head: turned case + bezel, printed dial, raised chrome indices,
  // tapered hands under a domed glass crystal, brass train wheels behind.
  const clock = new T.Group();
  machine.add(clock);
  clock.position.set(5.45, 0.15, 0.2);
  mesh(new RoundedBoxGeometry(0.55, 2.55, 0.65, 3, 0.08), dark, machine, 5.45, -1.25, 0.2);

  const DIAL_Z = 0.565;
  mesh(clockCase(DIAL_Z - 0.005), cubeChrome, clock);
  mesh(
    new T.CircleGeometry(1.75, 96),
    new T.MeshStandardMaterial({
      map: dialTexture(),
      metalness: 0.25,
      roughness: 0.38,
    }),
    clock,
    0,
    0,
    DIAL_Z,
  );
  mesh(new T.TorusGeometry(1.775, 0.018, 6, 96), glow, clock, 0, 0, DIAL_Z + 0.01);

  // Applied hour markers (double at 12).
  const indexGeo = new RoundedBoxGeometry(0.075, 0.27, 0.04, 2, 0.015);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const offsets = i === 0 ? [-0.055, 0.055] : [0];
    for (const o of offsets) {
      const marker = mesh(
        indexGeo,
        cubeChrome,
        clock,
        Math.sin(a) * 1.38 + Math.cos(a) * o,
        Math.cos(a) * 1.38 - Math.sin(a) * o,
        DIAL_Z + 0.02,
      );
      marker.rotation.z = -a;
    }
  }

  const dome = crystalDome(1.8, 0.24, 0.66);
  const handSpecs = [
    { length: 0.9, width: 0.13, z: DIAL_Z + 0.045, material: f.pearl, cw: 0 },
    { length: 1.3, width: 0.09, z: DIAL_Z + 0.075, material: f.pearl, cw: 0 },
    { length: 1.45, width: 0.03, z: DIAL_Z + 0.105, material: glow, cw: 0.07 },
  ];
  const hands = handSpecs.map(({ length, width, z, material, cw }) => {
    const pivot = new T.Group();
    clock.add(pivot);
    mesh(taperedHand(length, width, 0.018, cw), material, pivot, 0, 0, z);
    return pivot;
  });
  mesh(roundedDisc(0.085, 0.085, 0.05, 32, 0.015), cubeChrome, clock, 0, 0, DIAL_Z + 0.14)
    .rotation.x = Math.PI / 2;
  // Hands must sit under the crystal everywhere they sweep.
  clock.userData.handClearance = Math.min(
    ...handSpecs.map((h) => domeZAt(h.length, dome) - (h.z + 0.04)),
  );
  const crystal = mesh(dome.geometry, fresnelGlass('#ffffff', 0.04, 0.55), clock);
  crystal.renderOrder = 2;

  const brass = new T.MeshStandardMaterial({ color: '#d4a95a', metalness: 1, roughness: 0.3 });
  const copper = new T.MeshStandardMaterial({ color: '#c97a4b', metalness: 1, roughness: 0.32 });
  const rearGears = [
    { x: -1.15, y: -1.05, radius: 0.78, teeth: 24, mat: brass },
    { x: 0.2, y: -1.28, radius: 0.58, teeth: 18, mat: copper },
  ].map((item) =>
    mesh(gearWheel(item.teeth, item.radius, 0.12), item.mat, clock, item.x, item.y, -0.62),
  );

  // Grounded support rails & feet
  mesh(new RoundedBoxGeometry(11.4, 0.18, 1.3, 3, 0.06), dark, machine, 0.25, -2.5, 0.2);
  for (const x of [-5.1, -0.85, 5.45]) {
    mesh(
      new T.CylinderGeometry(0.14, 0.22, 0.65, 16),
      cubeChrome,
      machine,
      x,
      -2.88,
      0.2,
    );
    mesh(
      roundedDisc(0.54, 0.66, 0.18, 48, 0.05),
      cubeChrome,
      machine,
      x,
      -3.25,
      0.2,
    );
  }

  // Engineered 3D containment cube (tesseract)
  const cubeGroup = new T.Group();
  machine.add(cubeGroup);
  const cx = 0.95;
  const cy = 0.15;
  const cz = 0.2;
  const outerCorners = cubeCorners(cx, cy, cz, 7.55, 3.45, 2.75);
  const innerCorners = cubeCorners(cx, cy, cz, 6.75, 2.45, 1.85);

  const cornerGeo = new T.SphereGeometry(0.28, 18, 14);
  const nodeRimMat = new T.MeshBasicMaterial({
    color: CRIMSON,
    transparent: true,
    opacity: 0.85,
    toneMapped: false,
  });
  const collarRingGeo = new T.TorusGeometry(0.29, 0.02, 8, 24);

  outerCorners.forEach((pt) => {
    mesh(cornerGeo, cubeChrome, cubeGroup, pt.x, pt.y, pt.z);
    const ring = mesh(collarRingGeo, nodeRimMat, cubeGroup, pt.x, pt.y, pt.z);
    ring.rotation.x = Math.PI / 2;
  });

  cubeEdgePairs.forEach(([a, b], idx) => {
    const pa = outerCorners[a];
    const pb = outerCorners[b];
    connectStrut(cubeGroup, pa, pb, 0.068, cubeChrome, 10);
    const mat = pulseMat.clone();
    mat.uniforms.uPhase.value = idx * 0.55;
    connectStrut(cubeGroup, pa, pb, 0.088, mat, 8);
  });

  cubeEdgePairs.forEach(([a, b]) => {
    connectStrut(
      cubeGroup,
      innerCorners[a],
      innerCorners[b],
      0.028,
      cubeChrome,
      8,
    );
  });

  return {
    root,
    machine,
    rollers,
    hands,
    rearGears,
    cubeGroup,
    nodeRimMat,
  };
}
