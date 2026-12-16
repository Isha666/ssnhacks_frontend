/** One short print, followed by a slower refill. No timers or frame-rate dependency. */
export function printerCycle(seconds: number) {
  const smooth = (value: number) => {
    const x = Math.max(0, Math.min(1, value));
    return x * x * (3 - 2 * x);
  };
  const progress = smooth(seconds / 1.05);
  const refill = smooth((seconds - 1.15) / 2.6);
  return {
    fill: seconds < 1.15 ? 0.86 - 0.66 * progress : 0.2 + 0.66 * refill,
    progress,
    printing: seconds < 1.15,
  };
}
