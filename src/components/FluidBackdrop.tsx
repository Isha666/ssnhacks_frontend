import { deviceQuality } from '../scene/deviceQuality';
import { heroLight } from '../scene/heroLight';
import { silkNoise } from '../scene/silkNoise';
import { useEffect, useRef } from 'react';
import { createBeamRoute, createPageMesh, PAD_BEND } from '../scene/beamPath';
import { LEVELS, onFrame, type Frame } from '../scene/frameLoop';
import { drawReadingMask } from '../scene/readingMask';
import { measureDock, measurePad, measureWords } from '../scene/launch/measure';
import { publishBeam } from '../scene/beamJourney';
import { whenIdle } from '../scene/whenIdle';

const SECTION_IDS = ['hero', 'about', 'brochure', 'prizes', 'tracks', 'timeline', 'register', 'submit', 'faq', 'contact'];
const SECTION_PALETTES: Array<{
  a: [number, number, number];
  b: [number, number, number];
  base: [number, number, number];
}> = [
  // 01 Hero: cyan & lavender
  { a: [0.36, 0.78, 0.92], b: [0.78, 0.62, 0.98], base: [0.04, 0.045, 0.1] },
  // 02 About: lavender & silver
  { a: [0.65, 0.54, 0.89], b: [0.83, 0.74, 0.98], base: [0.05, 0.04, 0.1] },
  // 03 Brochure: distinct blush pink & rose
  { a: [0.96, 0.45, 0.71], b: [0.99, 0.78, 0.88], base: [0.075, 0.024, 0.052] },
  // 04 Prizes: gold & amber
  { a: [0.95, 0.72, 0.34], b: [1.0, 0.89, 0.62], base: [0.055, 0.042, 0.03] },
  // 05 Tracks: cyan & teal
  { a: [0.22, 0.82, 0.88], b: [0.58, 0.96, 0.89], base: [0.03, 0.055, 0.085] },
  // 06 Timeline: crimson & coral
  { a: [0.92, 0.22, 0.3], b: [1.0, 0.54, 0.46], base: [0.065, 0.025, 0.038] },
  // 07 Registration: emerald & mint
  { a: [0.12, 0.72, 0.56], b: [0.62, 0.98, 0.82], base: [0.025, 0.06, 0.058] },
  // 08 Submission: deeper cobalt & dark ocean blue
  { a: [0.12, 0.42, 0.86], b: [0.36, 0.68, 0.96], base: [0.02, 0.038, 0.085] },
  // 09 FAQ: metallic silver & pearl white
  { a: [0.61, 0.65, 0.7], b: [0.93, 0.95, 0.96], base: [0.045, 0.048, 0.075] },
  // 10 Contact: electric indigo / deep iris
  { a: [0.39, 0.40, 0.95], b: [0.65, 0.71, 0.99], base: [0.032, 0.030, 0.088] },
];

function lerp3(
  x: [number, number, number],
  y: [number, number, number],
  t: number,
): [number, number, number] {
  return [
    x[0] + (y[0] - x[0]) * t,
    x[1] + (y[1] - x[1]) * t,
    x[2] + (y[2] - x[2]) * t,
  ];
}

/**
 * Unified WebGL Liquid-Silk Shader spanning all 10 sections cleanly,
 * using document coordinates to keep its path steady across viewports.
 */
function drawLight(canvas: HTMLCanvasElement) {
  const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches;

  const gl = canvas.getContext('webgl', {
    alpha: false,
    antialias: false,
    powerPreference: 'default',
    depth: false,
    stencil: false,
    preserveDrawingBuffer: false,
  });
  if (!gl) return () => {};

  const meshStep = 16;
  let rows = 1;
  let vertices = new Float32Array((rows + 1) * 8);
  const vsSource = `
    attribute vec2 aPos;
    attribute float aDocY;
    attribute float aPageY;
    uniform float uPageScroll;
    uniform float uViewHeight;
    varying float vDocY;
    varying float vPageY;
    varying vec2 vUv;
    void main() {
      vPageY = aPageY;
      vDocY = aDocY;
      float screenY = 1.0 - 2.0 * (aPageY - uPageScroll) / uViewHeight;
      vec2 screen = vec2(aPos.x, screenY);
      vUv = screen * 0.5 + 0.5;
      gl_Position = vec4(screen, 0.0, 1.0);
    }
  `;

  const fsSource = `
    precision highp float;
    varying vec2 vUv;
    uniform float uTime;
    uniform float uScroll;
    varying float vDocY;
    uniform float uHeadDocY;
    uniform vec2 uRes;
    uniform vec3 uColorA;
    uniform vec3 uColorB;
    uniform vec3 uBase;
    uniform float uPhone;
    uniform bool uSimple;
    uniform float uPinnedLight; // stable strand intensity during pinned phone stages
    uniform float uStageGain; // scroll-driven illumination of the whole beam
    uniform float uDesktopHero;
    uniform vec2 uPad;
    varying float vPageY;
    uniform sampler2D uWords;
    uniform float uPageHeight;
    uniform float uSlide;
    uniform float uTrackSlide;
    uniform vec2 uDock;
    uniform float uCoreY;
    uniform float uRibbonScale;
    uniform vec2 uDrift;
    uniform vec3 uCue; // entrance, inward pulse radius, arrival intensity

    ${silkNoise}

    float streamCenterX(float docY) {
      float t = max(0.0, docY - 1.45);
      float wave = cos(t * 3.14159265);
      float heroBlend = smoothstep(0.6, 1.5, docY);
      float altX = 0.5 + 0.30 * wave;
      // Stand on the launch pad: the same bend as createBeamRoute().
      float fromPad = (docY - uPad.x) / ${PAD_BEND.toFixed(2)};
      float fromDock = (docY - uDock.x) / ${PAD_BEND.toFixed(2)};
      return mix(0.73, altX, heroBlend) + uPad.y * exp(-fromPad * fromPad) + uDock.y * exp(-fromDock * fromDock);
    }

    void main() {
      float docY = vDocY;

      vec2 aspect = vec2(uRes.x / max(1.0, uRes.y), 1.0);
      float phone = uPhone;
      vec2 bgUv = (vUv - .5) * aspect * 1.35;
      bgUv.y = docY * .72;
      vec2 phoneUv = vec2((vUv.x - .5) * .85, docY * .46);
      phoneUv = mat2(.91, .41, -.41, .91) * phoneUv;
      bgUv = mix(bgUv, phoneUv, phone);

      float t = uTime * 0.09;
      float f;
      float bgSilk = 0.0;
      float bgCloud = 0.0;
      vec3 col = uBase;
      if (phone > .5 || uSimple) {
        // One low-frequency gradient outside the hero keeps the beam prominent.
        f = .5 + .22 * mix(sin(docY * 2.4 + vUv.x * 4.0 + t), sin(docY * 2.4 + vUv.x * 4.0), uPinnedLight);
        float ambient = .5 + .5 * cos(vUv.x * 3.14159 - docY * 1.6);
        col += uColorA * ambient * .055;
      } else {
      vec2 q = vec2(
        fbm(bgUv + vec2(0.0, t)),
        fbm(bgUv + vec2(5.2, 1.3 - t * 0.8))
      );
      vec2 r = vec2(noise(bgUv + 2.5 * q + vec2(1.7, 9.2) + 0.14 * t), q.y);
      f = fbm(bgUv + 1.9 * r);

      float bgRidge = 1.0 - abs(sin((f * 3.2 + r.x * 1.4) * 3.14159));
      bgSilk = pow(max(0.0001, clamp(bgRidge, 0.0, 1.0)), 1.8);
      bgCloud = smoothstep(0.25, 0.9, f);

      col = mix(col, uColorA * 0.25, bgCloud * 0.40);
      col += uColorA * bgSilk * 0.095;
      col += uColorB * pow(max(0.0001, bgSilk), 2.0) * 0.08;

      }

      float cx = streamCenterX(docY);
      float warp = 0.018 * sin(docY * 4.0) + 0.008 * mix(sin(docY * 8.0 + t), sin(docY * 8.0), uPinnedLight);
      float dx = (vUv.x - cx + warp) * aspect.x;
      float dist = abs(dx);

      // Reveal both violet branches by page position before illuminating the joined tip.
      float entry = phone * (1. - smoothstep(1.13, 1.5, docY));
      float reveal = 1.0 - smoothstep(-.28 + .16*entry, .08 - .04*entry, docY-uHeadDocY);

      // Both return paths settle onto the exact warped beam before it takes over.
      float joined = smoothstep(1.01,1.13,docY);
      float heroSpectrum = 1.0 - smoothstep(.78, 1.10, docY);
      col = mix(col, vec3(.009, .006, .012), heroSpectrum);
      vec3 spectrum = vec3(.65,.4,1.);
      if (docY < 1.13) {
        // Fold two pairs of silk ribbons into the glass city, mirrored about its centre.
        vec2 p = vec2(vUv.x - .5, (uCoreY - vUv.y) * uRibbonScale);
        float radius = abs(p.x) * 2.;
        float incoming = smoothstep(-.09,.11,radius + uCue.x - 1.);
        float pulse = uSimple ? 0. : 1. - smoothstep(.0,.16,abs(radius-uCue.y));
        // Compress the folds at the rim of the glass and keep their origin fixed.
        vec2 glass = p * vec2(aspect.x, 1.);
        // Quality changes must leave the phone ribbon paths in place.
        float lens = uSimple && phone < .5 ? 0. : exp(-dot(glass,glass)*49.);
        float drift = smoothstep(.08,.46,radius)*(1.-smoothstep(.72,1.,radius));
        p.y += p.y*lens*(.48+.22*uCue.z*(1.-phone));
        p.y += drift*(uDrift.y + uDrift.x*p.x);
        radius *= 1.+.26*lens;
        float spread = mix(.15, .33, uDesktopHero);
        float fade = 1. - smoothstep(.76, 1.05,docY);
        vec3 glow = mix(vec3(.02,.46,.46),vec3(.43,.13,.74),smoothstep(-.25,.25,p.x));
        col += glow * exp(-dot(p,p)*22.) * (.48 + uCue.z*.15) * (1.-.50*phone) * fade * incoming;
        col += vec3(.54,.47,.72)*lens*uCue.z*.10*fade;
        // Use the same silk field on both sides of the city. The lower lanes
        // split vertically so the violet fold has room to move independently.
        for(int i=0;i<4;i++){
          float lane = float(i);

          float phase = lane*2.3 + p.x*5. - uTime*.48;
          float flow = radius*14.-uTime*1.4+lane;
          float fold = sin(radius*6.+phase)*.18 + .09*sin(flow*.6);
          float path = -spread*(smoothstep(0.,.55,radius)*(.75+fold) +
                       radius*(lane*.15-.18));
          if (i==1 || i==3) {
            float reach = smoothstep(0.,mix(.64,.78,uDesktopHero),radius);
            float wave = .15*sin(8.*radius+phase)+.065*sin(flow*.76);
            float depth = i==1 ? .56 : .98;
            float clearance = 1. - .28*uDesktopHero*(1.-smoothstep(.46,.72,radius));
            path = spread*reach*(depth+wave)*clearance;
          }
          float width = .014 + spread*.14*(.5+.5*cos(phase+radius*8.));
          float d = (p.y-path)/width;
          vec3 hue = i==0 ? vec3(.08,.88,.77) : i==2 ? vec3(.94,.19,.59)
                   : i==1 ? vec3(1.,.065,.045) : vec3(.61,.22,1.);
          if (uSimple && abs(d) > 12.) continue;
          if (uSimple) {
            // Keep the same paths and edge colors with a soft double strand.
            float band = 1. / (1. + d*d*3.);
            col += hue * band * (1.-.06*phone) * (.72+.24*cos(d*7.)) * fade * smoothstep(.02,.31,radius);
            continue;
          }
          float silk = .5+.5*cos(d*mix(9.,17.,uDesktopHero)+flow+sin(d*4.+phase)*2.);
          float light = exp(-d*d)*(.29+.48*silk*silk) + (.21-.125*phone)*exp(-d*d*.12)
                      + .65*exp(-d*d*37.);
          float underfold = exp(-d*d*.095)*(.5+.5*cos(d*2.+flow*.5));
          vec3 tint = mix(vec3(.64,.49,1.),hue,smoothstep(.04,.41,radius));
          tint = mix(tint,vec3(1.),pulse*.12);
          col += tint*(light*(.75+.25*cos(flow)+pulse*(.32-.17*phone))+underfold*(.105-.065*phone))
                 *(1.-.10*phone)*fade*incoming*mix(.32,1.,smoothstep(.03,.29,radius));
        }
        if (docY > .88) {
          float turn = clamp((docY-.88)/.185,0.,1.);
          float gather = smoothstep(0.,1.,turn);
          float center = mix(.5,cx-warp,gather);
          float separation = .59*(1.-gather);
          float width = mix(.036,.058,gather);
          float travel = p.y*24.-uTime*1.65;
          for(int i=0;i<2;i++) {
            float signX = i==0 ? -1. : 1.;
            // Compensate for the slope of the smoothstep so steep turns retain thickness.
            float slope = 6.*turn*(1.-turn)*aspect.x*(cx-warp-.5-signX*.59)/.185;
            float thickness = width*sqrt(1.+.36*slope*slope);
            float d = (vUv.x-center-signX*separation)*aspect.x/thickness;
            float ripple = sin(d*3.+travel+signX);
            float silk = .5+.5*cos(d*7.+travel+ripple);
            float energy = exp(-d*d)*(.36+.43*silk*silk)+.22*exp(-d*d*.12);
            vec3 violet = mix(vec3(.61,.22,1.),spectrum,gather);
            col += violet*energy*smoothstep(.88,.902,docY)*(1.-joined)
                   *mix(1.,.48,gather)*mix(1.,reveal,max(phone,smoothstep(.72,.94,docY)));
          }
        }
      }

      // --- MAIN LIQUID-SILK STREAM ---
      float veil = exp(-dist * dist * 18.0);
      float silkRibbon = exp(-dist * dist * 135.0);
      float strands = pow(max(0.0001, 0.5 + 0.5 * cos(dx * 50.0 + f * 6.0 - uTime * 1.15)), 2.8);
      // Move the entire profile with the curve, without modulating its brightness.
      float steadyStrands = pow(max(0.0001, 0.5 + 0.5 * cos(dx * 50.0)), 2.8);
      strands = mix(strands, steadyStrands, uPinnedLight);
      float fineCore = exp(-dist * dist * 850.0) * 0.82;

      vec3 streamCol = uColorA * (veil * 0.27 + silkRibbon * 0.33)
                     + uColorB * (silkRibbon * strands * 0.46 + fineCore * 0.36)
                     + vec3(1.0, 0.98, 0.95) * fineCore * 0.18;

      streamCol = mix(streamCol, spectrum * (veil * .24 + silkRibbon * .6 + fineCore * .55), heroSpectrum);
      // During pinned scrolling the entire moving curve stays lit. The rocket
      // supplies the moving highlight; the background does not pulse with it.
      col += streamCol * mix(reveal, uStageGain, uPinnedLight) * joined;

      float headX = streamCenterX(uHeadDocY) - 0.018 * sin(uHeadDocY * 4.0) - 0.008 * sin(uHeadDocY * 8.0 + t);
      vec2 headDelta = vec2((vUv.x - headX) * aspect.x, (docY - uHeadDocY) * 0.55);
      float headDist = length(headDelta);
      float headGlow = exp(-headDist * headDist * 260.0) * 0.48 + exp(-headDist * headDist * 45.0) * 0.19;
      col += mix(uColorB, vec3(1.0), 0.52) * headGlow * (1.0 - uPinnedLight) * smoothstep(.96,1.12,docY)
           * mix(1., smoothstep(1.01,1.13,uHeadDocY), phone);

      float vig = 1.0 - smoothstep(0.45, 1.3, length(vUv - 0.5) * 1.35);
      col *= (0.78 + 0.22 * vig);

      // Words stay readable: the light behind them is held down softly, hue and shape kept.
      float words = max(texture2D(uWords, vec2(vUv.x, vPageY / uPageHeight)).r,
        max(texture2D(uWords, vec2(vUv.x, (vPageY - uSlide) / uPageHeight)).g,
          texture2D(uWords, vec2(vUv.x, (vPageY - uTrackSlide) / uPageHeight)).b)) * (1.0 - heroSpectrum);
      float bright = max(dot(col, vec3(.30, .52, .18)), .0001);
      float held = bright < .13 ? bright : .13 + .055 * (1.0 - exp(-(bright - .13) * 2.6));
      col *= mix(1.0, held / bright, words);

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };

  const program = gl.createProgram()!;
  const vertexShader = compile(gl.VERTEX_SHADER, vsSource);
  const fragmentShader = compile(gl.FRAGMENT_SHADER, fsSource);
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  gl.deleteShader(vertexShader);
  gl.deleteShader(fragmentShader);

  // Asking whether the shader is ready would hold up the whole page until the
  // driver has compiled it (over a second on a first visit). Look in now and then.
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  let waiting = 0;
  let stopDrawing = () => {};
  const whenCompiled = () => {
    if (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
      waiting = window.setTimeout(whenCompiled, 16);
      return;
    }
    if (gl.getProgramParameter(program, gl.LINK_STATUS)) stopDrawing = draw();
  };

  const draw = () => {
    gl.useProgram(program);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, vertices.byteLength, gl.DYNAMIC_DRAW);
    const loc = gl.getAttribLocation(program, 'aPos');
    const docLoc = gl.getAttribLocation(program, 'aDocY');
    const pageLoc = gl.getAttribLocation(program, 'aPageY');
    gl.enableVertexAttribArray(pageLoc);
    gl.enableVertexAttribArray(loc);
    gl.enableVertexAttribArray(docLoc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 16, 0);
    gl.vertexAttribPointer(docLoc, 1, gl.FLOAT, false, 16, 8);
    gl.vertexAttribPointer(pageLoc, 1, gl.FLOAT, false, 16, 12);
    const uPageScroll = gl.getUniformLocation(program, 'uPageScroll');
    const uViewHeight = gl.getUniformLocation(program, 'uViewHeight');

    const uTime = gl.getUniformLocation(program, 'uTime');
    const uScroll = gl.getUniformLocation(program, 'uScroll');
    const uHeadDocY = gl.getUniformLocation(program, 'uHeadDocY');
    const uRes = gl.getUniformLocation(program, 'uRes');
    const uColorA = gl.getUniformLocation(program, 'uColorA');
    const uColorB = gl.getUniformLocation(program, 'uColorB');
    const uBase = gl.getUniformLocation(program, 'uBase');
    const uSimple = gl.getUniformLocation(program, 'uSimple');
    const uPinnedLight = gl.getUniformLocation(program, 'uPinnedLight');
    const uStageGain = gl.getUniformLocation(program, 'uStageGain');
    const quality = deviceQuality(navigator);
    const constrained = quality !== 'full';
    let pressureScale = quality === 'minimal' ? 0.65 : 1;
    const uPhone = gl.getUniformLocation(program, 'uPhone');
    const uDesktopHero = gl.getUniformLocation(program, 'uDesktopHero');
    const uPad = gl.getUniformLocation(program, 'uPad');
    const uDock = gl.getUniformLocation(program, 'uDock');
    const uDrift = gl.getUniformLocation(program, 'uDrift');
    const uCue = gl.getUniformLocation(program, 'uCue');
    const uCoreY = gl.getUniformLocation(program, 'uCoreY');
    const uRibbonScale = gl.getUniformLocation(program, 'uRibbonScale');

    let viewH = window.innerHeight;
    // A document-positioned strip moves with native compositor scrolling even
    // when the next shader frame is late. Reserve room above and below it.
    const overscan = 192;
    const padding = () => window.innerWidth <= 680 ? overscan : 0;
    let drawH = viewH;
    let viewW = window.innerWidth;
    let level = 0;
    let maxScroll = 1;
    let centers: number[] = [];
    let palettes = SECTION_PALETTES;
    let sectionsForLight: string[] = [];
    let route = createBeamRoute([], window.innerWidth, viewH);
    let pxToDocY = route.map;
    let geometryDirty = true;
    let coreY = 0;

    const wordsTexture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, wordsTexture);
    for (const [name, value] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ]) gl.texParameteri(gl.TEXTURE_2D, name, value);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.uniform1i(gl.getUniformLocation(program, 'uWords'), 0);
    const uPageHeight = gl.getUniformLocation(program, 'uPageHeight');
    const uSlide = gl.getUniformLocation(program, 'uSlide');
    const uTrackSlide = gl.getUniformLocation(program, 'uTrackSlide');
    /** The pinned stage slides over the page from this scroll position, this far. */
    let pin: { from: number; travel: number } | null = null;
    let trackPin: { from: number; travel: number } | null = null;
    const drawWords = () => {
      const pageHeight = document.documentElement.scrollHeight;
      const words = measureWords();
      pin = words.pin;
      trackPin = words.trackPin;
      const { mask, width, height } = drawReadingMask(words.fixed, words.pinned, window.innerWidth, pageHeight, words.tracks);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, mask);
      gl.uniform1f(uPageHeight, pageHeight);
    };

    const measureLayout = () => {
      drawH = Math.max(1, canvas.clientHeight);
      viewH = Math.max(1, drawH - 2 * padding());
      const core = document.querySelector('#hero .current-core')?.getBoundingClientRect();
      if (core) coreY = core.top + window.scrollY + core.height / 2;
      maxScroll = Math.max(1, document.documentElement.scrollHeight - viewH);
      const sections = [...document.querySelectorAll('main > section')];
      sectionsForLight = sections.map(section => section.id);
      palettes = sections.map(section => SECTION_PALETTES[SECTION_IDS.indexOf(section.id)] ?? SECTION_PALETTES[0]);
      centers = Array.from(sections, (section) => {
        const rect = section.getBoundingClientRect();
        return rect.top + window.scrollY + rect.height / 2;
      });
      route = createBeamRoute(centers, canvas.clientWidth, viewH, palettes.length, measurePad(), measureDock());
      pxToDocY = route.map;
      ({ rows, vertices } = createPageMesh(pxToDocY, document.documentElement.scrollHeight + drawH, meshStep));
      geometryDirty = true;
      drawWords();
    };

    const sizeCanvas = () => {
      const lowPower = constrained || window.innerWidth < 768;
      viewW = window.innerWidth;
      const scale = (lowPower ? 0.42 : 0.56) * LEVELS[level].backdrop;
      const width = Math.max(viewW <= 680 ? 128 : 192, Math.floor(window.innerWidth * scale * pressureScale));
      const height = Math.max(160, Math.floor(drawH * scale * pressureScale));
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    const resize = () => {
      if (viewW <= 680 && !geometryDirty &&
          viewW === window.innerWidth && drawH === canvas.clientHeight) return;
      measureLayout();
      sizeCanvas();
    };
    resize();

    // Observing reports every section once at the start: that was measured just now.
    let measured = document.documentElement.scrollHeight;
    const ro = new ResizeObserver(() => {
      const same = document.documentElement.scrollHeight === measured;
      measured = -1;
      if (!same) measureLayout();
    });
    ro.observe(document.documentElement);
    document.querySelectorAll('main > section').forEach((section) => ro.observe(section));
    window.addEventListener('resize', resize);

    let raf = 0;
    let lit = false;
    const start = performance.now();
    let lastScrollY = -1;
    let lastDraw = -Infinity;
    const lowPower = constrained || matchMedia('(pointer: coarse)').matches || window.innerWidth <= 680;

    const pointer = matchMedia('(hover: hover) and (pointer: fine)');
    let targetX = 0, targetY = 0, driftX = 0, driftY = 0;
    const follow = (event: PointerEvent) => {
      if (!pointer.matches || window.scrollY > viewH) return;
      targetX = (event.clientX / window.innerWidth - .5) * .08;
      targetY = (event.clientY / viewH - .5) * .045;
    };
    const reset = () => { targetX = targetY = 0; };
    if (!reducedMotion && !constrained) {
      window.addEventListener('pointermove', follow, { passive: true });
      document.addEventListener('pointerleave', reset);
    }

    // The resolution governor can accept a stable 30 Hz display. Track
    // expensive frames separately so effects can back off without resizing.
    let lastTick = 0;
    let lateFrames = 0;
    let simplifyUntil = 0;
    let lastPressureChange = 0;
    let healthySince = 0;
    const render = ({ now, scrollY, level: wanted }: Frame) => {
      const gap = now - lastTick;
      lastTick = now;
      if (gap > 250) lateFrames = 0;
      else lateFrames = Math.max(0, Math.min(12, lateFrames + (gap > 35 ? 1 : -1)));
      if (lateFrames === 12) {
        simplifyUntil = now + 10000;
        healthySince = 0;
        if (now - lastPressureChange > 2000 && pressureScale > 0.45) {
          pressureScale = Math.max(0.45, pressureScale * 0.8);
          lastPressureChange = now;
          sizeCanvas();
          lastDraw = -Infinity;
        }
      } else if (gap > 0 && gap < 24) {
        if (!healthySince) healthySince = now;
        if (now - healthySince > 20000 && pressureScale < (quality === 'minimal' ? 0.65 : 1)) {
          pressureScale = Math.min(quality === 'minimal' ? 0.65 : 1, pressureScale + 0.1);
          healthySince = now;
          lastPressureChange = now;
          sizeCanvas();
          lastDraw = -Infinity;
        }
      } else healthySince = 0;
      // Standing still, the light only drifts: 60 frames a second are plenty.
      const simple = constrained || wanted >= 2 || now < simplifyUntil;
      // Native scrolling moves the canvas, but pinned reading masks stay on screen.
      // Every scroll frame must update them together, including pin entry and exit.
      if (now - lastDraw < (simple ? 40 : lowPower ? 31 : 15) && !geometryDirty && lastScrollY === scrollY) return;
      gl.uniform1i(uSimple, simple ? 1 : 0);
      heroLight.simple = simple;
      if (scrollY < coreY + viewH) {
        const ease = 1 - Math.exp(-Math.max(0, now-lastDraw)/240);
        driftX += (targetX-driftX)*ease;
        driftY += (targetY-driftY)*ease;
        gl.uniform2f(uDrift, driftX, driftY);
        const elapsed = Math.max(0, now-start)*.001;
        const sweep = reducedMotion ? 2 : elapsed*1.35;
        const pulse = reducedMotion || simple ? -1 : 1.12 - (elapsed % 3)*1.35;
        heroLight.arrival = Math.max(0, 1 - Math.abs(pulse)/.42) ** 2;
        gl.uniform3f(uCue, Math.min(1.2,sweep), pulse, heroLight.arrival);
      }
      lastDraw = now;
      if (wanted !== level) {
        level = wanted;
        sizeCanvas();
      }
      if (geometryDirty) {
        gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
        geometryDirty = false;
      }
      lastScrollY = scrollY;
      const drawTop = Math.max(0, scrollY - padding());
      canvas.style.transform = viewW <= 680 ? `translate3d(0, ${drawTop}px, 0)` : '';
      gl.uniform1f(uPageScroll, drawTop);
      gl.uniform1f(uViewHeight, drawH);
      gl.uniform1f(uRibbonScale, drawH / viewH);
      const docFocus = pxToDocY(scrollY + viewH * 0.5);
      let paletteFocus = docFocus;
      let pinnedWeight = 0;
      let stageGain = 1;
      // A pinned phone stage stays in one section while its milestones advance.
      // Hold its palette and strand intensity while the tip travels along the route.
      if (viewW <= 680) {
        for (const [stage, id] of [[trackPin, 'tracks'], [pin, 'timeline']] as const) {
          if (!stage) continue;
          const index = sectionsForLight.indexOf(id);
          if (index < 0) continue;
          const distance = Math.max(stage.from - scrollY, scrollY - stage.from - stage.travel, 0);
          const t = Math.min(1, distance / 120);
          const hold = 1 - t * t * (3 - 2 * t);
          paletteFocus += (index + .5 - paletteFocus) * hold;
          if (hold > pinnedWeight) {
            pinnedWeight = hold;
            const progress = Math.max(0, Math.min(1, (scrollY - stage.from) / Math.max(1, stage.travel)));
            // Brighten the whole beam from a faint entry to a lit exit.
            const easedProgress = progress * progress * (3 - 2 * progress);
            stageGain = .20 + 1.05 * easedProgress;
          }
        }
      }

      gl.uniform1f(uPinnedLight, pinnedWeight);
      gl.uniform1f(uStageGain, stageGain);
      const sectionsCount = palettes.length;
      const headDocY = reducedMotion
        ? sectionsCount + 0.5
        : Math.max(0.60, Math.min(sectionsCount + 0.2, route.dock.doc, docFocus + 0.22));

      // Anchor each section's pure palette at its center (i + 0.5) and transition
      // smoothly across the boundary between sections instead of switching early.
      const shifted = Math.max(0, Math.min(sectionsCount - 1, paletteFocus - 0.5));
      const i0 = Math.floor(shifted);
      const i1 = Math.min(sectionsCount - 1, i0 + 1);
      const rawT = shifted - i0;
      const edge = Math.max(0, Math.min(1, (rawT - 0.26) / 0.48));
      const mixT = edge * edge * (3 - 2 * edge);
      const p0 = palettes[i0];
      const p1 = palettes[i1];

      const cA = lerp3(p0.a, p1.a, mixT);
      const cB = lerp3(p0.b, p1.b, mixT);
      const base = lerp3(p0.base, p1.base, mixT);

      gl.uniform2f(uPad, route.pad.doc, route.pad.shift);
      gl.uniform1f(uSlide, pin ? Math.max(0, Math.min(pin.travel, scrollY - pin.from)) : 0);
      gl.uniform1f(uTrackSlide, trackPin ? Math.max(0, Math.min(trackPin.travel, scrollY - trackPin.from)) : 0);
      gl.uniform2f(uDock, route.dock.doc, route.dock.shift);
      gl.uniform1f(uPhone, viewW <= 680 ? 1 : 0);
      gl.uniform1f(uDesktopHero, viewW > 900 || viewW > viewH ? 1 : 0);
      gl.uniform1f(uCoreY, 1 - (coreY - drawTop) / drawH);
      gl.uniform1f(uTime, reducedMotion ? 1.5 : (now - start) * 0.001);
      gl.uniform1f(uScroll, (scrollY / Math.max(1, maxScroll)) * 2.6);
      gl.uniform1f(uHeadDocY, headDocY);
      // Adaptive buffer resolution must never change the aspect of the phone paths.
      if (viewW <= 680) gl.uniform2f(uRes, Math.max(320, viewW * .42), Math.max(220, viewH * .42));
      else gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform3f(uColorA, cA[0], cA[1], cA[2]);
      gl.uniform3f(uColorB, cB[0], cB[1], cB[2]);
      gl.uniform3f(uBase, base[0], base[1], base[2]);

      // Draw only the visible slice of the fixed document mesh. Scrolling never
      // resamples or uploads geometry, so a strand cannot shift at section joins.
      const firstRow = Math.max(0, Math.floor(drawTop / meshStep));
      const lastRow = Math.min(rows, Math.ceil((drawTop + drawH) / meshStep));
      gl.drawArrays(gl.TRIANGLE_STRIP, firstRow * 2, (lastRow - firstRow + 1) * 2);

      if (!lit) {
        lit = true;
        canvas.classList.add('lit');
      }

      // The rocket rides the same curve this shader draws.
      publishBeam({ now, scrollY, time: reducedMotion ? 1.5 : (now - start) * .001, route });
    };
    const still = () => {
      raf = 0;
      render({ now: performance.now(), scrollY: window.scrollY, scrolling: false, level: 0 });
    };
    const stop = reducedMotion ? () => {} : onFrame(render, 1);
    if (reducedMotion) raf = requestAnimationFrame(still);

    const refreshStatic = () => {
      if (!reducedMotion) return;
      if (!raf) raf = requestAnimationFrame(still);
    };
    window.addEventListener('scroll', refreshStatic, { passive: true });
    window.addEventListener('resize', refreshStatic);

    return () => {
      cancelAnimationFrame(raf);
      stop();
      window.removeEventListener('pointermove', follow);
      document.removeEventListener('pointerleave', reset);
      heroLight.arrival = 0;
      heroLight.simple = false;
      gl.deleteTexture(wordsTexture);
      gl.deleteBuffer(buf);
      ro.disconnect();
      window.removeEventListener('scroll', refreshStatic);
      window.removeEventListener('resize', refreshStatic);
      window.removeEventListener('resize', resize);
    };
  };

  whenCompiled();
  return () => {
    window.clearTimeout(waiting);
    stopDrawing();
    gl.deleteProgram(program);
  };
}

export function FluidBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // Starting WebGL makes the page wait for the graphics chip, which is busy with the
    // first picture. Words and picture go first.
    return whenIdle(() => drawLight(canvas));
  }, []);

  return <div className="fluid-backdrop-clip" aria-hidden="true"><canvas ref={canvasRef} className="fluid-backdrop" /></div>;
}
