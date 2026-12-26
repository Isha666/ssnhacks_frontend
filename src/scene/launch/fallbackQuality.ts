/** Conservative hardware hints select the SVG rocket only on very limited devices. */
export function useLightweightRocket() {
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  return (memory !== undefined && memory <= 2) ||
    (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 2);
}
