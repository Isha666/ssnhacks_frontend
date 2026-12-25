/** Speed rules: how much the page downloads, in which order, and that getting ready never holds it up. */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { build, type Rollup } from 'vite';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { JSX_OBJECTS } from '../scripts/fastLoad.ts';
import { unpack } from '../src/scene/models/loadModel';
import { whenIdle } from '../src/scene/whenIdle';

const read = (f: string) => readFileSync(f, 'utf8');
const KB = 1024;

describe('the built page', () => {
  let files: (Rollup.OutputChunk | Rollup.OutputAsset)[];
  let html = '';
  const bytes = (f: Rollup.OutputChunk | Rollup.OutputAsset) => Buffer.from(f.type === 'chunk' ? f.code : f.source);
  const find = (name: RegExp) => {
    const file = files.find((f) => name.test(f.fileName));
    if (!file) throw new Error(`${name} is not in the build`);
    return file;
  };
  const packed = (name: RegExp) => gzipSync(bytes(find(name))).length;

  beforeAll(async () => {
    const mode = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      const out = (await build({ mode: 'production', logLevel: 'silent', build: { write: false } })) as Rollup.RollupOutput;
      files = out.output;
    } finally {
      process.env.NODE_ENV = mode;
    }
    html = bytes(find(/index\.html$/)).toString();
  }, 60_000);

  it('everything before the headline fits in 320 KB', () => {
    const named = [...html.matchAll(/(?:href|src)="\/(assets\/[^"]+)"/g)].map((m) => m[1]);
    expect(named.length).toBeGreaterThan(8);
    expect(new Set(named).size).toBe(named.length);
    const total = named.reduce((sum, name) => {
      const data = bytes(files.find((f) => f.fileName === name)!);
      return sum + (/\.(js|css)$/.test(name) ? gzipSync(data).length : data.length);
    }, 0);
    expect(total / KB).toBeLessThan(320);
  });

  it('the page code and the first picture are asked for at once, the 3D code is not', () => {
    expect(html).toMatch(/rel="modulepreload"[^>]*\/assets\/App-/);
    expect(html).toMatch(/rel="preload" as="image" href="\/assets\/hero-[^"]*\.webp" fetchpriority="high"/);
    expect(html).not.toMatch(/spatial-runtime|CanvasHost|\.glb/);
  });

  it('nothing is fetched from another website', () => {
    const outside = /(?:href|src)="https?:|@import|url\(["']?https?:/;
    expect(html).not.toMatch(outside);
    for (const f of files) if (f.fileName.endsWith('.css')) expect(bytes(f).toString(), f.fileName).not.toMatch(outside);
  });

  it('models travel packed, each under 280 KB and all together under 1.7 MB', () => {
    const models = files.filter((f) => f.fileName.endsWith('.glb')).map(bytes);
    expect(models.length).toBeGreaterThan(8);
    for (const m of models) {
      expect([m[0], m[1]]).toEqual([0x1f, 0x8b]);
      expect(m.length / KB).toBeLessThan(280);
    }
    expect(models.reduce((sum, m) => sum + m.length, 0) / KB).toBeLessThan(1700);
  });

  it('the 3D engine stays under 235 KB, without the parts of three.js nobody uses', () => {
    expect(packed(/spatial-runtime.*\.js$/) / KB).toBeLessThan(235);
  });
});

describe('loading rules', () => {
  it('a packed model unpacks to the same bytes, a plain one passes through', async () => {
    const plain = readFileSync('src/assets/models/uplink.glb');
    const buffer = (b: Buffer) => new Uint8Array(b).buffer as ArrayBuffer;
    expect(Buffer.from(await unpack(buffer(gzipSync(plain)))).equals(plain)).toBe(true);
    expect(Buffer.from(await unpack(buffer(plain))).equals(plain)).toBe(true);
    // An older browser without the built-in unpacker.
    const native = globalThis.DecompressionStream;
    Reflect.deleteProperty(globalThis, 'DecompressionStream');
    try {
      expect(Buffer.from(await unpack(buffer(gzipSync(plain)))).equals(plain)).toBe(true);
    } finally {
      globalThis.DecompressionStream = native;
    }
  });

  it('every three.js tag used in a scene is registered', () => {
    const files = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? files(join(dir, e.name)) : e.name.endsWith('.tsx') ? [join(dir, e.name)] : []);
    // SectionProps.tsx is an unused legacy file. The rest of the tags are plain HTML and SVG.
    const web = new Set(['canvas', 'div', 'img', 'span']);
    const used = new Set<string>();
    for (const f of files('src/scene')) {
      if (f.endsWith('SectionProps.tsx')) continue;
      for (const [, tag] of read(f).matchAll(/^\s*(?:return )?<([a-z][A-Za-z]*)[\s>/]/gm)) if (!web.has(tag)) used.add(tag);
    }
    expect(used.size).toBeGreaterThan(3);
    expect(JSX_OBJECTS.map((n) => n[0].toLowerCase() + n.slice(1))).toEqual(expect.arrayContaining([...used]));
  });

  it('files with a hash in their name are kept by the browser for a year', () => {
    const { headers } = JSON.parse(read('vercel.json')) as { headers: { source: string; headers: { key: string; value: string }[] }[] };
    const rule = headers.find((h) => h.source === '/assets/(.*)');
    expect(rule?.headers).toContainEqual({ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' });
  });
});

describe('compiling never holds up the page', () => {
  it('the light starts WebGL only after the page has painted, and never once it has left', () => {
    expect(read('src/components/FluidBackdrop.tsx')).toContain('return whenIdle(() => drawLight(canvas));');
    const waiting: (() => void)[] = [];
    vi.stubGlobal('requestAnimationFrame', (f: () => void) => waiting.push(f));
    vi.stubGlobal('cancelAnimationFrame', () => waiting.splice(0));
    vi.stubGlobal('requestIdleCallback', (f: () => void) => waiting.push(f));
    vi.stubGlobal('cancelIdleCallback', () => waiting.splice(0));
    vi.stubGlobal('window', { clearTimeout: () => {} });
    try {
      const log: string[] = [];
      const start = () => (log.push('on'), () => void log.push('off'));
      const stop = whenIdle(start);
      waiting.shift()!(); // painted
      expect(log).toEqual([]);
      waiting.shift()!(); // idle
      expect(log).toEqual(['on']);
      stop();
      expect(log).toEqual(['on', 'off']);
      whenIdle(start)();
      expect(waiting).toEqual([]);
      expect(log).toHaveLength(2);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('the light asks for its shader result only after the driver says it is done', () => {
    const code = read('src/components/FluidBackdrop.tsx');
    const done = code.indexOf('COMPLETION_STATUS_KHR');
    expect(done).toBeGreaterThan(0);
    expect(code.indexOf('LINK_STATUS')).toBeGreaterThan(done);
    expect(code.indexOf('getUniformLocation')).toBeGreaterThan(done);
    expect(code).toMatch(/setTimeout\(whenCompiled/);
  });

  it('the light fades in with its first drawn frame, and at once with reduced motion', () => {
    expect(read('src/components/FluidBackdrop.tsx')).toMatch(/gl\.drawArrays\([\s\S]*classList\.add\('lit'\)/);
    const css = read('src/styles.css');
    expect(css).toMatch(/\.fluid-backdrop\.lit \{ opacity: 1; \}/);
    expect(css).toMatch(/prefers-reduced-motion: reduce\) \{ \.fluid-backdrop \{ transition: none; \}/);
  });

  it('reflections are drawn only after their shaders are compiled, in one place', () => {
    const code = read('src/scene/sharedRenderer.ts');
    const bake = code.slice(code.indexOf('export async function bakeReflections'), code.indexOf('const compiled'));
    const order = ['renderer.compile(', 'bake().dispose()', 'renderer.render = render', 'await untilReady(', 'return bake()'].map((s) => bake.indexOf(s));
    expect(order.every((x) => x > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    for (const f of ['src/scene/SceneRealism.tsx', 'src/scene/launch/stage.ts']) expect(read(f)).not.toContain('fromScene(');
  });
});
