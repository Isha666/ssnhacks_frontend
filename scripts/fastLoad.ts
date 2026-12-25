import { gzipSync } from 'node:zlib';
import type { Plugin } from 'vite';

/** The three.js objects written as JSX tags (<mesh>, <group> ...) anywhere in the rendered scenes. */
export const JSX_OBJECTS = ['AmbientLight', 'DirectionalLight', 'Group', 'Mesh', 'PointLight'];

/**
 * React Three Fiber registers all of three.js as possible JSX tags, which keeps
 * hundreds of unused classes in the download. Register only the ones used here.
 */
export function onlyUsedThree(): Plugin {
  const everything = "import * as THREE from 'three';";
  const register = 'extend(THREE)';
  let done = false;
  return {
    name: 'only-used-three',
    apply: 'build',
    transform(code, id) {
      if (!/@react-three[\\/]fiber[\\/]dist[\\/]react-three-fiber\.esm\.js$/.test(id.split('?')[0])) return;
      if (!code.includes(everything) || !code.includes(register)) return;
      done = true;
      return {
        code: code
          .replace(everything, `import { ${JSX_OBJECTS.join(', ')} } from 'three';`)
          .replace(register, `extend({ ${JSX_OBJECTS.join(', ')} })`),
        map: null,
      };
    },
    buildEnd(error) {
      if (!error && !done) this.error('React Three Fiber changed: check how it registers three.js (scripts/fastLoad.ts)');
    },
  };
}

/** Web hosts send .glb files as they are. Packed here, unpacked in loadModel.ts: half the download. */
export function packModels(): Plugin {
  return {
    name: 'pack-models',
    apply: 'build',
    generateBundle(_, bundle) {
      for (const file of Object.values(bundle)) {
        if (file.type === 'asset' && file.fileName.endsWith('.glb')) {
          file.source = gzipSync(file.source, { level: 9 });
        }
      }
    },
  };
}

/** Name the page's own code and first picture in the HTML, so they load side by side instead of one after another. */
export function askEarly(page: string, picture: RegExp): Plugin {
  return {
    name: 'ask-early',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, { bundle }) {
        if (!bundle) return;
        const files = Object.values(bundle);
        const chunk = files.find((f) => f.type === 'chunk' && f.facadeModuleId?.replace(/\\/g, '/').endsWith(page));
        const still = files.find((f) => f.type === 'asset' && picture.test(f.fileName));
        if (chunk?.type !== 'chunk' || !still) throw new Error(`ask-early: ${page} or ${picture} is not in the build`);
        const css = [...((chunk as { viteMetadata?: { importedCss: Set<string> } }).viteMetadata?.importedCss ?? [])];
        const link = (attrs: Record<string, string | boolean>) => ({ tag: 'link', attrs, injectTo: 'head' as const });
        return [
          link({ rel: 'preload', as: 'image', href: `/${still.fileName}`, fetchpriority: 'high' }),
          ...css.map((f) => link({ rel: 'preload', as: 'style', href: `/${f}`, crossorigin: true })),
          ...[chunk.fileName, ...chunk.imports]
            .filter((f) => !html.includes(f))
            .map((f) => link({ rel: 'modulepreload', href: `/${f}`, crossorigin: true })),
        ];
      },
    },
  };
}
