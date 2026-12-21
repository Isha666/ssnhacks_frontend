import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as T from 'three';
import { materials } from './builders';
import { createSignalBeacon, glowTexture, halo } from './SignalBeacon';
import { MOUTH, voyage } from './SignalVoyage';
import { portal, signalTravel } from './signalPortal';

/**
 * Scaled-down real 3D Infinity Signal Beacon from WorkshopParts.ts in electric blue.
 */
export function SignalProp() {
  const hostRef = useRef<T.Group>(null);

  const beacon = useMemo(() => {
    const f = materials();
    const built = createSignalBeacon(f);
    built.root.scale.setScalar(0.5);
    return built;
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    host.add(beacon.root);
    return () => {
      host.remove(beacon.root);
    };
  }, [beacon]);

  const rocket = useMemo(() => {
    const group = new T.Group();
    const material = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: T.DoubleSide });
    const plane = new T.Mesh(new T.PlaneGeometry(1, 1), material);
    plane.renderOrder = 2;
    const glow = halo(glowTexture(), '#818cf8', 1);
    group.add(glow, plane);
    group.visible = false;
    return { group, plane, material, glow, art: null as null | { x: number; y: number; w: number; h: number } };
  }, []);
  const motion = useRef({ shown: 0, last: 0, direction: 1 });

  useEffect(() => {
    beacon.loop.add(rocket.group);
    // Paint the travelling SVG rocket onto the in-tube plane, so it is the same craft.
    const source = document.querySelector<SVGSVGElement>('.journey-rocket-svg');
    if (source) {
      const svg = source.cloneNode(true) as SVGSVGElement;
      const box = source.viewBox.baseVal;
      svg.removeAttribute('class');
      svg.setAttribute('width', String(box.width * 2));
      svg.setAttribute('height', String(box.height * 2));
      svg.querySelector('.rocket-thruster-plume')?.setAttribute('transform', 'translate(230 314) scale(1 .4) translate(-230 -314)');
      const image = new Image();
      image.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = image.width; canvas.height = image.height;
        canvas.getContext('2d')!.drawImage(image, 0, 0);
        const texture = new T.CanvasTexture(canvas);
        texture.colorSpace = T.SRGBColorSpace;
        rocket.material.map = texture;
        rocket.material.needsUpdate = true;
        rocket.art = { x: box.x, y: box.y, w: box.width, h: box.height };
      };
      image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`;
    }
    return () => { beacon.loop.remove(rocket.group); portal.el = null; };
  }, [beacon, rocket]);

  useFrame(({ clock, camera, size, gl }, delta) => {
    const t = clock.getElapsedTime();
    beacon.signalMat.uniforms.time.value = t;
    beacon.waves.uniforms.time.value = t;

    beacon.loop.updateWorldMatrix(true, false);
    const mouth = beacon.loop.localToWorld(MOUTH.clone()).project(camera);
    portal.el = gl.domElement;
    portal.x = (mouth.x + 1) * size.width / 2;
    portal.y = (1 - mouth.y) * size.height / 2;

    const target = signalTravel();
    const state = motion.current;
    if (Math.abs(target - state.last) > 0.0005) state.direction = target > state.last ? 1 : -1;
    state.last = target;
    state.shown += (target - state.shown) * (1 - Math.exp(-Math.min(delta, 0.1) * 9));
    beacon.signalMat.uniforms.surge.value = 0.35 + state.shown * 0.9;

    rocket.group.visible = target > 0.004 && !!rocket.art;
    if (!rocket.group.visible || !rocket.art) return;
    const u = Math.max(0, Math.min(1, (state.shown - 0.004) / 0.95));
    const point = voyage.getPointAt(u);
    const heading = voyage.getTangentAt(u).multiplyScalar(state.direction);
    rocket.group.position.copy(point);

    // Face the camera while the nose follows the tube.
    const world = beacon.loop.localToWorld(point.clone());
    const toCamera = beacon.loop.worldToLocal(camera.position.clone()).sub(point).normalize();
    const face = toCamera.addScaledVector(heading, -toCamera.dot(heading)).normalize();
    const side = new T.Vector3().crossVectors(heading, face);
    rocket.plane.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(side, heading, face));

    // Same on-screen size as the SVG rocket at hand-over.
    const fov = (camera as T.PerspectiveCamera).fov * Math.PI / 180;
    const perPixel = 2 * camera.position.distanceTo(world) * Math.tan(fov / 2) / size.height;
    const art = rocket.art;
    const unit = Math.min(230 / art.w, 270 / art.h) * (window.innerWidth <= 600 ? 0.4 : 0.52)
      * perPixel / beacon.root.scale.x;
    rocket.plane.scale.set(art.w * unit, art.h * unit, 1);
    rocket.plane.position.set((art.x + art.w / 2 - 230) * unit, -(art.y + art.h / 2 - 170) * unit, 0)
      .applyQuaternion(rocket.plane.quaternion);
    rocket.glow.scale.setScalar(150 * unit);
  });

  return (
    <>
      <ambientLight intensity={0.25} />
      <directionalLight position={[4, 5, 5]} intensity={2.2} color="#a5b4fc" />
      <directionalLight position={[-4, 2, 4]} intensity={1.2} color="#6366f1" />
      <pointLight position={[0, 1.4, 3]} intensity={2.2} color="#6366f1" />
      <group ref={hostRef} position={[0, -0.15, 0]} />
    </>
  );
}
