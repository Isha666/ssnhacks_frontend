/** Section anchors share slope AND curvature on the document route. */
export function createSectionMap(centers: number[], viewHeight: number, smoothCurvature = true) {
  const rates = centers.slice(1).map((v, i) => 1 / Math.max(1, v - centers[i]));
  const slopes = centers.map((_, i) => {
    const left = rates[i - 1] ?? rates[i] ?? 1 / viewHeight;
    const right = rates[i] ?? left;
    return 2 * left * right / (left + right);
  });
  return (pixel: number) => {
    const last = centers.length - 1;
    if (last < 0) return pixel / viewHeight;
    if (pixel <= centers[0]) return .5 + (pixel - centers[0]) * slopes[0];
    if (pixel >= centers[last]) return last + .5 + (pixel - centers[last]) * slopes[last];
    const i = centers.findIndex(v => v > pixel) - 1;
    const span = centers[i + 1] - centers[i];
    const t = (pixel - centers[i]) / span;
    const a = slopes[i] * span, b = slopes[i + 1] * span;
    if (!smoothCurvature) return i + .5 + t * t * (3 - 2 * t)
      + t * (1 - t) * ((1 - t) * a - t * b);
    // Quintic Hermite: exact anchors, harmonic positive slopes, zero shared curvature.
    return i + .5 + a * t + t ** 3 * ((10 - 6 * a - 4 * b)
      + t * ((-15 + 8 * a + 7 * b) + t * (6 - 3 * a - 3 * b)));
  };
}

/** The same fixed sampling grid is used regardless of scroll direction or pace. */
export function createPageMesh(map: (pixel: number) => number, end: number, step = 16) {
  const rows = Math.ceil(end / step);
  const vertices = new Float32Array((rows + 1) * 8);
  for (let row = 0; row <= rows; row++) {
    const pixel = row * step;
    const doc = map(pixel);
    vertices.set([-1, 0, doc, pixel, 1, 0, doc, pixel], row * 8);
  }
  return { rows, vertices };
}

export function projectHead(vertices: Float32Array, rows: number, doc: number, scroll: number, height: number, world: boolean) {
  let low = 0, high = rows - 1;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (vertices[(mid + 1) * 8 + 2] < doc) low = mid + 1;
    else high = mid;
  }
  const start = vertices[low * 8 + 2];
  const span = Math.max(.00001, vertices[(low + 1) * 8 + 2] - start);
  const pixelSpan = world ? vertices[(low + 1) * 8 + 3] - vertices[low * 8 + 3] : height / rows;
  const y = world ? vertices[low * 8 + 3] - scroll : low / rows * height;
  return { y: y + (doc - start) / span * pixelSpan, pixelsPerDoc: pixelSpan / span };
}
