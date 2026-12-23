/** Size of the shared drawing buffer. It grows to the largest picture asked for and stays there. */
export function createSurfaceRoom() {
  const size = { width: 0, height: 0 };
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
