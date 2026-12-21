/** Shared between the 3D beacon, the 2D rocket and the beam. x/y are px inside the beacon canvas. */
export const portal: { el: HTMLElement | null; x: number; y: number } = { el: null, x: 0, y: 0 };

/** Mouth of the intake in viewport pixels, or null while the beacon is not mounted. */
export function portalPoint() {
  if (!portal.el?.isConnected) return null;
  const r = portal.el.getBoundingClientRect();
  return { x: r.left + portal.x, y: r.top + portal.y };
}

/** 0 at the moment the beacon pins, 1 when the pinned scroll runs out. */
export function signalTravel() {
  const wide = window.innerWidth > 680;
  const track = document.querySelector(wide ? '#contact' : '#contact .signal-track');
  const view = document.querySelector<HTMLElement>('#contact .signal-viewport');
  if (!track || !view) return 0;
  const r = track.getBoundingClientRect();
  const pin = wide ? 64 : parseFloat(getComputedStyle(view).top) || 72;
  const distance = r.height - (wide ? window.innerHeight - pin : view.offsetHeight);
  return distance < 100 ? 0 : Math.max(0, Math.min(1, (pin - r.top) / distance));
}
