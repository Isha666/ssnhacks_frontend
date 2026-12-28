let smallHeight = 0;

/** Use a stable viewport for mobile layout calculations while browser chrome moves. */
export function layoutViewportHeight() {
  return window.innerWidth <= 680 && smallHeight > 0 ? smallHeight : window.innerHeight;
}

export function observeStableViewport() {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:100svh;visibility:hidden;pointer-events:none';
  document.body.append(probe);
  const update = () => {
    smallHeight = probe.getBoundingClientRect().height;
    for (const limit of [610, 620, 690, 730]) {
      document.documentElement.toggleAttribute(`data-short-${limit}`, smallHeight <= limit);
    }
  };
  update();
  new ResizeObserver(update).observe(probe);
}
