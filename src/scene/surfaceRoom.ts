/** Size of the shared drawing buffer. It starts large enough for
 * the usual pictures, grows to the largest one asked for, and stays there: enlarging stops the page. */
export function createSurfaceRoom(width = 0, height = 0) {
  const size = { width, height };
  return {
    size,
    /** True when the buffer has to be enlarged to hold this picture. */
    fit(width: number, height: number) {
      if (width <= size.width && height <= size.height) return false;
      size.width = Math.max(width, size.width);
      size.height = Math.max(height, size.height);
      return true;
    },
  };
}
