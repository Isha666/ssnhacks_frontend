import * as T from 'three';
import { mesh, roundedDisc, type Finishes } from './builders';

const noiseGLSL = `float hash(vec3 p){p=fract(p*.3183099+vec3(.1,.2,.3));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}float fbm(vec3 p){return noise(p)*.55+noise(p*2.04)*.27+noise(p*4.1)*.13;}`;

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
      color: new T.Color(color).multiplyScalar(1.2),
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

/**
 * Real 3D Oracle from WorkshopParts.ts, re-accented to metallic silver & pearl white
 * (#9ba5b3, #edf1f6) per the specification.
 */
export function createOracleSculpture(f: Finishes) {
  const root = new T.Group();
  const silver = '#9ba5b3';
  const pearl = '#edf1f6';
  const FLOOR_Y = -2.85;
  const glow = glowTexture();

  const chromeMat = f.chrome.clone();
  chromeMat.color.set('#e2e8f0');

  // Tiered chrome pedestal
  const tiers: [number, number, number, T.Material][] = [
    [2.1, 0.28, FLOOR_Y + 0.14, chromeMat],
    [1.75, 0.2, FLOOR_Y + 0.38, f.dark],
    [1.4, 0.22, FLOOR_Y + 0.59, chromeMat],
  ];
  for (const [r, h, y, mat] of tiers) {
    mesh(roundedDisc(r, r * 1.03, h, 64, 0.06), mat, root, 0, y, 0);
    rimRing(r + 0.012, y + h / 2 - 0.03, pearl, root, 0.022);
  }
  rimRing(2.18, FLOOR_Y + 0.04, silver, root, 0.045);

  // Column
  mesh(
    new T.CylinderGeometry(0.12, 0.22, 2.25, 24),
    chromeMat,
    root,
    0,
    FLOOR_Y + 1.85,
    0,
  );

  // Sphere & plasma core
  const sphere = new T.Group();
  sphere.position.y = 0.45;
  root.add(sphere);

  const plasma = new T.ShaderMaterial({
    toneMapped: false,
    uniforms: {
      time: { value: 0 },
      colorA: { value: new T.Color(silver) },
      colorB: { value: new T.Color(pearl) },
      pulse: { value: 0 },
    },
    vertexShader: `varying vec3 vN,vV,vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=position;vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying vec3 vN,vV,vP;uniform float time,pulse;uniform vec3 colorA,colorB;${noiseGLSL}
void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.);
float n=fbm(vP*2.4+vec3(0.,time*.25,time*.12));float m=fbm(vP*5.+n*2.-time*.2);
vec3 c=mix(colorA,colorB,smoothstep(.3,.7,m))*(.45+n*0.95)+vec3(1.)*pow(m,4.)*1.2;
c+=colorA*f*1.1+colorB*pulse*.65;gl_FragColor=vec4(c,1.);}`,
  });

  const core = mesh(new T.DodecahedronGeometry(0.82, 0), plasma, sphere);
  const coreShell = mesh(
    new T.IcosahedronGeometry(1.08, 0),
    new T.MeshPhysicalMaterial({
      color: pearl,
      transparent: true,
      opacity: 0.24,
      roughness: 0.08,
      clearcoat: 1,
    }),
    sphere,
  );
  sphere.add(halo(glow, pearl, 3.6));

  // Studded armillary rings
  const m = new T.Matrix4();
  const rings = [0, 1, 2].map((i) => {
    const g = new T.Group();
    sphere.add(g);
    mesh(new T.TorusGeometry(1.58 + i * 0.12, 0.036, 8, 64), chromeMat, g);
    const studs = new T.InstancedMesh(
      new T.BoxGeometry(0.03, 0.14, 0.03),
      new T.MeshBasicMaterial({
        color: new T.Color(i === 1 ? pearl : silver).multiplyScalar(1.2),
        toneMapped: false,
      }),
      24,
    );
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      const r = 1.58 + i * 0.12;
      m.makeRotationZ(a).setPosition(Math.cos(a) * r, Math.sin(a) * r, 0);
      studs.setMatrixAt(k, m);
    }
    g.add(studs);
    g.rotation.set(i * 1.05, i * 0.6, i * 0.35);
    return g;
  });

  return {
    root,
    sphere,
    core,
    coreShell,
    plasma,
    rings,
  };
}
