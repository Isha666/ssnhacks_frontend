/** Waits until every material's shader is ready, asking once per turn. */
export async function untilReady<M>(
  materials: Set<M>,
  isReady: (material: M) => boolean,
  turn: () => Promise<unknown>,
) {
  for (;;) {
    for (const m of materials) if (isReady(m)) materials.delete(m);
    if (!materials.size) return;
    await turn();
  }
}

const compiling = new WeakMap<object, Promise<unknown>>();

/** Notes that this scene's shaders are being compiled until `work` ends. */
export function whileCompiling<T>(scene: object, work: Promise<T>) {
  compiling.set(scene, work);
  return work;
}

/**
 * Frees something of a scene, but never while its shaders are still being compiled:
 * deleting a program the driver is working on makes the browser complain.
 */
export function freeLater(scene: object, free: () => void) {
  const work = compiling.get(scene);
  if (!work) return free();
  void work.then(free, free);
}
