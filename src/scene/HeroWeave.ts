import * as T from 'three';
import { random } from './builders';
export function weaveEntrance(engine: T.Group) {
  engine.updateMatrixWorld(true);
  const samples: T.Vector3[] = [],
    rand = random(912),
    point = new T.Vector3();
  engine.traverse((object) => {
    if (!(object instanceof T.Mesh) || object instanceof T.InstancedMesh)
      return;
    const attr = object.geometry.getAttribute("position");
    if (!attr) return;
    const step = Math.max(1, Math.floor(attr.count / 180));
    for (let i = 0; i < attr.count; i += step) {
      point.fromBufferAttribute(attr, i).applyMatrix4(object.matrixWorld);
      samples.push(point.clone());
    }
  });
  const count = 2200,
    positions = new Float32Array(count * 3),
    seeds = new Float32Array(count * 3),
    geo = new T.BufferGeometry();
  for (let i = 0; i < count; i++) {
    samples[Math.floor(rand() * samples.length)].toArray(positions, i * 3);
    seeds.set([rand(), rand(), rand()], i * 3);
  }
  geo.setAttribute("position", new T.BufferAttribute(positions, 3));
  geo.setAttribute("seed", new T.BufferAttribute(seeds, 3));
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { formation: { value: 0 }, ratio: { value: 1 } },
    vertexShader: `attribute vec3 seed;uniform float formation,ratio;varying vec3 c;varying float alpha;void main(){float h=clamp((position.y+5.)/11.,0.,1.);float f=smoothstep(h*.6,h*.6+.32,formation);float a=(h*3.+formation*3.)*6.283+seed.x*.8;vec3 wand=vec3(cos(a)*(2.+seed.y),-5.+formation*11.,sin(a)*(2.+seed.y));vec3 p=mix(wand,position,f);p+=vec3(sin(a*2.),cos(a),sin(a))*(1.-f)*seed.z*.4;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp((18.+seed.z*18.)*ratio/-v.z,1.,5.);alpha=(1.-smoothstep(.85,1.,formation))*.8;c=mix(vec3(.65,.4,1.),vec3(.5,1.,.9),seed.x);}`,
    fragmentShader: `varying vec3 c;varying float alpha;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(c,exp(-r*r*24.)*alpha);}`,
  });
  const root = new T.Points(geo, material);
  root.frustumCulled = false;
  const formation = { value: 0 },
    height = { value: -100 };
  engine.traverse((object) => {
    if (!(object instanceof T.Mesh)) return;
    const mats = Array.isArray(object.material)
      ? object.material
      : [object.material];
    object.material = mats.map((source) => {
      const mat: T.Material = source;
      if (mat instanceof T.ShaderMaterial) return mat;
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.assembly = formation;
        shader.uniforms.assemblyHeight = height;
        shader.vertexShader =
          "varying float assemblyY;\n" +
          shader.vertexShader.replace(
            "#include <project_vertex>",
            `#include <project_vertex>
 vec4 assemblyPosition=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 assemblyPosition=instanceMatrix*assemblyPosition;
 #endif
 assemblyY=(modelMatrix*assemblyPosition).y;`,
          );
        shader.fragmentShader =
          "uniform float assembly,assemblyHeight;varying float assemblyY;\n" +
          shader.fragmentShader.replace(
            "#include <clipping_planes_fragment>",
            "#include <clipping_planes_fragment>\n if(assembly<.999 && assemblyY > assemblyHeight) discard;",
          );
      };
      mat.customProgramCacheKey = () => "woven-assembly";
      return mat;
    });
    if (!Array.isArray(object.material) || mats.length === 1)
      object.material = (object.material as T.Material[])[0];
  });
  const wand = new T.Group();
  const rod = new T.Mesh(
    new T.CylinderGeometry(0.016, 0.026, 0.75, 12),
    new T.MeshPhysicalMaterial({
      color: "#e8def4",
      metalness: 0.85,
      roughness: 0.15,
    }),
  );
  rod.position.y = -0.375;
  wand.add(rod);
  const tip = new T.Mesh(
    new T.IcosahedronGeometry(0.06, 1),
    new T.MeshBasicMaterial({
      color: new T.Color("#ffe7a2").multiplyScalar(1.1),
    }),
  );
  wand.add(tip);
  const haloGeo = new T.PlaneGeometry(0.65, 0.65),
    haloMat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      vertexShader:
        "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying vec2 u;void main(){vec2 p=u-.5;float r=length(p);float c=exp(-r*r*60.);float rays=(exp(-abs(p.x)*100.)+exp(-abs(p.y)*100.))*exp(-r*9.);gl_FragColor=vec4(mix(vec3(.7,.45,1.),vec3(1.,.9,.6),c),c*.9+rays*.45);}",
    });
  wand.add(new T.Mesh(haloGeo, haloMat));
  root.add(wand);
  const trailGeo = new T.BufferGeometry(),
    trailData = new Float32Array(220 * 3);
  for (let i = 0; i < 220; i++) trailData.set([i / 219, rand(), rand()], i * 3);
  trailGeo.setAttribute("position", new T.BufferAttribute(trailData, 3));
  const trail = new T.Points(
    trailGeo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { formation: formation },
      vertexShader:
        "uniform float formation;varying float alpha;void main(){float f=max(0.,formation-position.x*.15);float a=f*12.566;vec3 p=vec3(cos(a)*2.45,-4.8+f*9.8,sin(a)*2.45);p+=vec3(position.y-.5,position.z-.5,0.)*.15*position.x;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(35./-v.z,1.,5.);alpha=1.-position.x;}",
      fragmentShader:
        "varying float alpha;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.85,.67,1.,exp(-d*d*28.)*alpha*.85);}",
    }),
  );
  trail.frustumCulled = false;
  root.add(trail);
  return { root, material, formation, wand, height };
}
