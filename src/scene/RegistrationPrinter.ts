import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mesh, random, type Finishes } from './builders';

const MINT = '#5ffad1';
const GOLD = '#ffbf5e';

function createGaugeTexture(): T.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, c.width, c.height);

  const cx = c.width * 0.5 - 12;
  g.strokeStyle = 'rgba(235, 255, 248, 0.92)';
  g.fillStyle = '#eafff8';
  g.textBaseline = 'middle';
  g.font = '700 32px "Space Grotesk", sans-serif';

  for (let i = 1; i <= 7; i++) {
    const frac = i / 8;
    const y = c.height * (1 - frac);
    const isMid = i === 4;
    const w = isMid ? 52 : 26;
    g.lineWidth = isMid ? 4.5 : 2.5;
    g.beginPath();
    g.moveTo(cx - w * 0.5, y);
    g.lineTo(cx + w * 0.5, y);
    g.stroke();
    if (isMid) {
      g.shadowColor = 'rgba(95, 250, 209, 0.85)';
      g.shadowBlur = 10;
      g.fillText('50%', cx + 32, y + 1);
      g.shadowBlur = 0;
    }
  }

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createRegistrationPrinter(f: Finishes) {
  const printer = new T.Group();

  const chrome = f.chrome.clone();
  chrome.color.set('#d2dbe4');
  chrome.roughness = 0.16;
  chrome.metalness = 0.94;
  chrome.envMapIntensity = 0.9;

  const brushed = f.chrome.clone();
  brushed.color.set('#aeb8c4');
  brushed.roughness = 0.28;
  brushed.metalness = 0.9;

  const copper = new T.MeshStandardMaterial({
    color: '#c78548',
    metalness: 0.9,
    roughness: 0.24,
  });

  const dark = new T.MeshStandardMaterial({
    color: '#0e121a',
    metalness: 0.55,
    roughness: 0.42,
  });

  const goldGlow = new T.MeshBasicMaterial({
    color: GOLD,
    toneMapped: false,
  });

  // 4 machined chrome corner feet + leveling pads
  for (const fx of [-1.62, 1.62]) {
    for (const fz of [-0.72, 0.72]) {
      mesh(
        new T.CylinderGeometry(0.28, 0.36, 0.24, 20),
        chrome,
        printer,
        fx,
        -1.52,
        fz,
      );
      mesh(
        new T.CylinderGeometry(0.42, 0.46, 0.14, 20),
        chrome,
        printer,
        fx,
        -1.68,
        fz,
      );
      mesh(
        new T.CylinderGeometry(0.45, 0.47, 0.07, 20),
        dark,
        printer,
        fx,
        -1.78,
        fz,
      );
    }
  }

  // Lower bedplate & chassis core
  mesh(
    new RoundedBoxGeometry(3.85, 0.46, 2.15, 4, 0.12),
    chrome,
    printer,
    0,
    -1.22,
    0,
  );
  mesh(
    new RoundedBoxGeometry(3.5, 1.48, 1.85, 4, 0.14),
    dark,
    printer,
    0,
    -0.36,
    -0.12,
  );

  // Beveled industrial chrome side shells
  const cheekShape = new T.Shape();
  cheekShape.moveTo(-1.12, -1.05);
  cheekShape.lineTo(1.12, -1.05);
  cheekShape.absarc(1.12, -0.35, 0.7, -Math.PI / 2, Math.PI / 2, false);
  cheekShape.lineTo(0.85, 0.58);
  cheekShape.quadraticCurveTo(0.1, 0.85, -1.05, 0.56);
  cheekShape.absarc(-1.05, -0.35, 0.91, Math.PI / 2, (Math.PI * 3) / 2, false);
  cheekShape.closePath();

  const cheekGeo = new T.ExtrudeGeometry(cheekShape, {
    depth: 0.38,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.08,
    bevelThickness: 0.08,
  });
  cheekGeo.rotateY(Math.PI / 2);
  for (const sx of [-1.96, 1.56]) {
    mesh(cheekGeo, chrome, printer, sx, 0.1, 0);
  }

  // Rear upper chrome arch shell & shroud
  mesh(
    new RoundedBoxGeometry(3.62, 0.62, 1.45, 4, 0.18),
    chrome,
    printer,
    0,
    0.66,
    -0.25,
  );
  const upperArch = mesh(
    new T.CylinderGeometry(0.68, 0.68, 3.4, 28, 1, false, 0, Math.PI),
    brushed,
    printer,
    0,
    0.45,
    0.05,
  );
  upperArch.rotation.z = Math.PI / 2;

  // Dual glowing golden vent bars
  for (const vy of [-0.08, -0.28]) {
    mesh(
      new RoundedBoxGeometry(0.08, 0.085, 0.54, 2, 0.03),
      goldGlow,
      printer,
      2.02,
      vy,
      0.34,
    );
  }

  // Front drive roller across paper slot
  const roller = new T.Group();
  roller.position.set(0, 0.44, 0.88);
  printer.add(roller);
  const rollerBody = mesh(
    new T.CylinderGeometry(0.42, 0.42, 3.24, 32),
    chrome,
    roller,
  );
  rollerBody.rotation.z = Math.PI / 2;
  for (const rx of [-1.2, -0.45, 0.45, 1.2]) {
    const band = mesh(
      new T.TorusGeometry(0.424, 0.014, 8, 32),
      dark,
      roller,
      rx,
      0,
      0,
    );
    band.rotation.y = Math.PI / 2;
  }

  // Backlit paper slot bar
  mesh(
    new RoundedBoxGeometry(3.16, 0.12, 0.16, 2, 0.04),
    goldGlow,
    printer,
    0,
    0.04,
    0.9,
  );

  // Bronze internal gears
  const gearShape = (teeth: number, radius: number) => {
    const s = new T.Shape();
    const inner = radius * 0.78;
    for (let i = 0; i < teeth * 2; i++) {
      const a = (i * Math.PI) / teeth;
      const r = i % 2 === 0 ? radius : inner;
      if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    s.closePath();
    return new T.ExtrudeGeometry(s, {
      depth: 0.12,
      bevelEnabled: true,
      bevelSize: 0.02,
      bevelThickness: 0.02,
    });
  };
  const internalGears = [
    { x: -1.48, y: -0.2, z: 0.42, dir: 1 },
    { x: 1.44, y: -0.2, z: 0.42, dir: -1 },
  ].map((gCfg) => {
    const cog = mesh(
      gearShape(14, 0.34),
      copper,
      printer,
      gCfg.x,
      gCfg.y,
      gCfg.z,
    );
    cog.rotation.y = Math.PI / 2;
    cog.userData.dir = gCfg.dir;
    return cog;
  });

  // Top glass ink tank with 50% gauge decal & mint liquid shader
  const tankGroup = new T.Group();
  tankGroup.position.set(0.45, 0.96, -0.2);
  printer.add(tankGroup);

  mesh(
    new T.CylinderGeometry(1.12, 1.18, 0.22, 32),
    chrome,
    tankGroup,
    0,
    0.04,
    0,
  );
  mesh(
    new T.CylinderGeometry(1.04, 1.08, 0.12, 32),
    copper,
    tankGroup,
    0,
    0.18,
    0,
  );

  const jarProfile = [
    new T.Vector2(1.04, 0.22),
    new T.Vector2(1.04, 1.48),
    new T.Vector2(1.0, 1.72),
    new T.Vector2(0.84, 1.94),
    new T.Vector2(0.54, 2.08),
    new T.Vector2(0.46, 2.18),
    new T.Vector2(0.46, 2.28),
  ];
  const glassJarMat = new T.MeshPhysicalMaterial({
    color: '#e6fff8',
    metalness: 0.05,
    roughness: 0.06,
    clearcoat: 1,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    side: T.DoubleSide,
  });
  mesh(new T.LatheGeometry(jarProfile, 32), glassJarMat, tankGroup);
  mesh(
    new T.CylinderGeometry(0.58, 0.56, 0.24, 28),
    chrome,
    tankGroup,
    0,
    2.36,
    0,
  );
  mesh(
    new T.CylinderGeometry(0.5, 0.5, 0.07, 28),
    dark,
    tankGroup,
    0,
    2.24,
    0,
  );

  const gaugeDecal = mesh(
    new T.CylinderGeometry(1.046, 1.046, 1.45, 32, 1, true),
    new T.MeshBasicMaterial({
      map: createGaugeTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.96,
    }),
    tankGroup,
    0,
    0.96,
    0,
  );
  gaugeDecal.rotation.y = Math.PI - 0.04;

  const liquidMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uFill: { value: 0.55 },
      uActive: { value: 0 },
    },
    vertexShader: `
      varying float vHeight;
      varying float vAngle;
      varying vec3 vNormalView;
      uniform float uTime, uFill;
      void main() {
        vHeight = clamp((position.y + 0.72) / 1.44, 0.0, 1.0);
        vAngle = atan(position.z, position.x);
        vec3 p = position;
        float surfaceMask = exp(-abs(vHeight - uFill) * 14.0);
        p.y += sin(position.x * 5.0 + uTime * 2.8) * cos(position.z * 5.0 - uTime * 2.2) * 0.025 * surfaceMask;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      varying float vHeight;
      varying float vAngle;
      varying vec3 vNormalView;
      uniform float uTime, uFill, uActive;
      void main() {
        if (vHeight > uFill + 0.015) discard;
        float depthGrad = smoothstep(0.0, max(0.08, uFill), vHeight);
        float meniscus = exp(-abs(vHeight - uFill) * 48.0);
        float shimmer = 0.88 + 0.12 * sin(vAngle * 3.0 + vHeight * 8.0 - uTime * 2.4);
        vec3 deepCol = vec3(0.06, 0.56, 0.38);
        vec3 midCol = vec3(0.22, 0.98, 0.72);
        vec3 topCol = vec3(0.68, 1.0, 0.90);
        vec3 col = mix(deepCol, midCol, depthGrad) * shimmer + topCol * meniscus * (1.05 + uActive * 0.45);
        float fresnel = pow(1.0 - abs(vNormalView.z), 1.5);
        float alpha = clamp(0.82 + meniscus * 0.16 + fresnel * 0.14, 0.0, 0.96);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  mesh(
    new T.CylinderGeometry(0.92, 0.92, 1.44, 20, 8, false),
    liquidMat,
    tankGroup,
    0,
    0.96,
    0,
  );

  // Rising micro-bubbles
  const bubbleCount = 20;
  const bubbleRand = random(911);
  const bubblePos = new Float32Array(bubbleCount * 3);
  const bubbleSeeds = new Float32Array(bubbleCount * 3);
  for (let i = 0; i < bubbleCount; i++) {
    const a = bubbleRand() * Math.PI * 2;
    const r = Math.sqrt(bubbleRand()) * 0.78;
    bubblePos.set([Math.cos(a) * r, bubbleRand() * 1.44, Math.sin(a) * r], i * 3);
    bubbleSeeds.set([bubbleRand(), 0.25 + bubbleRand() * 0.45, bubbleRand()], i * 3);
  }
  const bubbleGeo = new T.BufferGeometry();
  bubbleGeo.setAttribute('position', new T.BufferAttribute(bubblePos, 3));
  bubbleGeo.setAttribute('aSeed', new T.BufferAttribute(bubbleSeeds, 3));
  const bubbleMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uFill: { value: 0.55 },
    },
    vertexShader: `
      attribute vec3 aSeed;
      uniform float uTime, uFill;
      varying float vVisible;
      void main() {
        float life = fract(aSeed.x + uTime * aSeed.y * 0.45);
        float maxH = max(0.08, uFill) * 1.38;
        vec3 p = vec3(position.x, 0.25 + life * maxH, position.z);
        p.x += sin(uTime * 2.0 + aSeed.z * 6.283) * 0.03;
        vVisible = smoothstep(0.0, 0.15, life) * (1.0 - smoothstep(0.82, 1.0, life));
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp((16.0 + aSeed.z * 14.0) / -mv.z, 2.0, 5.5);
      }
    `,
    fragmentShader: `
      varying float vVisible;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        gl_FragColor = vec4(0.68, 1.0, 0.88, exp(-d * d * 10.0) * 0.85 * vVisible);
      }
    `,
  });
  tankGroup.add(new T.Points(bubbleGeo, bubbleMat));

  // Curved glass fluid feed pipe
  const tankOutletPort = new T.Vector3(0.45 - 1.03, 0.96 + 1.15, -0.2);
  const deckInletPort = new T.Vector3(-1.32, 0.84, 0.08);
  const fluidPipeCurve = new T.CatmullRomCurve3([
    tankOutletPort,
    new T.Vector3(-1.15, 2.08, -0.14),
    new T.Vector3(-1.38, 1.65, 0.02),
    deckInletPort,
  ]);
  mesh(
    new T.TubeGeometry(fluidPipeCurve, 32, 0.125, 12, false),
    glassJarMat,
    printer,
  );
  const pipeFlowMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uBoost: { value: 0 } },
    vertexShader:
      'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime, uBoost;
      void main() {
        float beam = pow(max(0.0, sin(vUv.y * 3.14159)), 1.8);
        float surge = 0.55 + 0.45 * sin(vUv.x * 16.0 - uTime * (2.6 + uBoost * 5.0));
        vec3 col = mix(vec3(0.18, 0.96, 0.68), vec3(0.45, 0.98, 1.0), surge * 0.4);
        gl_FragColor = vec4(col, beam * surge * (0.78 + uBoost * 0.22));
      }
    `,
  });
  mesh(
    new T.TubeGeometry(fluidPipeCurve, 32, 0.072, 8, false),
    pipeFlowMat,
    printer,
  );

  // Emerging cream thermal receipt slip
  const receiptCanvas = document.createElement('canvas');
  receiptCanvas.width = 512;
  receiptCanvas.height = 704;
  const g = receiptCanvas.getContext('2d')!;
  g.fillStyle = '#f7e9d7';
  g.fillRect(0, 0, 512, 704);
  g.fillStyle = '#181920';
  g.font = '700 34px Syne, sans-serif';
  g.textAlign = 'center';
  g.fillText('SSN HACKS 1.0', 256, 120);
  g.font = '600 20px "Space Grotesk", sans-serif';
  g.fillStyle = '#484441';
  g.fillText('REGISTRATION SLIP', 256, 180);
  g.fillStyle = '#188f69';
  g.fillRect(96, 260, 320, 68);
  g.fillStyle = '#ffffff';
  g.fillText('TEAM REGISTERED', 256, 302);
  const receiptTex = new T.CanvasTexture(receiptCanvas);
  receiptTex.colorSpace = T.SRGBColorSpace;

  const receipt = mesh(
    new T.PlaneGeometry(1.75, 2.2),
    new T.MeshStandardMaterial({
      map: receiptTex,
      roughness: 0.78,
      side: T.DoubleSide,
    }),
    printer,
    0,
    -0.55,
    1.15,
  );
  receipt.rotation.x = -0.52;

  void MINT;
  return {
    printer,
    roller,
    internalGears,
    liquidMat,
    bubbleMat,
    pipeFlowMat,
    receipt,
  };
}
