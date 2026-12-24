/**
 * Starts something once the page has painted and has a moment to spare, at the latest after
 * `limit` milliseconds. `start` returns how to stop it; so does this, also before it has begun.
 */
export function whenIdle(start: () => () => void, limit = 600) {
  let stop = () => {};
  let idle = 0;
  let timer = 0;
  const go = () => {
    stop = start();
  };
  const frame = requestAnimationFrame(() => {
    // Safari has no requestIdleCallback.
    if (typeof requestIdleCallback === 'function') idle = requestIdleCallback(go, { timeout: limit });
    else timer = window.setTimeout(go, 100);
  });
  return () => {
    cancelAnimationFrame(frame);
    if (idle) cancelIdleCallback(idle);
    window.clearTimeout(timer);
    stop();
  };
}
