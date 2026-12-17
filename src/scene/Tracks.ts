import * as T from 'three';
import type { Finishes } from './builders';
import { mesh, random, roundedDisc } from './builders';
import { boltRing, fresnelGlass, thickGlassTube, turned } from './labHardware';
import { TRACKS } from '../content/event';

const cyan = '#67f5ff';
const purple = '#b899ff';

function trackLabel(index: number) {
  const item = TRACKS[index];
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = 'rgba(6, 15, 28, 0.94)';
    ctx.beginPath();
    ctx.roundRect(6, 6, 500, 148, 22);
    ctx.fill();
    const grad = ctx.createLinearGradient(0, 0, 512, 0);
    grad.addColorStop(0, 'rgba(103, 245, 255, 0.9)');
    grad.addColorStop(1, 'rgba(184, 153, 255, 0.9)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#82f7ff';
    ctx.font = '700 28px "Space Grotesk", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`TRACK ${item.number}`, 256, 48);

    ctx.fillStyle = '#f4fbff';
    ctx.font = '700 42px Syne, Arial, sans-serif';
    ctx.fillText(item.title, 256, 108, 460);
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createChamberParticles(seedOffset: number, accentHex: string) {
  const count = 48;
  const rand = random(820 + seedOffset);
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const angle = rand() * Math.PI * 2;
    const radius = 0.16 + rand() * 0.66;
    const y = (rand() - 0.5) * 2.55;
    positions.set(
      [Math.cos(angle) * radius, y, Math.sin(angle) * radius],
      i * 3,
    );
    seeds.set([rand(), rand(), rand()], i * 3);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(positions, 3));
  geo.setAttribute('aSeed', new T.BufferAttribute(seeds, 3));
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uActive: { value: 0 },
      uColorA: { value: new T.Color(cyan) },
      uColorB: { value: new T.Color(accentHex) },
    },
    vertexShader: `
      attribute vec3 aSeed;
      uniform float uTime;
      uniform float uActive;
      varying float vAlpha;
      varying float vMix;
      void main() {
        float t = uTime * (0.38 + uActive * 0.35);
        float y = mod(position.y + 1.35 + t * (0.28 + aSeed.x * 0.32), 2.7) - 1.35;
        float angle = aSeed.y * 6.28318 + t * (0.45 + aSeed.z * 0.5);
        float r = length(position.xz) * (0.85 + 0.15 * sin(t + aSeed.x * 6.0));
        vec3 pos = vec3(cos(angle) * r, y, sin(angle) * r);
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp((16.0 + uActive * 8.0) / max(1.0, -mv.z), 1.5, 5.5);
        float edgeFade = smoothstep(-1.35, -0.9, y) * (1.0 - smoothstep(0.9, 1.35, y));
        vAlpha = edgeFade * (0.48 + uActive * 0.42);
        vMix = aSeed.z;
      }
    `,
    fragmentShader: `
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying float vAlpha;
      varying float vMix;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        vec3 col = mix(uColorA, uColorB, vMix);
        gl_FragColor = vec4(col, exp(-d * d * 14.0) * vAlpha);
      }
    `,
  });
  return { points: new T.Points(geo, mat), mat };
}

function crystal(
  root: T.Group,
  x: number,
  y: number,
  z: number,
  scale: number,
  material: T.Material,
) {
  const stone = mesh(
    new T.OctahedronGeometry(scale, 0),
    material,
    root,
    x,
    y,
    z,
  );
  stone.rotation.set(0.18, 0.35, 0.22);
  stone.userData.rest = stone.position.clone();
  stone.userData.crystal = true;
  return stone;
}

function createSpecimen(index: number, root: T.Group, f: Finishes) {
  const glowCyan = f.glow(cyan, 1.25);
  const glowPurple = f.glow(purple, 1.2);
  if (index === 0) {
    const core = mesh(
      new T.OctahedronGeometry(0.24, 1),
      glowCyan,
      root,
      0,
      -0.05,
      0,
    );
    core.userData.core = true;
    for (let i = 0; i < 7; i++) {
      const a = i * 2.399;
      const r = i ? 0.34 + (i % 3) * 0.1 : 0.14;
      crystal(
        root,
        Math.cos(a) * r,
        -0.42 + (i % 4) * 0.24,
        Math.sin(a) * r,
        0.24 + (i % 3) * 0.08,
        i % 2 === 0 ? f.pearl : glowPurple,
      );
    }
  } else if (index === 1) {
    const hub = mesh(
      new T.IcosahedronGeometry(0.16, 1),
      glowCyan,
      root,
      0,
      -0.05,
      0,
    );
    hub.userData.core = true;
    for (let i = 0; i < 3; i++) {
      const ring = mesh(
        new T.TorusGeometry(0.5 + i * 0.13, 0.026, 10, 64),
        i === 1 ? glowCyan : i === 2 ? glowPurple : f.chrome,
        root,
        0,
        -0.05 + (i - 1) * 0.1,
        0,
      );
      ring.rotation.set(0.38 + i * 0.44, 0.25, 0.48 - i * 0.45);
      ring.userData.ring = i;
    }
  } else if (index === 2) {
    const points: T.Vector3[] = [];
    for (let i = 0; i <= 140; i++) {
      const t = i / 140;
      const a = t * Math.PI * 5;
      points.push(
        new T.Vector3(
          Math.sin(a) * (0.28 + 0.34 * Math.sin(t * Math.PI)),
          (t - 0.5) * 1.48 - 0.05,
          Math.cos(a) * (0.28 + 0.34 * Math.sin(t * Math.PI)),
        ),
      );
    }
    const primary = mesh(
      new T.TubeGeometry(new T.CatmullRomCurve3(points), 140, 0.02, 6, false),
      glowCyan,
      root,
    );
    primary.userData.knot = true;
    const second = mesh(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(
          points.map((p) => new T.Vector3(p.z, p.y, -p.x)),
        ),
        140,
        0.015,
        6,
        false,
      ),
      glowPurple,
      root,
    );
    second.userData.knot = true;
  } else if (index === 3) {
    const core = mesh(
      new T.BoxGeometry(0.36, 0.36, 0.36),
      glowCyan,
      root,
      0,
      -0.05,
      0,
    );
    core.userData.core = true;
    const faceGeo = new T.BoxGeometry(0.34, 0.34, 0.035);
    const dirs: [number, number, number, number, number][] = [
      [0, 0, 1, 0, 0],
      [0, 0, -1, 0, Math.PI],
      [1, 0, 0, 0, Math.PI / 2],
      [-1, 0, 0, 0, -Math.PI / 2],
      [0, 1, 0, -Math.PI / 2, 0],
      [0, -1, 0, Math.PI / 2, 0],
    ];
    dirs.forEach(([dx, dy, dz, rx, ry], i) => {
      const plate = mesh(
        faceGeo,
        i % 2 === 0 ? f.pearl : glowPurple,
        root,
        dx * 0.38,
        -0.05 + dy * 0.38,
        dz * 0.38,
      );
      plate.rotation.set(rx, ry, 0);
      plate.userData.cubeFace = new T.Vector3(dx, dy, dz);
      plate.userData.cubeIndex = i;
    });
  } else {
    const rand = random(400 + index);
    const points: number[] = [];
    const colors: number[] = [];
    const cCore = new T.Color('#ffe5c4');
    const cCyan = new T.Color(cyan);
    const cPurple = new T.Color(purple);
    for (let arm = 0; arm < 3; arm++) {
      for (let i = 0; i < 320; i++) {
        const t = i / 320;
        const a = (arm * Math.PI * 2) / 3 + t * 8.2 + (rand() - 0.5) * 0.28;
        const r = 0.045 + t * 0.72;
        points.push(
          Math.cos(a) * r,
          Math.sin(a) * r * 0.72 - 0.05,
          (rand() - 0.5) * (0.1 + t * 0.08),
        );
        const col =
          t < 0.25
            ? cCore.clone().lerp(cCyan, t * 4)
            : cCyan.clone().lerp(cPurple, (t - 0.25) / 0.75);
        colors.push(col.r, col.g, col.b);
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    const stars = new T.Points(
      geo,
      new T.PointsMaterial({
        size: 0.028,
        vertexColors: true,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    stars.position.y = -0.05;
    root.add(stars);
    stars.userData.galaxy = true;
    const core = mesh(
      new T.SphereGeometry(0.13, 16, 12),
      f.glow('#ffe4c4', 1.35),
      root,
      0,
      -0.05,
      0,
    );
    core.userData.core = true;
  }
}

export function createTracks(f: Finishes) {
  const root = new T.Group();
  const panels: T.Group[] = [];
  const activeFrames: T.Group[] = [];
  const chamberParticles: ReturnType<typeof createChamberParticles>[] = [];
  const borderMaterials: T.MeshBasicMaterial[] = [];
  const bayRestPos: T.Vector3[] = [];
  const bayThetas: number[] = [];
  const focusWeights = [0, 0, 0, 0, 0];

  const railMaterial = f.chrome;
  const darkBaseMat = new T.MeshPhysicalMaterial({
    color: '#111828',
    metalness: 0.65,
    roughness: 0.24,
    clearcoat: 0.85,
  });
  // Thick borosilicate glass: clear face-on, reflective at the edges.
  const glassChamberMat = fresnelGlass('#c8f6ff', 0.07, 0.8);
  const boltMat = new T.MeshStandardMaterial({
    color: '#b9c2cf',
    metalness: 1,
    roughness: 0.32,
  });
  const rearShieldMat = new T.MeshPhysicalMaterial({
    color: '#0b1424',
    metalness: 0.35,
    roughness: 0.22,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.72,
    side: T.DoubleSide,
  });

  // Glass runs flange to hood; wall 0.06 thick with rounded lips.
  const chamberGeo = thickGlassTube(1.04, 0.06, -1.74, 1.68, 72);
  const shieldGeo = new T.CylinderGeometry(
    0.955,
    0.955,
    3.38,
    24,
    1,
    true,
    Math.PI * 0.66,
    Math.PI * 0.68,
  );
  // Turned metal parts (radius, y) - stepped like machined lab hardware.
  const baseFlangeGeo = turned([
    [0, -1.74], [0.99, -1.74], [1.0, -1.76], [1.1, -1.76], [1.125, -1.77],
    [1.135, -1.79], [1.135, -1.83], [1.125, -1.85], [1.1, -1.86], [0, -1.86],
  ]);
  const basePlinthGeo = turned([
    [0, -1.86], [1.12, -1.86], [1.15, -1.875], [1.17, -1.9], [1.22, -1.93],
    [1.245, -1.96], [1.255, -2.0], [1.255, -2.11], [1.24, -2.15],
    [1.2, -2.175], [1.12, -2.185], [0, -2.185],
  ]);
  const hoodGeo = (() => {
    const pts: [number, number][] = [
      [0, 1.7], [0.99, 1.7], [1.0, 1.68], [1.1, 1.68], [1.125, 1.69],
      [1.135, 1.71], [1.135, 1.79], [1.12, 1.815],
    ];
    // Shallow domed shoulder up to the crown.
    for (let i = 1; i <= 10; i++) {
      const a = (i / 10) * (Math.PI / 2);
      pts.push([0.42 + 0.68 * Math.cos(a), 1.83 + 0.27 * Math.sin(a)]);
    }
    pts.push([0.42, 2.17], [0.4, 2.2], [0.34, 2.215], [0, 2.215]);
    return turned(pts);
  })();
  const seamGlowGeo = new T.TorusGeometry(1.14, 0.012, 6, 72);
  const ringOuterGeo = new T.TorusGeometry(1.09, 0.044, 10, 48);
  const ringMidGeo = new T.TorusGeometry(1.06, 0.032, 8, 48);
  const glowRingGeo = new T.TorusGeometry(1.07, 0.02, 8, 48);
  const crownCapGeo = new T.CylinderGeometry(0.32, 0.46, 0.12, 24);
  const strutGeo = new T.CylinderGeometry(0.028, 0.028, 3.44, 16);
  const borderStripGeo = new T.BoxGeometry(0.024, 2.94, 0.024);
  const couplerGeo = roundedDisc(0.14, 0.18, 0.38, 32, 0.04);
  const labelGeo = new T.PlaneGeometry(1.78, 0.56);

  const R = 5.6;
  const spread = 1.56;
  for (let i = 0; i < 5; i++) {
    const theta = ((i - 2) * spread) / 4;
    const x = R * Math.sin(theta);
    const z = R * (1 - Math.cos(theta));
    const bay = new T.Group();
    bay.position.set(x, 0, z);
    bay.rotation.y = -theta;
    root.add(bay);
    panels.push(bay);
    bayRestPos.push(new T.Vector3(x, 0, z));
    bayThetas.push(theta);

    const accentHex = TRACKS[i].accent;
    const cyanBorder = new T.MeshBasicMaterial({
      color: cyan,
      transparent: true,
      opacity: 0.85,
      toneMapped: false,
    });
    const purpleBorder = new T.MeshBasicMaterial({
      color: i % 2 === 0 ? purple : accentHex,
      transparent: true,
      opacity: 0.78,
      toneMapped: false,
    });
    borderMaterials.push(cyanBorder, purpleBorder);

    // Base: chrome flange bolted onto a dark plinth, LED seam between.
    mesh(basePlinthGeo, darkBaseMat, bay);
    mesh(baseFlangeGeo, railMaterial, bay);
    mesh(couplerGeo, railMaterial, bay, 0, -2.36, 0);
    bay.add(boltRing(boltMat, 10, 1.065, -1.745, 0.032));
    const botGlow = mesh(seamGlowGeo, cyanBorder, bay, 0, -1.862, 0);
    botGlow.rotation.x = Math.PI / 2;
    const footGlow = mesh(glowRingGeo, purpleBorder, bay, 0, -2.2, 0);
    footGlow.scale.setScalar(1.08);
    footGlow.rotation.x = Math.PI / 2;

    const midRing = mesh(ringMidGeo, railMaterial, bay, 0, -0.78, 0);
    midRing.rotation.x = Math.PI / 2;
    const midGlow = mesh(glowRingGeo, cyanBorder, bay, 0, -0.75, 0);
    midGlow.rotation.x = Math.PI / 2;

    const topCollar = mesh(ringOuterGeo, railMaterial, bay, 0, 1.32, 0);
    topCollar.rotation.x = Math.PI / 2;
    const topGlow = mesh(glowRingGeo, purpleBorder, bay, 0, 1.35, 0);
    topGlow.rotation.x = Math.PI / 2;
    // Hood: turned chrome cap with bolts under the flange and a dark crown.
    mesh(hoodGeo, railMaterial, bay);
    bay.add(boltRing(boltMat, 10, 1.065, 1.675, 0.032, true));
    mesh(crownCapGeo, darkBaseMat, bay, 0, 2.25, 0);
    const crownGlow = mesh(seamGlowGeo, cyanBorder, bay, 0, 1.815, 0);
    crownGlow.scale.setScalar(0.985);
    crownGlow.rotation.x = Math.PI / 2;

    for (const side of [-1, 1]) {
      mesh(strutGeo, railMaterial, bay, side * 1.075, -0.03, 0);
      mesh(
        borderStripGeo,
        side < 0 ? cyanBorder : purpleBorder,
        bay,
        side * 1.02,
        -0.02,
        0.16,
      );
    }

    mesh(shieldGeo, rearShieldMat, bay, 0, -0.02, 0);
    mesh(chamberGeo, glassChamberMat, bay, 0, -0.02, 0);

    const frame = new T.Group();
    bay.add(frame);
    activeFrames.push(frame);
    createSpecimen(i, frame, f);
    const particles = createChamberParticles(i, accentHex);
    bay.add(particles.points);
    chamberParticles.push(particles);

    const labelMat = new T.MeshBasicMaterial({
      map: trackLabel(i),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      side: T.DoubleSide,
    });
    mesh(labelGeo, labelMat, bay, 0, 1.52, 1.1);
  }

  root.updateMatrixWorld(true);
  for (const y of [-2.28, 2.32]) {
    const pts = panels.map((bay) =>
      root.worldToLocal(bay.localToWorld(new T.Vector3(0, y, 0))),
    );
    const curve = new T.CatmullRomCurve3(pts);
    mesh(
      new T.TubeGeometry(curve, 80, y < 0 ? 0.085 : 0.095, 10, false),
      railMaterial,
      root,
    );
    mesh(
      new T.TubeGeometry(curve, 80, 0.02, 6, false),
      f.glow(cyan, 1.15),
      root,
    );
  }

  for (const i of [0, 2, 4]) {
    const px = panels[i].position.x;
    const pz = panels[i].position.z;
    mesh(
      new T.CylinderGeometry(0.08, 0.14, 0.72, 14),
      railMaterial,
      root,
      px,
      -2.64,
      pz,
    );
    mesh(
      new T.CylinderGeometry(0.45, 0.55, 0.14, 24),
      darkBaseMat,
      root,
      px,
      -2.98,
      pz,
    );
  }

  return {
    root,
    panels,
    activeFrames,
    chamberParticles,
    borderMaterials,
    bayRestPos,
    bayThetas,
    focusWeights,
  };
}

export function updateTracks(
  tracks: ReturnType<typeof createTracks>,
  activeIndex: number,
  time: number,
  dt: number,
  reduced: boolean,
) {
  const dampAlpha = reduced ? 1 : 1 - Math.exp(-8 * dt);

  tracks.panels.forEach((bay, index) => {
    const targetWeight = index === activeIndex ? 1 : 0;
    tracks.focusWeights[index] = T.MathUtils.lerp(
      tracks.focusWeights[index],
      targetWeight,
      dampAlpha,
    );
    const w = tracks.focusWeights[index];
    const rest = tracks.bayRestPos[index];
    const theta = tracks.bayThetas[index];
    const push = w * 0.55 - (1 - w) * 0.08;
    const floatY = reduced ? 0 : Math.sin(time * 0.85 + index * 1.3) * 0.055;
    bay.position.set(
      rest.x + Math.sin(theta) * -push,
      rest.y + floatY,
      rest.z + Math.cos(theta) * push,
    );
    const s = T.MathUtils.lerp(0.94, 1.07, w);
    bay.scale.setScalar(s);

    const matA = tracks.borderMaterials[index * 2];
    const matB = tracks.borderMaterials[index * 2 + 1];
    const pulse = reduced ? 0 : Math.sin(time * 2.1 + index * 0.9) * 0.12;
    matA.opacity = 0.5 + w * 0.5 + pulse * 0.4;
    matB.opacity = 0.45 + w * 0.5 - pulse * 0.4;
  });

  tracks.chamberParticles.forEach((p, index) => {
    p.mat.uniforms.uTime.value = reduced ? 0 : time;
    p.mat.uniforms.uActive.value = tracks.focusWeights[index];
  });

  tracks.activeFrames.forEach((frame, i) => {
    const w = tracks.focusWeights[i];
    frame.rotation.y = reduced ? 0 : time * (0.18 + w * 0.2) + i * 0.7;
    frame.rotation.x = reduced ? 0 : Math.sin(time * 0.45 + i * 1.4) * 0.08;
    frame.children.forEach((object) => {
      if (object.userData.rest) {
        const rest = object.userData.rest as T.Vector3;
        const step = reduced ? 0 : Math.sin(time * 1.2 + i + rest.x * 3) * 0.04;
        object.position.y = rest.y + step;
        if (object.userData.crystal) {
          const spread = 1 + w * 0.18;
          object.position.x = rest.x * spread;
          object.position.z = rest.z * spread;
        }
      }
      if (object.userData.ring !== undefined) {
        const ringIndex = Number(object.userData.ring);
        object.rotation.y =
          (ringIndex - 1) * 0.35 + (reduced ? 0 : time * (0.25 + w * 0.35));
        object.rotation.x =
          0.38 +
          ringIndex * 0.44 +
          (reduced ? 0 : Math.sin(time * 0.6 + ringIndex) * 0.14);
      }
      if (object.userData.knot) {
        object.scale.setScalar(
          1 + (reduced ? 0 : Math.sin(time * 1.6) * (0.025 + w * 0.04)),
        );
      }
      if (object.userData.cubeFace) {
        const dir = object.userData.cubeFace as T.Vector3;
        const dist =
          0.32 +
          w * 0.2 +
          (reduced
            ? 0
            : Math.sin(time * 1.3 + Number(object.userData.cubeIndex)) * 0.04);
        object.position.set(dir.x * dist, -0.05 + dir.y * dist, dir.z * dist);
      }
      if (object.userData.galaxy && object instanceof T.Points) {
        object.rotation.z = reduced ? 0 : time * (0.12 + w * 0.2);
      }
    });
  });
}
