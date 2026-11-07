/**
 * Pick a random id from the list, never returning `lastId` when there is
 * more than one option. Returns null for an empty list.
 */
export function pickNextSound(
  ids: readonly string[],
  lastId: string | null | undefined,
  random: () => number = Math.random,
): string | null {
  if (ids.length === 0) return null;
  if (ids.length === 1) return ids[0] ?? null;
  const candidates = ids.filter((id) => id !== lastId);
  const pool = candidates.length > 0 ? candidates : ids;
  const index = Math.min(pool.length - 1, Math.floor(random() * pool.length));
  return pool[index] ?? null;
}
