/** Where words stand on the page, as a small picture the backdrop reads: 0 free, 255 words. */
export interface Words {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export const MASK_WIDTH = 64;
/** Height of one row, page pixels. */
export const MASK_ROW = 14;

/**
 * Four bytes per cell, soft at the edges: page text and the two independently
 * pinned stages. Kept small on purpose: the backdrop is soft
 * light, and one texture read per pixel costs nothing.
 */
export function drawReadingMask(
  fixed: readonly Words[],
  pinned: readonly Words[],
  pageWidth: number,
  pageHeight: number,
  tracks: readonly Words[] = [],
) {
  const width = MASK_WIDTH;
  const height = Math.max(1, Math.min(2048, Math.ceil(pageHeight / MASK_ROW)));
  const row = pageHeight / height;
  const cell = pageWidth / width;
  const mask = new Uint8Array(width * height * 4);
  // Full strength over the words and a little beyond, then fading out.
  const [fx, fy] = [Math.max(120, cell * 3), 110];
  const pad = 10;
  for (const [w, layer] of [...fixed.map((x) => [x, 0] as const), ...pinned.map((x) => [x, 1] as const), ...tracks.map((x) => [x, 2] as const)]) {
    const c1 = Math.max(0, Math.floor((w.left - pad - fx) / cell));
    const c2 = Math.min(width - 1, Math.ceil((w.right + pad + fx) / cell));
    const r1 = Math.max(0, Math.floor((w.top - pad - fy) / row));
    const r2 = Math.min(height - 1, Math.ceil((w.bottom + pad + fy) / row));
    for (let r = r1; r <= r2; r++) {
      const y = (r + 0.5) * row;
      const dy = Math.max(w.top - pad - y, y - w.bottom - pad, 0) / fy;
      for (let c = c1; c <= c2; c++) {
        const x = (c + 0.5) * cell;
        // A cell the words reach into counts as covered.
        const dx = Math.max(w.left - pad - x - cell / 2, x - cell / 2 - w.right - pad, 0) / fx;
        const t = Math.max(0, 1 - Math.hypot(dx, dy));
        const v = Math.round(255 * t * t * (3 - 2 * t));
        const i = (r * width + c) * 4 + layer;
        if (v > mask[i]) mask[i] = v;
      }
    }
  }
  return { mask, width, height };
}
