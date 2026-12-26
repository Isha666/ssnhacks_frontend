/**
 * Compute sticky scroll progress [0..1] and active milestone index for #timeline.
 */
export function computeTimelineStep({
  sectionTop,
  sectionHeight,
  stageHeight,
  viewportHeight,
  pinTop = 64,
  count,
}: {
  sectionTop: number;
  sectionHeight: number;
  stageHeight: number;
  viewportHeight: number;
  pinTop?: number;
  count: number;
}): { progress: number; index: number } {
  const safeCount = Math.max(1, count);
  const effectiveStage = pinTop < 0
    ? stageHeight
    : Math.max(stageHeight, Math.max(0, viewportHeight - pinTop));
  const travel = Math.max(1, sectionHeight - effectiveStage);
  const scrolled = pinTop - sectionTop;
  const progress = Math.max(0, Math.min(1, scrolled / travel));
  const index = Math.min(safeCount - 1, Math.max(0, Math.floor(progress * safeCount)));
  return { progress, index };
}
