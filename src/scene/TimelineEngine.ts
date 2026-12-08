import * as T from 'three';
import { mesh, type Finishes } from './builders';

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
  if (item.id === 'submission') return ['10', 'BUILD', 'JAN 2027'];
  if (item.id === 'judging') return ['10', 'DEMO', 'JAN 2027'];
  if (item.id === 'closing') return ['10', 'FINALE', 'JAN 2027'];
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
    const fontSize = value === 'JAN 2027' ? 70 : value.length > 5 ? 48 : 96;
    ctx.font = `700 ${fontSize}px Syne, "Space Grotesk", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (value === 'JAN 2027') {
      ctx.fillText('JAN', 0, -40, canvas.height - 40);
      ctx.fillText('2027', 0, 40, canvas.height - 40);
    } else {
      ctx.fillText(value, 0, 0, canvas.height - 40);
    }
    ctx.restore();
  });
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function gear(teeth: number, radius: number, depth: number) {
  const shape = new T.Shape();
  for (let i = 0; i < teeth * 4; i++) {
    const angle = (i / (teeth * 4)) * Math.PI * 2;
    const r = i % 4 < 2 ? radius : radius * 0.82;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new T.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: 0.025,
    bevelThickness: 0.025,
    curveSegments: 3,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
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
  const coralGlow = f.glow(CORAL, 0.85);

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
  mesh(new T.BoxGeometry(0.42, 2.75, 0.62), dark, machine, -5.1, -1.15, 0.2);
  const leftCap = mesh(
    new T.CylinderGeometry(0.62, 0.68, 0.62, 32),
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
      emissiveIntensity: 0.34,
      metalness: 0.35,
      roughness: 0.28,
      clearcoat: 0.65,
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

  // Mechanical clock housing + hands + rear gears
  const clock = new T.Group();
  machine.add(clock);
  clock.position.set(5.45, 0.15, 0.2);
  mesh(new T.BoxGeometry(0.55, 2.55, 0.65), dark, machine, 5.45, -1.25, 0.2);

  const cylinder = (
    r: number,
    depth: number,
    material: T.Material,
    z: number,
  ) => {
    const geo = new T.CylinderGeometry(r, r, depth, 48);
    geo.rotateX(Math.PI / 2);
    return mesh(geo, material, clock, 0, 0, z);
  };
  cylinder(2.08, 0.9, cubeChrome, 0);
  cylinder(1.86, 0.14, dark, 0.48);
  cylinder(1.72, 0.08, new T.MeshBasicMaterial({ color: '#140c10' }), 0.58);
  mesh(new T.TorusGeometry(1.9, 0.13, 12, 64), cubeChrome, clock, 0, 0, 0.62);
  mesh(new T.TorusGeometry(1.7, 0.028, 6, 64), glow, clock, 0, 0, 0.65);

  const tickPoints: number[] = [];
  for (let i = 0; i < 60; i++) {
    const angle = (i / 60) * Math.PI * 2;
    const outer = 1.56;
    const inner = i % 5 === 0 ? 1.32 : 1.44;
    tickPoints.push(Math.sin(angle) * inner, Math.cos(angle) * inner, 0.67);
    tickPoints.push(Math.sin(angle) * outer, Math.cos(angle) * outer, 0.67);
  }
  const marks = new T.BufferGeometry();
  marks.setAttribute('position', new T.Float32BufferAttribute(tickPoints, 3));
  clock.add(
    new T.LineSegments(
      marks,
      new T.LineBasicMaterial({
        color: '#ffecec',
        transparent: true,
        opacity: 0.92,
      }),
    ),
  );

  const hands = [
    { length: 0.82, width: 0.08, material: f.pearl },
    { length: 1.18, width: 0.054, material: f.pearl },
    { length: 1.32, width: 0.026, material: glow },
  ].map(({ length, width, material }) => {
    const pivot = new T.Group();
    clock.add(pivot);
    mesh(
      new T.BoxGeometry(width, length, 0.045),
      material,
      pivot,
      0,
      length / 2,
      0.75,
    );
    return pivot;
  });
  mesh(new T.SphereGeometry(0.12, 16, 12), glow, clock, 0, 0, 0.82);

  const rearGears = [
    { x: -1.15, y: -1.05, radius: 0.78, teeth: 18 },
    { x: 0.15, y: -1.25, radius: 0.58, teeth: 14 },
  ].map((item, i) =>
    mesh(
      gear(item.teeth, item.radius, 0.16),
      i === 1 ? coralGlow : cubeChrome,
      clock,
      item.x,
      item.y,
      -0.66,
    ),
  );

  // Grounded support rails & feet
  mesh(new T.BoxGeometry(11.4, 0.18, 1.3), dark, machine, 0.25, -2.5, 0.2);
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
      new T.CylinderGeometry(0.54, 0.66, 0.18, 24),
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
