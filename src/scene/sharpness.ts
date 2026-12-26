/**
 * How many pixels a 3D picture is drawn with. A phone screen has two or three for every page
 * pixel: drawn at one, the models looked blurred. Above two nobody sees the difference, and
 * a very large picture is held to a number of pixels a laptop chip can fill.
 */
export const MOST_PIXELS = 1.7e6;
export const pixelRatio = (screen: number) => Math.max(1, Math.min(screen || 1, 2));
export const withinBudget = (width: number, height: number, ratio: number) =>
  Math.min(ratio, Math.sqrt(MOST_PIXELS / Math.max(1, width * height)));
