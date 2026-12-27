/** Missing hardware hints leave the decision to measured frame times. */
export function deviceQuality(device: { hardwareConcurrency?: number; deviceMemory?: number }) {
  const cores = device.hardwareConcurrency || Infinity;
  const memory = device.deviceMemory || Infinity;
  if (cores <= 2 || memory <= 2) return 'minimal';
  if (cores <= 4 || memory <= 4) return 'light';
  return 'full';
}
