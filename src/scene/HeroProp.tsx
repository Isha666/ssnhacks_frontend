import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as T from 'three';
import { materials } from './builders';
import { createAboutEngine } from './HeroEngine';
import { weaveEntrance } from './HeroWeave';

export function HeroProp() {
  const startedAt = useRef<number | null>(null);
  const duration = window.innerWidth <= 680 ? 700 : 1050;
  const reduced = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const scene = useMemo(() => {
    const engine = createAboutEngine(materials());
    const weave = weaveEntrance(engine.root);
    const group = new T.Group();
    group.add(engine.root, weave.root);
    group.scale.setScalar(.34);
    return { engine, weave, group };
  }, []);
  useEffect(() => () => {
    const geometries = new Set<T.BufferGeometry>();
    const mats = new Set<T.Material>();
    scene.group.traverse(o => {
      if (o instanceof T.Mesh || o instanceof T.Points) {
        geometries.add(o.geometry);
        (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => mats.add(m));
      }
    });
    geometries.forEach(g => g.dispose()); mats.forEach(m => m.dispose());
  }, [scene]);
  useFrame((state, frameDelta) => {
    const delta = Math.min(frameDelta, .05);
    const bounds = state.gl.domElement.getBoundingClientRect();
    const visibleHeight = Math.min(bounds.bottom, window.innerHeight) - Math.max(bounds.top, 0);
    const visible = visibleHeight >= Math.min(bounds.height * .4, 180);
    if (visible && startedAt.current === null) startedAt.current = performance.now();
    const f = reduced ? 1 : startedAt.current === null ? 0 : Math.min(1, (performance.now() - startedAt.current) / duration);
    state.gl.domElement.dataset.formation = f.toFixed(3);
    scene.weave.formation.value = f;
    scene.weave.material.uniforms.formation.value = f;
    scene.weave.material.uniforms.ratio.value = state.gl.getPixelRatio();
    scene.weave.height.value = (-4.8 + f * 9.8) * .34;
    scene.weave.root.visible = f < 1;
    const a = f * Math.PI * 4;
    scene.weave.wand.position.set(Math.cos(a)*2.45, -4.8+f*9.8, Math.sin(a)*2.45);
    scene.weave.wand.rotation.z = -.5 + Math.sin(a)*.45;
    if (!reduced) scene.engine.city.rotation.y += delta * .12;
    scene.group.rotation.y = reduced ? 0 : state.pointer.x * .07;
  });
  return <>
    <ambientLight intensity={.35}/>
    <directionalLight position={[4,6,5]} intensity={2.8} color="#e8d5ff"/>
    <directionalLight position={[-4,2,4]} intensity={1.8} color="#a4e9db"/>
    <pointLight position={[0, 0, 1]} intensity={1.3} color="#d8b4ff"/>
    <primitive object={scene.group}/>
  </>;
}
