import { useEffect, useRef } from 'react';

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

interface SectionBounds {
  top: number;
  height: number;
}

/**
 * Unified WebGL Liquid-Silk Shader spanning all 10 sections cleanly,
 * using cached section bounds + smoothed scroll damping to stay steady across viewports.
 */
export function FluidBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      powerPreference: 'default',
    });
    if (!gl) return;

    const vsSource = `
      attribute vec2 aPos;
      varying vec2 vUv;
      void main() {
        vUv = aPos * 0.5 + 0.5;
        gl_Position = vec4(aPos, 0.0, 1.0);
      }
    `;

    const fsSource = `
      precision highp float;
      varying vec2 vUv;
      uniform float uTime;
      uniform float uScroll;
      uniform float uDocTop;
      uniform float uDocBottom;
      uniform float uHeadDocY;
      uniform vec2 uRes;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform vec3 uBase;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float amp = 0.52;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 3; i++) {
          v += amp * noise(p);
          p = rot * p * 2.04;
          amp *= 0.5;
        }
        return v;
      }

      float streamCenterX(float docY) {
        float t = max(0.0, docY - 1.45);
        float wave = cos(t * 3.14159265);
        float heroBlend = smoothstep(0.6, 1.5, docY);
        float altX = 0.5 + 0.30 * wave;
        return mix(0.73, altX, heroBlend);
      }

      void main() {
        float screenY = 1.0 - vUv.y;
        float docY = mix(uDocTop, uDocBottom, screenY);

        vec2 aspect = vec2(uRes.x / max(1.0, uRes.y), 1.0);
        vec2 bgUv = (vUv - 0.5) * aspect * 1.35;
        bgUv.y -= uScroll;

        float t = uTime * 0.09;
        vec2 q = vec2(
          fbm(bgUv + vec2(0.0, t)),
          fbm(bgUv + vec2(5.2, 1.3 - t * 0.8))
        );
        vec2 r = vec2(
          fbm(bgUv + 2.5 * q + vec2(1.7, 9.2) + 0.14 * t),
          fbm(bgUv + 2.3 * q + vec2(8.3, 2.8) - 0.12 * t)
        );
        float f = fbm(bgUv + 1.9 * r);

        float bgRidge = 1.0 - abs(sin((f * 3.2 + r.x * 1.4) * 3.14159));
        float bgSilk = pow(max(0.0001, clamp(bgRidge, 0.0, 1.0)), 1.8);
        float bgCloud = smoothstep(0.25, 0.9, f);

        vec3 col = uBase;
        col = mix(col, uColorA * 0.25, bgCloud * 0.40);
        col += uColorA * bgSilk * 0.095;
        col += uColorB * pow(max(0.0001, bgSilk), 2.0) * 0.08;

        // --- MAIN LIQUID-SILK STREAM ---
        float cx = streamCenterX(docY);
        float warp = (r.x - 0.5) * 0.13 + (q.y - 0.5) * 0.07;
        float dx = (vUv.x - cx + warp) * aspect.x;
        float dist = abs(dx);

        float reveal = 1.0 - smoothstep(uHeadDocY - 0.28, uHeadDocY + 0.08, docY);

        float veil = exp(-dist * dist * 18.0);
        float silkRibbon = exp(-dist * dist * 135.0);
        float strands = pow(max(0.0001, 0.5 + 0.5 * cos(dx * 50.0 + f * 6.0 - uTime * 1.15)), 2.8);
        float fineCore = exp(-dist * dist * 850.0) * (0.65 + 0.35 * sin(docY * 14.0 - uTime * 1.8));

        vec3 streamCol = uColorA * (veil * 0.27 + silkRibbon * 0.33)
                       + uColorB * (silkRibbon * strands * 0.46 + fineCore * 0.36)
                       + vec3(1.0, 0.98, 0.95) * fineCore * 0.18;

        col += streamCol * reveal;

        float headX = streamCenterX(uHeadDocY);
        vec2 headDelta = vec2((vUv.x - headX) * aspect.x, (docY - uHeadDocY) * 0.55);
        float headDist = length(headDelta);
        float headGlow = exp(-headDist * headDist * 260.0) * 0.48 + exp(-headDist * headDist * 45.0) * 0.19;
        col += mix(uColorB, vec3(1.0), 0.52) * headGlow;

        float vig = 1.0 - smoothstep(0.45, 1.3, length(vUv - 0.5) * 1.35);
        col *= (0.78 + 0.22 * vig);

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
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vsSource));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fsSource));
    gl.linkProgram(program);
    gl.useProgram(program);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const loc = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(program, 'uTime');
    const uScroll = gl.getUniformLocation(program, 'uScroll');
    const uDocTop = gl.getUniformLocation(program, 'uDocTop');
    const uDocBottom = gl.getUniformLocation(program, 'uDocBottom');
    const uHeadDocY = gl.getUniformLocation(program, 'uHeadDocY');
    const uRes = gl.getUniformLocation(program, 'uRes');
    const uColorA = gl.getUniformLocation(program, 'uColorA');
    const uColorB = gl.getUniformLocation(program, 'uColorB');
    const uBase = gl.getUniformLocation(program, 'uBase');

    let viewH = window.innerHeight;
    let maxScroll = 1;
    let sectionBounds: SectionBounds[] = [];

    const measureLayout = () => {
      viewH = Math.max(1, window.innerHeight);
      const totalH = Math.max(viewH + 1, document.documentElement.scrollHeight);
      maxScroll = Math.max(1, totalH - viewH);
      const sections = Array.from(document.querySelectorAll('main > section'));
      sectionBounds = sections.map((sec) => {
        const el = sec as HTMLElement;
        return { top: el.offsetTop, height: Math.max(1, el.offsetHeight) };
      });
    };

    const pxToDocY = (docPx: number): number => {
      const count = sectionBounds.length;
      if (count === 0) return (docPx / Math.max(1, maxScroll + viewH)) * 10;
      if (docPx <= sectionBounds[0].top) return 0;
      for (let i = 0; i < count; i++) {
        const s = sectionBounds[i];
        if (docPx < s.top + s.height || i === count - 1) {
          return i + Math.max(0, Math.min(1.15, (docPx - s.top) / s.height));
        }
      }
      return count;
    };

    const resize = () => {
      const lowPower =
        (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
        window.innerWidth < 768;
      const scale = lowPower ? 0.42 : 0.56;
      canvas.width = Math.max(320, Math.floor(window.innerWidth * scale));
      canvas.height = Math.max(220, Math.floor(window.innerHeight * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
      measureLayout();
    };
    resize();

    const ro = new ResizeObserver(() => measureLayout());
    ro.observe(document.documentElement);
    window.addEventListener('resize', resize);

    let raf = 0;
    const start = performance.now();
    let last = start;
    let smoothY = window.scrollY;

    const render = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) * 0.001));
      last = now;

      const targetY = window.scrollY;
      const alpha = reducedMotion ? 1 : 1 - Math.exp(-18 * dt);
      smoothY += (targetY - smoothY) * alpha;
      if (Math.abs(targetY - smoothY) < 0.25) smoothY = targetY;

      const docTop = pxToDocY(smoothY);
      const docBottom = pxToDocY(smoothY + viewH);
      const docFocus = pxToDocY(smoothY + viewH * 0.50);

      const sectionsCount = SECTION_PALETTES.length;
      const headDocY = reducedMotion
        ? sectionsCount + 0.5
        : Math.max(0.60, Math.min(sectionsCount + 0.2, docFocus + 0.22));

      // Anchor each section's pure palette at its center (i + 0.5) and transition
      // smoothly across the boundary between sections instead of switching early.
      const shifted = Math.max(0, Math.min(sectionsCount - 1, docFocus - 0.5));
      const i0 = Math.floor(shifted);
      const i1 = Math.min(sectionsCount - 1, i0 + 1);
      const rawT = shifted - i0;
      const edge = Math.max(0, Math.min(1, (rawT - 0.26) / 0.48));
      const mixT = edge * edge * (3 - 2 * edge);
      const p0 = SECTION_PALETTES[i0];
      const p1 = SECTION_PALETTES[i1];

      const cA = lerp3(p0.a, p1.a, mixT);
      const cB = lerp3(p0.b, p1.b, mixT);
      const base = lerp3(p0.base, p1.base, mixT);

      gl.uniform1f(uTime, reducedMotion ? 1.5 : (now - start) * 0.001);
      gl.uniform1f(uScroll, (smoothY / Math.max(1, maxScroll)) * 2.6);
      gl.uniform1f(uDocTop, docTop);
      gl.uniform1f(uDocBottom, docBottom);
      gl.uniform1f(uHeadDocY, headDocY);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform3f(uColorA, cA[0], cA[1], cA[2]);
      gl.uniform3f(uColorB, cB[0], cB[1], cB[2]);
      gl.uniform3f(uBase, base[0], base[1], base[2]);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      if (!reducedMotion && !document.hidden) {
        raf = requestAnimationFrame(render);
      }
    };

    raf = requestAnimationFrame(render);

    const onVisibility = () => {
      if (!document.hidden && !reducedMotion) {
        last = performance.now();
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(render);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return <canvas ref={canvasRef} className="fluid-backdrop" aria-hidden="true" />;
}
