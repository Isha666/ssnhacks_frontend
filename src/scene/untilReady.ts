/**
 * Waits until every material's shader is ready, asking once per turn. Stops as soon as
 * the prop has gone: its shaders are deleted then, and asking about them is an error.
 */
export async function untilReady<M>(
  materials: Set<M>,
  isReady: (material: M) => boolean,
  gone: () => boolean,
  turn: () => Promise<unknown>,
) {
  for (;;) {
    if (gone()) return false;
    for (const m of materials) if (isReady(m)) materials.delete(m);
    if (!materials.size) return true;
    await turn();
  }
}
