/**
 * Pick a random start position (seconds) inside a break-music file.
 *
 * - Never starts in the last stretch of the file (10%, max 60 s), so the mix
 *   doesn't end a second after pressing the button.
 * - When the previous start for the same file is given, the new start is kept
 *   at least `gap` seconds away from it, so it never repeats twice in a row.
 * - Unknown / invalid durations start at 0.
 */
export function pickStartPosition(
  duration: number | null | undefined,
  previousStart: number | null | undefined,
  random: () => number = Math.random,
): number {
  if (!duration || !Number.isFinite(duration) || duration <= 1) return 0;

  const tail = Math.min(60, duration * 0.1);
  const maxStart = Math.max(0, duration - tail);
  if (maxStart <= 0) return 0;

  const r = Math.min(Math.max(random(), 0), 0.999999);

  if (previousStart == null || !Number.isFinite(previousStart)) {
    return round(r * maxStart);
  }

  // Exclude a window around the previous start and pick uniformly from the rest.
  const gap = Math.min(30, maxStart * 0.1);
  const lo = Math.max(0, previousStart - gap);
  const hi = Math.min(maxStart, previousStart + gap);
  const free = lo + (maxStart - hi);
  if (free <= 0) {
    // File too short to keep a gap: just move somewhere different.
    const alt = round(r * maxStart);
    return alt === round(previousStart) ? round((alt + maxStart / 2) % maxStart) : alt;
  }
  const x = r * free;
  return round(x < lo ? x : hi + (x - lo));
}

function round(n: number): number {
  return Math.round(n * 10) / 10;
}
