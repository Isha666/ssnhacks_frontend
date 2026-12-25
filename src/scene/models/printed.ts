import * as T from 'three';

/** A canvas texture that is drawn again once the site's own font has arrived. */
export function printed(width: number, height: number, draw: (g: CanvasRenderingContext2D) => void) {
  if (typeof document === 'undefined') return null; // unit tests without a page
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d')!;
  draw(g);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.userData.owned = true;
  const font = '700 40px "Local Space Grotesk"';
  if (document.fonts && !document.fonts.check(font)) {
    void document.fonts.load(font).then(() => {
      draw(g);
      texture.needsUpdate = true;
    });
  }
  return texture;
}

/** Finishes expect baked shading as vertex colours; parts made in code have none, so give them white. */
export function unshaded(g: T.BufferGeometry) {
  const white = new Uint8Array(g.attributes.position.count * 4).fill(255);
  return g.setAttribute('color', new T.BufferAttribute(white, 4, true));
}
