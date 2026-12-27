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
    uniform float uDesktopHero;
    uniform vec2 uPad;
    varying float vPageY;
    uniform sampler2D uWords;
    uniform float uPageHeight;
    uniform float uSlide;
    uniform float uTrackSlide;
    uniform vec2 uDock;
    uniform vec4 uHeroTitleBounds;
    uniform vec4 uHeroInfoBounds;

    float readingMask(vec2 p, vec4 bounds) {
      vec2 enter = smoothstep(bounds.xy - vec2(.025,.025), bounds.xy, p);
      vec2 leave = 1.0 - smoothstep(bounds.zw, bounds.zw + vec2(.025,.025), p);
      return enter.x * enter.y * leave.x * leave.y;
    }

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
      if (phone > .5) {
        // One low-frequency gradient outside the hero keeps the beam prominent.
        f = .5 + .22 * sin(docY * 2.4 + vUv.x * 4.0 + t);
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

      // Six distinct light trajectories converge into the purple continuation.
      float heroSpectrum = 1.0 - smoothstep(.78, 1.10, docY);
      col = mix(col, vec3(.009, .006, .012), heroSpectrum);
      vec3 spectrum = vec3(.65,.4,1.);
      if (docY < 1.08) {
        float travel = min(docY, 1.);
        float convergence = mix(smoothstep(.48, 1., travel), smoothstep(.64,1.,travel), phone);
        float edgeLight = smoothstep(.24, .47, abs(vUv.x - .5));
        float topLight = 1.0 - smoothstep(.05, .28, travel);
        float bottomLight = smoothstep(.78, 1., travel);
        float quiet = max(edgeLight, max(topLight, bottomLight));
        quiet = mix(.32, 1., quiet);
        quiet *= mix(1., mix(.32, 1., smoothstep(.16,.45,abs(vUv.x-.5))), phone);
        quiet = max(quiet, smoothstep(.64, .95, vUv.x) * .9);
        quiet = mix(quiet, .68, phone);
        vec2 screenPoint = vec2(vUv.x, 1.0 - vUv.y);
        float contentRight = mix(uHeroTitleBounds.z, uHeroInfoBounds.z,
          smoothstep(uHeroTitleBounds.w - .02, uHeroTitleBounds.w + .06, screenPoint.y));
        float middleGap = smoothstep(contentRight + .005, contentRight + .085, vUv.x)
                        * (1.0 - smoothstep(.84,.95,vUv.x)) * uDesktopHero;
        float reading = max(readingMask(screenPoint, uHeroTitleBounds),
                            readingMask(screenPoint, uHeroInfoBounds));
        float aboveTitle = 1.0 - smoothstep(uHeroTitleBounds.y - .10,
                                           uHeroTitleBounds.y, screenPoint.y);
        float outerEdges = max(1.0 - smoothstep(.0,.045,vUv.x),
                               smoothstep(.86,1.0,vUv.x));
        float placement = max(aboveTitle * .78, outerEdges * .68);
        float modelSurround = smoothstep(.63,.76,vUv.x)
                            * (1.0 - smoothstep(.95,1.0,vUv.x));
        placement = max(placement, modelSurround * .72);
        placement = max(placement, middleGap * .50);
        placement = max(placement, .075) * (1.0 - reading * .97);
        quiet = mix(quiet, placement, uDesktopHero);
        // The centered phone hero uses its edges for vivid silk and a quiet reading area.
        float phoneEdge = smoothstep(.24,.49,abs(vUv.x-.5));
        float phoneEnd = max(1.0-smoothstep(.04,.20,travel),smoothstep(.82,.98,travel));
        float phoneQuiet = max(.20, max(phoneEdge*.86,phoneEnd*.85));
        // Feather the reading area radially so it blends into the live silk.
        float centerOffset = (vUv.x-.5)*3.7;
        float centerRead = exp(-centerOffset*centerOffset);
        float contentY = smoothstep(.08,.23,travel)*(1.0-smoothstep(.72,.93,travel));
        quiet = mix(quiet, phoneQuiet*(1.0-centerRead*contentY*.48),phone);
        // A low, moving silk texture keeps the open gap alive between brighter folds.
        col += (uColorA * bgSilk * .075 + uColorB * bgCloud * .035)
             * middleGap * (1.0 - reading) * heroSpectrum;
        col += (uColorA * bgSilk * .10 + uColorB * bgCloud * .04)
             * modelSurround * uDesktopHero * (1.0 - reading) * heroSpectrum;
        // Bend the sampling field so strands fold back and bunch like marbled ink.
        vec2 field = vec2(vUv.x, travel * mix(1., .7, phone));
        vec2 phoneField = vec2(vUv.x*.95, travel*1.12 + .13*sin(vUv.x*4.1+travel*5.0));
        field = mix(field, phoneField, phone);
        // The phone folds gather back onto the same screen-space beam.

        float folds = 1.0 - convergence;
        // Rotate the field locally around two eddies to wrap the colored bands.
        vec2 upper = field - vec2(.71, .26);
        vec2 lower = field - vec2(.27, .64);
        float twist = folds * mix(1., .86, phone) * (3.8 * exp(-dot(upper, upper) * 13.0)
                             - 3.2 * exp(-dot(lower, lower) * 17.0));
        vec2 pivot = mix(vec2(.27, .64), vec2(.71, .26), smoothstep(.25, .75, field.x));
        field = pivot + mat2(cos(twist), sin(twist), -sin(twist), cos(twist)) * (field - pivot);
        field.x += folds * (.14 * sin(field.y * mix(15.,9.,phone) + field.x * mix(9.,6.,phone) + t)
                          + .055 * sin(field.y * mix(32.,18.,phone) - field.x * mix(16.,10.,phone) - t));
        field.y += folds * .09 * sin(vUv.x * mix(17.,10.,phone) + travel * mix(8.,5.,phone) - t);

        for (int i=0; i<6; i++) {
          float lane = float(i);
          vec3 hue = vec3(.18,.95,.72);
          if(i==1) hue=vec3(1.,.29,.69);
          if(i==2) hue=vec3(1.,.83,.22);
          if(i==3) hue=vec3(.25,.65,1.);
          if(i==4) hue=vec3(.95,.3,.18);
          if(i==5) hue=vec3(.63,.32,1.);
          float origin = -.08 + lane*.26;
          float sway = sin(field.y*8. + lane*1.7 + uTime*.24)*.15;
          float crossing = origin + sin(field.y*6. + lane)*.19 + sway;
          float target = streamCenterX(docY);
          float rayX = mix(crossing, target, convergence);
          float sampleX = mix(field.x, vUv.x, phone * convergence);
          float d = abs(sampleX-rayX)*mix(aspect.x, .85, phone);
          float width = (.021 + .011*sin(field.y*9.+lane)) * (1.0 + middleGap * .22);
          float core = exp(-d*d/(width*width));
          float rim = abs(d - width * 1.55) / (width * .38);
          float grain = .5 + .5 * cos(d / width * 10.0 + lane);
          float filamentEdges = (exp(-rim * rim) + grain * core * .65) * folds;
          float halo = exp(-d*d/(width*width*18.));
          float filament = .8+.2*sin(travel*22.-uTime*.6+lane);
          vec3 tint = mix(hue, vec3(.64,.38,1.), convergence);
          col += tint*(core*.82+halo*.20+filamentEdges*.58)*filament*quiet*heroSpectrum*mix(1.0,1.0-convergence*.96,phone);
        }
      }

      // --- MAIN LIQUID-SILK STREAM ---
      float cx = streamCenterX(docY);
      float warp = 0.018 * sin(docY * 4.0) + 0.008 * sin(docY * 8.0 + t);
      float dx = (vUv.x - cx + warp) * aspect.x;
      float dist = abs(dx);

      float reveal = 1.0 - smoothstep(uHeadDocY - 0.28, uHeadDocY + 0.08, docY);

      float veil = exp(-dist * dist * 18.0);
      float silkRibbon = exp(-dist * dist * 135.0);
      float strands = pow(max(0.0001, 0.5 + 0.5 * cos(dx * 50.0 + f * 6.0 - uTime * 1.15)), 2.8);
      float fineCore = exp(-dist * dist * 850.0) * 0.82;

      vec3 streamCol = uColorA * (veil * 0.27 + silkRibbon * 0.33)
                     + uColorB * (silkRibbon * strands * 0.46 + fineCore * 0.36)
                     + vec3(1.0, 0.98, 0.95) * fineCore * 0.18;

      streamCol = mix(streamCol, spectrum * (veil * .24 + silkRibbon * .6 + fineCore * .55), heroSpectrum);
      float phoneStream = smoothstep(.68,1.04,docY);
      col += streamCol * reveal * mix(1.0 - heroSpectrum * .86, phoneStream, phone);

      float headX = streamCenterX(uHeadDocY) - 0.018 * sin(uHeadDocY * 4.0) - 0.008 * sin(uHeadDocY * 8.0 + t);
      vec2 headDelta = vec2((vUv.x - headX) * aspect.x, (docY - uHeadDocY) * 0.55);
      float headDist = length(headDelta);
      float headGlow = exp(-headDist * headDist * 260.0) * 0.48 + exp(-headDist * headDist * 45.0) * 0.19;
      col += mix(uColorB, vec3(1.0), 0.52) * headGlow * mix(1.0 - heroSpectrum * .92, phoneStream, phone);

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
    const uPhone = gl.getUniformLocation(program, 'uPhone');
    const uDesktopHero = gl.getUniformLocation(program, 'uDesktopHero');
    const uPad = gl.getUniformLocation(program, 'uPad');
    const uDock = gl.getUniformLocation(program, 'uDock');
    const uHeroTitleBounds = gl.getUniformLocation(program, 'uHeroTitleBounds');
    const uHeroInfoBounds = gl.getUniformLocation(program, 'uHeroInfoBounds');

    let viewH = window.innerHeight;
    let viewW = window.innerWidth;
    let level = 0;
    let maxScroll = 1;
    let centers: number[] = [];
    let palettes = SECTION_PALETTES;
    let route = createBeamRoute([], window.innerWidth, viewH);
    let pxToDocY = route.map;
    let geometryDirty = true;
    let titleBounds = [0, 0, 0, 0];
    let infoBounds = [0, 0, 0, 0];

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
      viewH = Math.max(1, window.innerHeight);
      const title = document.querySelector('#hero h1')?.getBoundingClientRect();
      const content = document.querySelector('#hero .section-content')?.getBoundingClientRect();
      const heroJourney = document.querySelector('#hero .hero-journey')?.getBoundingClientRect();
      const heroActions = document.querySelector('#hero .section-actions')?.getBoundingClientRect();
      if (title && content) {
        titleBounds = [title.left - 16, title.top + window.scrollY - 12,
                       title.right + 16, title.bottom + window.scrollY + 12];
        if (content.width === 0 && heroJourney && heroActions) {
          infoBounds = [heroJourney.left - 16, heroJourney.top + window.scrollY,
                        heroActions.right + 16, heroActions.bottom + window.scrollY + 16];
        } else {
          infoBounds = [content.left - 16, title.bottom + window.scrollY,
                        content.right + 16, content.bottom + window.scrollY + 16];
        }
      }
      maxScroll = Math.max(1, document.documentElement.scrollHeight - viewH);
      const sections = [...document.querySelectorAll('main > section')];
      palettes = sections.map(section => SECTION_PALETTES[SECTION_IDS.indexOf(section.id)] ?? SECTION_PALETTES[0]);
      centers = Array.from(sections, (section) => {
        const rect = section.getBoundingClientRect();
        return rect.top + window.scrollY + rect.height / 2;
      });
      route = createBeamRoute(centers, canvas.clientWidth, viewH, palettes.length, measurePad(), measureDock());
      pxToDocY = route.map;
      ({ rows, vertices } = createPageMesh(pxToDocY, document.documentElement.scrollHeight + viewH, meshStep));
      geometryDirty = true;
      drawWords();
    };

    const sizeCanvas = () => {
      const lowPower =
        (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
        window.innerWidth < 768;
      viewW = window.innerWidth;
      const scale = (lowPower ? 0.42 : 0.56) * LEVELS[level].backdrop;
      canvas.width = Math.max(320, Math.floor(window.innerWidth * scale));
      canvas.height = Math.max(220, Math.floor(window.innerHeight * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    const resize = () => {
      sizeCanvas();
      measureLayout();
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
    const lowPower = navigator.hardwareConcurrency <= 4 || matchMedia('(pointer: coarse)').matches || window.innerWidth <= 680;

    const render = ({ now, scrollY, level: wanted }: Frame) => {
      // Standing still, the light only drifts: 60 frames a second are plenty.
      if (now - lastDraw < (lowPower ? 31 : 15) && !geometryDirty && lastScrollY === scrollY) return;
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
      gl.uniform1f(uPageScroll, scrollY);
      gl.uniform1f(uViewHeight, viewH);
      const docFocus = pxToDocY(scrollY + viewH * 0.5);

      const sectionsCount = palettes.length;
      const headDocY = reducedMotion
        ? sectionsCount + 0.5
        : Math.max(0.60, Math.min(sectionsCount + 0.2, route.dock.doc, docFocus + 0.22));

      // Anchor each section's pure palette at its center (i + 0.5) and transition
      // smoothly across the boundary between sections instead of switching early.
      const shifted = Math.max(0, Math.min(sectionsCount - 1, docFocus - 0.5));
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
      gl.uniform1f(uDesktopHero, viewW >= 901 ? 1 : 0);
      gl.uniform4f(uHeroTitleBounds, titleBounds[0] / viewW,
        (titleBounds[1] - scrollY) / viewH, titleBounds[2] / viewW,
        (titleBounds[3] - scrollY) / viewH);
      gl.uniform4f(uHeroInfoBounds, infoBounds[0] / viewW,
        (infoBounds[1] - scrollY) / viewH, infoBounds[2] / viewW,
        (infoBounds[3] - scrollY) / viewH);
      gl.uniform1f(uTime, reducedMotion ? 1.5 : (now - start) * 0.001);
      gl.uniform1f(uScroll, (scrollY / Math.max(1, maxScroll)) * 2.6);
      gl.uniform1f(uHeadDocY, headDocY);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform3f(uColorA, cA[0], cA[1], cA[2]);
      gl.uniform3f(uColorB, cB[0], cB[1], cB[2]);
      gl.uniform3f(uBase, base[0], base[1], base[2]);

      // Draw only the visible slice of the fixed document mesh. Scrolling never
      // resamples or uploads geometry, so a strand cannot shift at section joins.
      const firstRow = Math.max(0, Math.floor(scrollY / meshStep));
      const lastRow = Math.min(rows, Math.ceil((scrollY + viewH) / meshStep));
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

  return <canvas ref={canvasRef} className="fluid-backdrop" aria-hidden="true" />;
}
