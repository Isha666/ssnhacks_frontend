import * as T from 'three';

/**
 * Flame and smoke of the launch, drawn on a see-through canvas. Every puff's
 * place, size and age come from the launch clock (how far the page scrolled),
 * so the cloud rolls back in when the visitor scrolls back. Real time only
 * makes it churn.
 */
const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;

/** Light added on top of the page: colour with almost no coverage. */
const ADD = {
  transparent: true,
  depthWrite: false,
  toneMapped: false,
  blending: T.CustomBlending,
  blendSrc: T.OneFactor,
  blendDst: T.OneFactor,
  blendSrcAlpha: T.OneFactor,
  blendDstAlpha: T.OneMinusSrcAlphaFactor,
} as const;

/** The jet: a quad hanging from the nozzle, 1 unit long at scale 1. */
export function createFlame() {
  const geometry = new T.PlaneGeometry(1, 1).translate(0, -0.5, 0);
  const uniforms = { uTime: { value: 0 }, uPower: { value: 0 }, uCut: { value: 0 } };
  const material = new T.ShaderMaterial({
    ...ADD,
    uniforms,
    vertexShader: 'varying vec2 vP;void main(){vP=vec2(uv.x*2.-1.,1.-uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 vP;uniform float uTime,uPower,uCut;${NOISE}
      void main(){
        float d=vP.y;
        // Ragged edge: noise carried down the jet faster than the eye can follow.
        float rag=vn(vec2(vP.x*5.,d*7.-uTime*13.))-.5;
        float fine=vn(vec2(vP.x*13.,d*19.-uTime*21.))-.5;
        float w=mix(.20,.46,smoothstep(0.,.9,d))*(1.+rag*.55*smoothstep(.02,.4,d));
        float x=abs(vP.x)/w;
        float tail=max(1.-smoothstep(.40+rag*.3,1.,d),uCut*(1.-smoothstep(.85,1.,d)));
        float core=exp(-x*x*7.)*exp(-d*1.3);
        float body=exp(-x*x*1.5)*(.8+.5*fine);
        float veil=exp(-x*x*.62);
        float knots=1.+.55*exp(-d*4.5)*cos(d*46.)*exp(-x*x*6.);
        vec3 c=vec3(1.,.97,1.)*core*2.3*knots+vec3(.74,.45,1.)*body*.95+vec3(.26,.30,1.)*veil*.34;
        c*=tail*uPower*(.94+.06*sin(uTime*61.))*smoothstep(1.,.65,abs(vP.x));
        gl_FragColor=vec4(c,clamp((core+body*.45)*tail*uPower,0.,.92));
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  return { mesh, uniforms };
}

/** A soft round glow: on the deck under the jet, and round the nozzle. */
export function createGlow(color: string, falloff = 2.2) {
  const uniforms = { uColor: { value: new T.Color(color) }, uPower: { value: 0 } };
  const mesh = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      ...ADD,
      uniforms,
      vertexShader: 'varying vec2 vP;void main(){vP=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 vP;uniform vec3 uColor;uniform float uPower;
        void main(){float g=pow(max(0.,1.-length(vP)),${falloff.toFixed(1)})*uPower;gl_FragColor=vec4(uColor*g,g*.25);
        #include <colorspace_fragment>
        }`,
    }),
  );
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}

/** Repeatable random numbers: the same cloud on every visit. */
function random(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/**
 * `liftAt` is the vehicle's height (model units) at a launch clock value: the
 * trail is left where the nozzle was at that moment.
 */
export function createSmoke(
  ground: number,
  trail: number,
  liftAt: (clock: number) => number,
  octaves: number,
) {
  const rnd = random(4177);
  const puffs = [
    ...Array.from({ length: ground }, (_, i) => {
      // Two rolling banks, left and right, with a few lobes towards the viewer.
      const spread = (rnd() - 0.35) * 1.5;
      const angle = i % 2 ? spread : Math.PI - spread;
      return {
        x: Math.cos(angle),
        z: Math.sin(angle),
        birth: 0.07 + 0.3 * (i / ground) + rnd() * 0.03,
        reach: 1.5 + rnd() * 2.1,
        size: 0.5 + rnd() * 0.6,
        base: -0.25,
        kind: 0,
        seed: rnd(),
      };
    }),
    ...Array.from({ length: trail }, (_, i) => {
      const birth = 0.24 + 0.2 * (i / trail);
      return {
        x: rnd() - 0.5,
        z: rnd() - 0.5,
        birth,
        reach: 0.5 + rnd() * 0.5,
        size: 0.32 + rnd() * 0.25,
        base: liftAt(birth) - 0.5,
        kind: 1,
        seed: rnd(),
      };
    }),
  ].sort((a, b) => a.z * a.reach - b.z * b.reach); // far ones first

  const geometry = new T.InstancedBufferGeometry();
  const quad = new T.PlaneGeometry(2, 2);
  geometry.index = quad.index;
  geometry.setAttribute('position', quad.attributes.position);
  geometry.setAttribute('uv', quad.attributes.uv);
  const pack = (of: (p: (typeof puffs)[number]) => number[]) =>
    new T.InstancedBufferAttribute(new Float32Array(puffs.flatMap(of)), 4);
  geometry.setAttribute('aMove', pack((p) => [p.x, p.z, p.reach, p.base]));
  geometry.setAttribute('aLife', pack((p) => [p.birth, p.size, p.kind, p.seed]));
  geometry.instanceCount = puffs.length;

  const uniforms = {
    uClock: { value: 0 },
    uTime: { value: 0 },
    uFire: { value: 0 },
    uLift: { value: 0 },
    /** 0 steam from the launch pad, 1 dust of the moon: lower, wider, greyer. */
    uDust: { value: 0 },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec4 aMove,aLife;uniform float uClock,uTime,uLift,uDust;varying vec2 vP;varying float vAge,vSeed,vNear;varying vec3 vToFire;
      void main(){
        float age=(uClock-aLife.x)/mix(.62,.5,aLife.z);
        vAge=age;vSeed=aLife.w;vP=uv*2.-1.;
        float a=clamp(age,0.,1.);
        float roll=1.-exp(-3.2*a);
        vec3 c=vec3(aMove.x*(.45+aMove.z*roll),0.,aMove.y*(.3+aMove.z*.7*roll));
        // Ground smoke hugs the deck first, then its own heat lifts it.
        c.y=aMove.w+mix(.25+a*a*(1.6+1.2*aLife.w),-.5*a,aLife.z);
        c.y*=1.-.72*uDust*(1.-aLife.z);c.x*=1.+.35*uDust;
        c.x+=sin(uTime*.5+aLife.w*30.)*.05*a;
        c.y+=sin(uTime*.37+aLife.w*50.)*.05*a;
        float size=aLife.y*mix(.4+1.75*sqrt(a),.7+1.5*a,aLife.z);
        size*=1.-.3*uDust;
        if(age<=0.||age>=1.||(uDust>.5&&aLife.z>.5))size=0.;
        vec3 fire=vec3(0.,min(uLift,2.)*.5,0.);
        vToFire=(modelViewMatrix*vec4(fire,1.)).xyz-(modelViewMatrix*vec4(c,1.)).xyz;
        vNear=exp(-length((c-fire)*vec3(.8,.9,.5))*.72);
        vec4 mv=modelViewMatrix*vec4(c,1.);
        // Wholly in front of the pad or wholly behind it, never slicing through.
        float unit=length(modelMatrix[0].xyz);
        mv.z+=(aMove.y*(1.-aLife.z)>.3&&abs(c.x)>1.9?3.:-1.6)*unit;
        mv.xy+=position.xy*size*unit;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `varying vec2 vP;varying float vAge,vSeed,vNear;varying vec3 vToFire;uniform float uTime,uFire,uDust;${NOISE}
      float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<${octaves};i++){v+=a*vn(p);p=p*2.07+vec2(3.1,1.7);a*=.5;}return v;}
      void main(){
        float r=length(vP);if(r>1.||vAge<=0.||vAge>=1.)discard;
        float turn=vSeed*6.28;mat2 m=mat2(cos(turn),sin(turn),-sin(turn),cos(turn));
        vec2 q=m*vP*2.3+vSeed*37.+vec2(0.,-uTime*.10);
        float n=fbm(q),n2=fbm(q+vec2(.22,.31));
        // Cauliflower lumps: the noise pushes the edge in and out.
        float body=smoothstep(.0,.26,1.-r+(n-.55)*1.25*smoothstep(.1,.9,r))*smoothstep(1.,.80,r);
        float a=body*smoothstep(0.,.07,vAge)*pow(1.-vAge,1.25)*.88;
        vec3 nor=normalize(vec3(vP*.9+(n-n2)*5.2,sqrt(max(.04,1.-r*r))));
        float sky=.5+.5*dot(nor,normalize(vec3(-.35,.8,.45)));
        float fire=pow(max(0.,.35+.65*dot(nor,normalize(vToFire+vec3(0.,0.,.5)))),1.5)*vNear*uFire;
        float crease=smoothstep(.25,.62,n);
        vec3 c=mix(vec3(.035,.026,.075),vec3(.52,.47,.72),sky*sky*(.25+.95*crease));
        c=mix(c,vec3(dot(c,vec3(.33)))*vec3(.98,.95,1.06)*.72,uDust);a*=1.-.3*uDust;
        c+=vec3(1.,.78,.95)*fire*1.5*(.35+.75*crease)+vec3(.80,.36,.78)*vNear*uFire*.34*crease;
        c=1.-exp(-c*1.35);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        gl_FragColor=vec4(gl_FragColor.rgb*a,a);
      }`,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return {
    mesh,
    uniforms,
    /** Fewer puffs on a device that is struggling. */
    thin(keep: number) {
      geometry.instanceCount = Math.ceil(puffs.length * keep);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
