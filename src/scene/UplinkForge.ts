import * as T from 'three';
import { mesh, roundedDisc, random, type Finishes } from './builders';

const noiseGLSL = `float hash(vec3 p){p=fract(p*.3183099+vec3(.1,.2,.3));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

function glowTexture(size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2,
  );
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.18, 'rgba(255,255,255,.55)');
  g.addColorStop(0.5, 'rgba(255,255,255,.12)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

function halo(texture: T.Texture, color: string, scale: number) {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map: texture,
      color,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      toneMapped: false,
    }),
  );
  sprite.scale.setScalar(scale);
  return sprite;
}

function fresnelGlass(color: string, strength = 1) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: {
      tint: { value: new T.Color(color) },
      time: { value: 0 },
      power: { value: strength },
    },
    vertexShader: `varying vec3 vN,vV,vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=position;vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform vec3 tint;uniform float time,power;varying vec3 vN,vV,vP;
void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.2);
float streak=smoothstep(.965,1.,sin(vP.y*2.2+vP.x*1.4-time*.7)*.5+.5)*.35;
vec3 c=tint*(.06+f*1.25*power)+vec3(.9,.95,1.)*(f*.3+streak);
gl_FragColor=vec4(c,.05+f*.5*power+streak*.4);}`,
  });
}

function rimRing(
  radius: number,
  y: number,
  color: string,
  parent: T.Object3D,
  tube = 0.035,
) {
  const ring = mesh(
    new T.TorusGeometry(radius, tube, 10, 64),
    new T.MeshBasicMaterial({
      color: new T.Color(color).multiplyScalar(1.35),
      toneMapped: false,
    }),
    parent,
    0,
    y,
    0,
  );
  ring.rotation.x = Math.PI / 2;
  return ring;
}

export function createUplinkForge(f: Finishes) {
  const root = new T.Group();
  const blueAccent = '#3b82f6';
  const blueBright = '#93c5fd';
  const FLOOR_Y = -2.9;
  const glow = glowTexture();

  const silverChrome = f.chrome.clone();
  silverChrome.color.set('#dce8ff');
  silverChrome.metalness = 0.78;
  silverChrome.roughness = 0.22;
  silverChrome.emissive = new T.Color('#1e3a8a');
  silverChrome.emissiveIntensity = 0.22;

  // Tiered chrome pedestal
  const tiers: [number, number, number, T.Material][] = [
    [2.2, 0.28, FLOOR_Y + 0.14, silverChrome],
    [1.82, 0.2, FLOOR_Y + 0.38, f.dark],
    [1.45, 0.22, FLOOR_Y + 0.59, silverChrome],
  ];
  for (const [r, h, y, mat] of tiers) {
    mesh(roundedDisc(r, r * 1.03, h, 64, 0.06), mat, root, 0, y, 0);
    rimRing(r + 0.012, y + h / 2 - 0.03, blueBright, root, 0.026);
  }
  rimRing(2.28, FLOOR_Y + 0.04, blueAccent, root, 0.048);

  // Glass capsule
  const capsule = new T.Group();
  capsule.position.y = 0.15;
  root.add(capsule);
  const glass = fresnelGlass(blueBright, 1.25);
  mesh(new T.CapsuleGeometry(1.0, 2.3, 8, 36), glass, capsule);

  for (const s of [1, -1]) {
    const cap = mesh(
      new T.CylinderGeometry(0.7, 0.95, 0.3, 36),
      silverChrome,
      capsule,
      0,
      s * 1.82,
      0,
    );
    cap.rotation.x = s > 0 ? 0 : Math.PI;
    rimRing(0.84, s * 1.68, blueBright, capsule, 0.028);
    mesh(
      new T.CylinderGeometry(0.14, 0.2, 0.32, 18),
      f.dark,
      capsule,
      0,
      s * 2.1,
      0,
    );
  }

  // Liquid energy fill shader
  const liquid = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    toneMapped: false,
    uniforms: {
      time: { value: 0 },
      fill: { value: 0.25 },
      color: { value: new T.Color('#4f9cff') },
    },
    vertexShader:
      'varying vec3 vP;varying vec2 vUv;void main(){vP=position;vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 vP;varying vec2 vUv;uniform float time,fill;uniform vec3 color;${noiseGLSL}
void main(){float level=mix(-1.6,1.6,fill)+sin(vUv.x*18.85+time*2.)*.05+sin(vUv.x*6.28*3.-time*1.3)*.03;
if(vP.y>level)discard;float edge=smoothstep(level-.12,level,vP.y);
float bubbles=pow(noise(vec3(vUv.x*30.,vP.y*6.-time*1.6,time*.2)),6.)*2.;
float body=.14+.28*smoothstep(-1.6,level,vP.y);
gl_FragColor=vec4(color*(body+edge*1.4+bubbles),1.);}`,
  });
  mesh(new T.CylinderGeometry(0.88, 0.88, 3.2, 48, 1, true), liquid, capsule);

  // Core + orbiting shards
  const artifact = new T.Group();
  capsule.add(artifact);
  const core = mesh(
    new T.IcosahedronGeometry(0.34, 0),
    new T.MeshBasicMaterial({
      color: new T.Color('#bfdbfe').multiplyScalar(1.3),
      toneMapped: false,
    }),
    artifact,
  );
  artifact.add(halo(glow, '#60a5fa', 2.2));

  const rand = random(911);
  const shardMat = new T.MeshPhysicalMaterial({
    color: '#dbeafe',
    metalness: 0.55,
    roughness: 0.18,
    clearcoat: 1,
    emissive: new T.Color('#2563eb'),
    emissiveIntensity: 0.65,
  });
  const shards = new T.InstancedMesh(
    new T.TetrahedronGeometry(0.18, 0),
    shardMat,
    12,
  );
  const shardSeeds = Array.from({ length: 12 }, (_, i) => ({
    angle: (i / 12) * Math.PI * 2 + rand() * 0.5,
    radius: 1.55 + rand() * 0.9,
    y: -1.1 + rand() * 2.4,
    speed: 0.3 + rand() * 0.4,
  }));
  artifact.add(shards);

  // Gyroscope rings with glowing beads
  const tm = new T.Matrix4();
  const gyros = [1.85, 2.15, 2.45].map((r, i) => {
    const g = new T.Group();
    g.position.y = 0.15;
    root.add(g);
    mesh(new T.TorusGeometry(r, 0.038, 8, 56), silverChrome, g);
    const beads = new T.InstancedMesh(
      new T.SphereGeometry(0.055, 8, 8),
      new T.MeshBasicMaterial({
        color: new T.Color(i === 1 ? '#93c5fd' : blueAccent).multiplyScalar(1.35),
        toneMapped: false,
      }),
      6,
    );
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      tm.makeTranslation(Math.cos(a) * r, Math.sin(a) * r, 0);
      beads.setMatrixAt(k, tm);
    }
    g.add(beads);
    g.rotation.set(Math.PI / 2 + (i - 1) * 0.5, i * 0.7, 0);
    return g;
  });

  // 4 curved clamp arms
  for (let k = 0; k < 4; k++) {
    const pivot = new T.Group();
    pivot.rotation.y = (k / 4) * Math.PI * 2 + Math.PI / 4;
    root.add(pivot);
    const arm = new T.Group();
    arm.position.set(1.32, FLOOR_Y + 0.65, 0);
    pivot.add(arm);
    const path = new T.CatmullRomCurve3([
      new T.Vector3(0, 0, 0),
      new T.Vector3(0.42, 0.95, 0),
      new T.Vector3(0.28, 2.05, 0),
      new T.Vector3(-0.24, 2.65, 0),
    ]);
    mesh(new T.TubeGeometry(path, 28, 0.068, 8), silverChrome, arm);
    mesh(new T.SphereGeometry(0.11, 12, 12), f.dark, arm);
    const tip = halo(glow, blueBright, 0.5);
    tip.position.copy(path.getPoint(1));
    arm.add(tip);
  }

  return {
    root,
    glass,
    liquid,
    core,
    shards,
    shardSeeds,
    gyros,
  };
}
