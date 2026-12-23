import type { Box } from './flight';

/** The still picture of the pad is drawn in this frame; the 3D scene lines up with it. */
export const FRAME = { width: 460, height: 540, deck: 434, unit: 100 } as const;

/** Where the pad stands on the page. Uses offsets, so entrance animations do not disturb it. */
export function measurePad() {
  const rig = document.querySelector<HTMLElement>('#about .rocket-svg-rig');
  const shell = rig?.offsetParent as HTMLElement | null | undefined;
  if (!rig || !shell || !rig.offsetWidth) return null;
  const rect = shell.getBoundingClientRect();
  const scale = Math.min(rig.offsetWidth / FRAME.width, rig.offsetHeight / FRAME.height);
  const top = rect.top + window.scrollY + rig.offsetTop;
  return {
    x: rect.left + window.scrollX + rig.offsetLeft + rig.offsetWidth / 2,
    y: top + rig.offsetHeight / 2 + (FRAME.deck - FRAME.height / 2) * scale,
    unit: FRAME.unit * scale,
  };
}

const WORDS = '.launch-manifest,h1,h2,h3,h4,p,li,a,button,input,select,textarea,label,img,strong,small';

/**
 * Everything on the page the rocket must not touch: words, buttons, cards and
 * the other sections' 3D props, in page pixels. The final goal
 * and the About section's own pad are left out by the caller.
 */
export function measureObstacles(): Box[] {
  const boxes: Box[] = [];
  for (const section of document.querySelectorAll<HTMLElement>('main > section')) {
    if (section.id === 'hero') continue;
    const area = section.getBoundingClientRect();
    for (const el of section.querySelectorAll<HTMLElement>('*')) {
      const r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) continue;
      if (el.closest('.about-rocket-stage, .signal-viewport')) continue;
      const prop = el.classList.contains('prop-viewport');
      if (!prop && el.closest('.prop-viewport, svg')) continue;
      if (!prop && !el.matches(WORDS)) {
        // A card: something with its own background or edge, smaller than the section.
        if (r.width * r.height > area.width * area.height * 0.7) continue;
        const style = getComputedStyle(el);
        const filled = /rgba?\((?!.*, 0\)$)/.test(style.backgroundColor) || style.backgroundImage !== 'none';
        if (!filled && !parseFloat(style.borderTopWidth)) continue;
      }
      // A prop does not fill its canvas to the edge.
      const inset = prop ? 0.08 : 0;
      const box = {
        left: r.left + r.width * inset,
        right: r.right - r.width * inset,
        top: r.top + window.scrollY + r.height * inset,
        bottom: r.bottom + window.scrollY - r.height * inset,
      };
      // A pinned stage slides through its section, so it can be anywhere in it.
      const pinned = el.closest<HTMLElement>('.timeline-sticky-stage');
      if (pinned && getComputedStyle(pinned).position === 'sticky') {
        const p = pinned.getBoundingClientRect();
        const travel = Math.max(0, area.height - p.height);
        const rest = p.top - area.top;
        box.top -= rest;
        box.bottom += travel - rest;
      }
      boxes.push(box);
    }
  }
  return boxes;
}
