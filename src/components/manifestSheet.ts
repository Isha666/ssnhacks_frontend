/** Shape of the About sheet, in a 1000 x 800 box stretched over the text. */
export const SHEET_PATH =
  'M40 14 Q450 36 956 18 Q980 18 972 60 Q950 390 981 738 L981 800 L20 800 L20 738 Q4 390 24 48 Q26 18 40 14Z';

/** The two edges that face the light, and the one that faces away. */
export const LIT_EDGE = 'M40 14 Q450 36 956 18 Q980 18 972 60 Q950 390 981 738 L981 800';
export const SHADE_EDGE = 'M20 800 L20 738 Q4 390 24 48 Q26 18 40 14';

type Point = [number, number];
const curve = (a: Point, b: Point, c: Point, steps: number): Point[] =>
  Array.from({ length: steps }, (_, i) => {
    const t = i / steps;
    const s = 1 - t;
    return [s * s * a[0] + 2 * s * t * b[0] + t * t * c[0], s * s * a[1] + 2 * s * t * b[1] + t * t * c[1]];
  });

const percent = ([x, y]: Point) => `${(x / 10).toFixed(2)}% ${(y / 8).toFixed(2)}%`;

/** The same outline as SHEET_PATH, for clipping the paper at any size. */
export const SHEET_OUTLINE = `polygon(${[
  ...curve([40, 14], [450, 36], [956, 18], 12),
  ...curve([956, 18], [980, 18], [972, 60], 5),
  ...curve([972, 60], [950, 390], [981, 738], 14),
  [981, 738] as Point,
  [981, 800] as Point,
  [20, 800] as Point,
  ...curve([20, 738], [4, 390], [24, 48], 14),
  ...curve([24, 48], [26, 18], [40, 14], 5),
]
  .map(percent)
  .join(',')})`;

/** Punched holes follow the left edge; they stay round because CSS draws them. */
export const BINDING_HOLES = Array.from({ length: 14 }, (_, index) => {
  const t = 0.95 - (index * 0.88) / 13;
  const s = 1 - t;
  return {
    x: (20 * s * s + 8 * t * s + 24 * t * t + 16) / 10,
    y: (738 * s * s + 780 * t * s + 48 * t * t) / 8,
  };
});

/**
 * Where the top of the sheet is, in pixels below the top of the window, when
 * it has finished unrolling: the middle of the sheet a little under the middle
 * of the screen, its foot above the fold if it fits, never behind the menu.
 */
export function sheetOpenTop(viewHeight: number, sheetHeight: number, menu = 76) {
  return Math.round(Math.max(menu, Math.min(viewHeight * 0.6 - sheetHeight / 2, viewHeight - sheetHeight - 20)));
}
