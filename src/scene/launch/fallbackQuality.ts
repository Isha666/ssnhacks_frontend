import { deviceQuality } from '../deviceQuality';

/** Conservative hardware hints select the SVG rocket only on very limited devices. */
export function useLightweightRocket() {
  return deviceQuality(navigator) === 'minimal';
}
