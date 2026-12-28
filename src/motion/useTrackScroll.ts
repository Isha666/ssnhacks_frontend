import { layoutViewportHeight } from './stableViewport';
import { useCallback, useEffect, type RefObject } from 'react';
import { computeTimelineStep } from './timelineScroll';

export function useTrackScroll(
  sectionRef: RefObject<HTMLElement | null>,
  stageRef: RefObject<HTMLDivElement | null>,
  count: number,
  setIndex: (index: number) => void,
) {
  useEffect(() => {
    const section = sectionRef.current, stage = stageRef.current;
    if (!section || !stage) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let top = 0, height = 0, stageHeight = 0, pin = 64;
    const update = () => {
      frame = 0;
      if (motion.matches) return;
      const progress = computeTimelineStep({
        sectionTop: top - scrollY, sectionHeight: height, stageHeight,
        viewportHeight: layoutViewportHeight(), pinTop: pin, count,
      });
      setIndex(progress.index);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const measure = () => {
      const nav = document.querySelector('.site-nav')?.getBoundingClientRect().height ?? 64;
      section.style.setProperty('--tracks-nav', `${nav}px`);
      stageHeight = stage.offsetHeight;
      pin = Math.min(nav, layoutViewportHeight() - stageHeight);
      section.style.setProperty('--tracks-pin', `${pin}px`);
      top = section.getBoundingClientRect().top + scrollY;
      height = section.offsetHeight;
      schedule();
    };
    const observer = new ResizeObserver(measure);
    observer.observe(section);
    observer.observe(stage);
    observer.observe(document.documentElement);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', measure);
    motion.addEventListener('change', measure);
    measure();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', measure);
      motion.removeEventListener('change', measure);
    };
  }, [sectionRef, stageRef, count, setIndex]);

  return useCallback((index: number) => {
    const next = Math.max(0, Math.min(count - 1, index));
    setIndex(next);
    const section = sectionRef.current, stage = stageRef.current;
    if (!section || !stage || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const pin = parseFloat(getComputedStyle(stage).top) || 0;
    const effectiveStage = pin < 0 ? stage.offsetHeight : Math.max(stage.offsetHeight, layoutViewportHeight() - pin);
    const travel = Math.max(0, section.offsetHeight - effectiveStage);
    scrollTo({
      top: section.getBoundingClientRect().top + scrollY - pin + travel * (next + .5) / count,
      behavior: 'instant',
    });
  }, [sectionRef, stageRef, count, setIndex]);
}
