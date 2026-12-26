/**
 * A model turned by hand: it follows the pointer, spins on when let go, and comes back to
 * face the visitor. Numbers only; useHand() connects it to the pointer.
 */
export const TILT_LIMIT = 0.42;
/** Radians per page pixel. */
const REACH = 0.0095;
/** Seconds it is left alone before it turns back. */
const REST = 1.1;
const clamp = (v: number, most: number) => Math.max(-most, Math.min(most, v));

export function createHand() {
  const now = { yaw: 0, pitch: 0 };
  const speed = { yaw: 0, pitch: 0 };
  const look = { yaw: 0, pitch: 0 };
  let held = false;
  let idle = REST;
  /** Movement since the last step, to know how fast it was let go. */
  let moved = 0;
  return {
    grab() {
      held = true;
      moved = 0;
      speed.yaw = speed.pitch = 0;
    },
    /** Pointer movement in page pixels. */
    drag(dx: number, dy: number) {
      if (!held) return;
      now.yaw += dx * REACH;
      moved += dx * REACH;
      now.pitch = clamp(now.pitch + dy * REACH * 0.6, TILT_LIMIT);
    },
    release() {
      held = false;
      idle = 0;
    },
    /** The pointer passes over it: it leans a little towards it. -1..1 each way, 0 when it leaves. */
    hover(x: number, y: number) {
      look.yaw = clamp(x, 1) * 0.13;
      look.pitch = clamp(y, 1) * 0.06;
    },
    step(dt: number) {
      if (dt <= 0) return;
      if (held) {
        speed.yaw += (clamp(moved / dt, 9) - speed.yaw) * (1 - Math.exp(-dt * 18));
        moved = 0;
        return;
      }
      idle += dt;
      if (idle < REST) {
        speed.yaw *= Math.exp(-dt * 2.6);
        now.yaw += speed.yaw * dt;
        return;
      }
      // Critically damped: back to the nearest front, without swinging past it.
      const k = 5;
      for (const axis of ['yaw', 'pitch'] as const) {
        const turn = Math.PI * 2;
        const home = look[axis] + (axis === 'yaw' ? Math.round((now.yaw - look.yaw) / turn) * turn : 0);
        const away = now[axis] - home;
        const a = speed[axis] + k * away;
        const e = Math.exp(-k * dt);
        now[axis] = home + (away + a * dt) * e;
        speed[axis] = (speed[axis] - k * a * dt) * e;
      }
    },
    /** Reduced motion: no spin and no glide, straight back to the front. */
    settle() {
      held = false;
      now.yaw = now.pitch = speed.yaw = speed.pitch = 0;
    },
    get yaw() {
      return now.yaw;
    },
    get pitch() {
      return now.pitch;
    },
    get held() {
      return held;
    },
    /** Is there anything to draw? */
    get moving() {
      return held || idle < REST || Math.abs(speed.yaw) + Math.abs(speed.pitch) > 0.002;
    },
  };
}
export type Hand = ReturnType<typeof createHand>;

export interface HandEvents {
  grab(): void;
  drag(dx: number, dy: number): void;
  release(): void;
  hover?(x: number, y: number): void;
  /** Pressed and let go on the spot. -1..1 from the middle, y up. */
  press?(x: number, y: number): void;
}

/** Mouse and pen only: a finger on a phone scrolls the page. Returns how to stop. */
export function followPointer(area: HTMLElement, on: HandEvents) {
  let last: { id: number; x: number; y: number; far: number } | null = null;
  const at = (e: PointerEvent) => {
    const r = area.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2] as const;
  };
  const down = (e: PointerEvent) => {
    if (e.pointerType === 'touch' || e.button !== 0 || (e.target as Element).closest('a,button,input')) return;
    e.preventDefault(); // no text selection while turning
    area.setPointerCapture(e.pointerId);
    last = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 };
    area.dataset.held = '';
    on.grab();
  };
  const move = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    if (!last) return on.hover?.(...at(e));
    if (e.pointerId !== last.id) return;
    const [dx, dy] = [e.clientX - last.x, e.clientY - last.y];
    Object.assign(last, { x: e.clientX, y: e.clientY, far: last.far + Math.abs(dx) + Math.abs(dy) });
    on.drag(dx, dy);
  };
  const up = (e: PointerEvent) => {
    if (e.pointerId !== last?.id) return;
    const still = last.far < 5 && e.type === 'pointerup';
    last = null;
    delete area.dataset.held;
    on.release();
    if (still) on.press?.(...at(e));
  };
  const leave = () => on.hover?.(0, 0);
  const events = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, pointerleave: leave } as const;
  for (const [name, f] of Object.entries(events)) area.addEventListener(name, f as EventListener);
  area.dataset.turns = '';
  return () => {
    for (const [name, f] of Object.entries(events)) area.removeEventListener(name, f as EventListener);
    delete area.dataset.turns;
    delete area.dataset.held;
  };
}
