import type { Pad } from './flight';
import type { Box } from './route';

/** The still picture of a pad is drawn in this frame; the 3D scene lines up with it. */
export const FRAME = { width: 460, height: 540, deck: 434, unit: 100 } as const;

/** Page position of an element from its offsets, so entrance animations do not disturb it. */
function place(el: HTMLElement) {
  let x = 0;
  let y = 0;
  for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null) {
    x += e.offsetLeft;
    y += e.offsetTop;
  }
  return { x, y, width: el.offsetWidth, height: el.offsetHeight };
}

/** Where a pad stands on the page: the launch pad in About, or the dock on the moon. */
export function measurePad(selector = '#about .rocket-svg-rig'): Pad | null {
  const rig = document.querySelector<HTMLElement>(selector);
  if (!rig?.offsetWidth) return null;
  const r = place(rig);
  const scale = Math.min(r.width / FRAME.width, r.height / FRAME.height);
  return {
    x: r.x + r.width / 2,
    y: r.y + r.height / 2 + (FRAME.deck - FRAME.height / 2) * scale,
    unit: FRAME.unit * scale,
  };
}
export const measureDock = () => measurePad('.moon-dock');

const CONTROLS = 'a,button,input,select,textarea,[role="button"],[role="tab"]';
/** Things that fold or turn as the page scrolls: keep clear of all of them. */
const SOLID = '.brochure-book,.interactive-brochure,.magnifier,.treasure-lens';

/** Both interactive stages stay in the window while their sections scroll by. */
function measurePins() {
  const scroll = window.scrollY;
  return [...document.querySelectorAll<HTMLElement>('.timeline-sticky-stage,.tracks-sticky-stage')].flatMap(stage => {
    if (!stage.parentElement || getComputedStyle(stage).position !== 'sticky') return [];
    const area = stage.parentElement.getBoundingClientRect();
    const style = getComputedStyle(stage.parentElement);
    const top = area.top + scroll + parseFloat(style.paddingTop);
    const shift = stage.getBoundingClientRect().top + scroll - top;
    const travel = area.height - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom) - stage.offsetHeight;
    return [{ stage, shift, from: top - (parseFloat(getComputedStyle(stage).top) || 0), travel: Math.max(0, travel) }];
  });
}

/**
 * Everything the rocket may not rest on, in page pixels: each line of words, every
 * control, the pictures, and the main shape of each prop. The empty parts of cards
 * are free, it flies above them.
 */
export function measureObstacles(): Box[] {
  const boxes: Box[] = [];
  const scroll = window.scrollY;
  const pins = measurePins();
  const add = (el: Element, r: DOMRect, inset = 0) => {
    if (r.width < 3 || r.height < 3) return;
    const pin = pins.find(item => item.stage.contains(el));
    const pinned = Boolean(pin);
    const shift = scroll - (pinned && pin ? pin.shift : 0);
    boxes.push({
      left: r.left + r.width * inset,
      right: r.right - r.width * inset,
      top: r.top + shift + r.height * inset,
      bottom: r.bottom + shift - r.height * inset,
      ...(pinned && pin ? { pin: { from: pin.from, travel: pin.travel } } : {}),
    });
  };
  const range = document.createRange();
  for (const area of document.querySelectorAll<HTMLElement>('main > section, .site-footer')) {
    if (area.id === 'hero') continue;
    const words = document.createTreeWalker(area, NodeFilter.SHOW_TEXT);
    while (words.nextNode()) {
      const node = words.currentNode;
      const parent = node.parentElement;
      if (!node.nodeValue?.trim() || !parent || parent.closest('.prop-viewport,script,style')) continue;
      range.selectNodeContents(node);
      for (const line of range.getClientRects()) add(parent, line);
    }
    for (const el of area.querySelectorAll(CONTROLS)) add(el, el.getBoundingClientRect());
    for (const el of area.querySelectorAll('img,svg')) {
      if (el.closest('.prop-viewport,.about-rocket-stage,a,button')) continue;
      const r = el.getBoundingClientRect();
      // Large line drawings lie under the words; icons and pictures are things to avoid.
      if (r.width < 220 && r.height < 220) add(el, r);
    }
    for (const el of area.querySelectorAll('.prop-viewport')) add(el, el.getBoundingClientRect(), 0.12);
    for (const el of area.querySelectorAll(SOLID)) add(el, el.getBoundingClientRect());
  }
  return boxes;
}

/**
 * Lines of words and buttons on the page, for keeping the beam quiet behind them. Words
 * of the pinned stage are given where they stand before the page has slid under it.
 */
export function measureWords() {
  const fixed: Box[] = [];
  const pinned: Box[] = [];
  const tracks: Box[] = [];
  const pins = measurePins();
  const pin = pins.find(item => item.stage.classList.contains('timeline-sticky-stage'));
  const trackPin = pins.find(item => item.stage.classList.contains('tracks-sticky-stage'));
  const range = document.createRange();
  for (const area of document.querySelectorAll<HTMLElement>('main > section, .site-footer')) {
    if (area.id === 'hero') continue;
    const walk = document.createTreeWalker(area, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const node = walk.currentNode;
      const parent = node.parentElement;
      if (!node.nodeValue?.trim() || !parent || parent.closest('.prop-viewport,script,style')) continue;
      range.selectNodeContents(node);
      const owner = pins.find(item => item.stage.contains(parent));
      const layer = owner === trackPin && owner ? tracks : owner ? pinned : fixed;
      const shift = window.scrollY - (owner?.shift ?? 0);
      const button = parent.closest('a,button');
      for (const r of button ? [button.getBoundingClientRect()] : range.getClientRects())
        if (r.width > 2) layer.push({ left: r.left, right: r.right, top: r.top + shift, bottom: r.bottom + shift });
    }
  }
  return {
    fixed, pinned, tracks,
    pin: pin ? { from: pin.from, travel: pin.travel } : null,
    trackPin: trackPin ? { from: trackPin.from, travel: trackPin.travel } : null,
  };
}
