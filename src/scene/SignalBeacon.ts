import { intake, lemniscatePoint, MOUTH, TUBE_RADIUS } from './SignalVoyage';
import * as T from 'three';
import { mesh, roundedDisc, type Finishes } from './builders';

export function glowTexture(size = 128) {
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

export function halo(texture: T.Texture, color: string, scale: number) {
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
      color: new T.Color(color).multiplyScalar(1.3),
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

class Lemniscate extends T.Curve<T.Vector3> {
  constructor() { super(); }
  getPoint(t: number, target = new T.Vector3()) {
    return lemniscatePoint(t * Math.PI * 2, target);
  }
}

/**
 * Real 3D Infinity Signal-Loop Beacon from WorkshopParts.ts in electric blue.
 */
export function createSignalBeacon(f: Finishes) {
  const root = new T.Group();
  const indigo = '#6366f1';
  const brightIris = '#a5b4fc';
  const FLOOR_Y = -2.85;
  const glow = glowTexture();

  const silverChrome = f.chrome.clone();
  silverChrome.color.set('#e0e7ff');

  // Tiered pedestal
  const tiers: [number, number, number, T.Material][] = [
    [2.1, 0.28, FLOOR_Y + 0.14, silverChrome],
    [1.75, 0.2, FLOOR_Y + 0.38, f.dark],
    [1.4, 0.22, FLOOR_Y + 0.59, silverChrome],
  ];
  for (const [r, h, y, mat] of tiers) {
    mesh(roundedDisc(r, r * 1.03, h, 64, 0.06), mat, root, 0, y, 0);
    rimRing(r + 0.012, y + h / 2 - 0.03, brightIris, root, 0.022);
  }
  rimRing(2.18, FLOOR_Y + 0.04, indigo, root, 0.045);

  mesh(
    new T.CylinderGeometry(0.09, 0.16, 2.75, 16),
    silverChrome,
    root,
    0,
    FLOOR_Y + 2.0,
    0,
  );
  mesh(new T.SphereGeometry(0.24, 18, 18), f.dark, root, 0, 0.2, 0);

  const loop = new T.Group();
  loop.position.y = 0.2;
  root.add(loop);

  const lemniscate = new Lemniscate();
  // Glass, so the rocket stays visible while it flies through.
  const glass = new T.MeshPhysicalMaterial({
    color: '#c7d2fe', metalness: 0.35, roughness: 0.08, clearcoat: 1,
    transparent: true, opacity: 0.2, depthWrite: false,
  });
  mesh(new T.TubeGeometry(lemniscate, 220, TUBE_RADIUS, 24, true), glass, loop).renderOrder = 3;
  mesh(new T.TubeGeometry(intake, 48, TUBE_RADIUS * 0.96, 24, false), glass, loop).renderOrder = 3;

  // Docking collar at the mouth: the point where the beam ends.
  const collar = new T.MeshBasicMaterial({ color: brightIris, toneMapped: false });
  for (const [radius, tube, drop] of [[0.4, 0.035, 0], [0.34, 0.016, 0.14]]) {
    mesh(new T.TorusGeometry(radius, tube, 10, 56), collar, loop, MOUTH.x, MOUTH.y - drop, MOUTH.z)
      .rotation.x = Math.PI / 2;
  }

  const signalMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    toneMapped: false,
    uniforms: {
      time: { value: 0 },
      surge: { value: 0.35 },
      color: { value: new T.Color(indigo) },
    },
    vertexShader:
      'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 vUv;uniform float time,surge;uniform vec3 color;
void main(){float p=pow(fract(vUv.x*3.-time*.35),14.)*2.2+pow(fract(vUv.x*9.+time*.6),30.);
float band=smoothstep(.35,.5,vUv.y)*smoothstep(.65,.5,vUv.y);
gl_FragColor=vec4(color*(.16+p*(.55+surge))*(.25+band),1.);}`,
  });
  mesh(new T.TubeGeometry(lemniscate, 220, TUBE_RADIUS + 0.012, 24, true), signalMat, loop);

  // Antenna and hub
  mesh(
    new T.CylinderGeometry(0.035, 0.05, 1.55, 10),
    silverChrome,
    loop,
    0,
    2.1,
    0,
  );
  const hub = mesh(
    new T.SphereGeometry(0.2, 18, 18),
    new T.MeshBasicMaterial({
      color: new T.Color(brightIris).multiplyScalar(1.35),
      toneMapped: false,
    }),
    loop,
    0,
    2.98,
    0,
  );
  const hubHalo = halo(glow, indigo, 2.4);
  hubHalo.position.copy(hub.position);
  loop.add(hubHalo);

  // Concentric broadcast waves (proper alpha so no dark quad shows on transparent canvas)
  const waves = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.NormalBlending,
    side: T.DoubleSide,
    toneMapped: false,
    uniforms: {
      time: { value: 0 },
      surge: { value: 0.35 },
      color: { value: new T.Color(brightIris) },
    },
    vertexShader:
      'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 vUv;uniform float time,surge;uniform vec3 color;
void main(){vec2 p=(vUv-.5)*2.;float r=length(p);if(r>0.98)discard;
float a=atan(p.y,abs(p.x));
float lobe=smoothstep(1.05,.55,abs(a));
float w=fract(r*2.6-time*.45);float ring=smoothstep(.05,0.,abs(w-.5)-.44);
float fade=smoothstep(.98,.25,r)*smoothstep(.08,.2,r);
float alpha=clamp(ring*lobe*fade*(.65+surge),0.0,1.0);
gl_FragColor=vec4(color,alpha);}`,
  });
  const wavePlane = mesh(
    new T.PlaneGeometry(3.3, 3.3),
    waves,
    loop,
    0,
    2.98,
    -0.05,
  );
  wavePlane.renderOrder = 1;

  return {
    root,
    loop,
    signalMat,
    waves,
  };
}
