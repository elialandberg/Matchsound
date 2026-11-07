import { describe, expect, it } from "vitest";

import { pickStartPosition } from "./break-start";

describe("pickStartPosition (break music)", () => {
  it("starts at 00:00 when the length is unknown", () => {
    expect(pickStartPosition(null, null)).toBe(0);
    expect(pickStartPosition(Number.NaN, null)).toBe(0);
    expect(pickStartPosition(Number.POSITIVE_INFINITY, null)).toBe(0);
  });

  it("picks a position inside the file", () => {
    for (const r of [0, 0.3, 0.6, 0.9999]) {
      const start = pickStartPosition(3600, null, () => r);
      expect(start).toBeGreaterThanOrEqual(0);
      expect(start).toBeLessThan(3600);
    }
  });

  it("uses different positions for different random values", () => {
    expect(pickStartPosition(3600, null, () => 0.1)).not.toBe(
      pickStartPosition(3600, null, () => 0.8),
    );
  });

  it("never picks the same starting position twice in a row", () => {
    const previous = 1200;
    for (let i = 0; i <= 100; i++) {
      const r = i / 100;
      const start = pickStartPosition(3600, previous, () => r);
      expect(start).not.toBe(previous);
      expect(Math.abs(start - previous)).toBeGreaterThanOrEqual(30);
    }
  });

  it("does not repeat the position even for short files", () => {
    for (let i = 0; i <= 20; i++) {
      const r = i / 20;
      const prev = pickStartPosition(5, null, () => r);
      expect(pickStartPosition(5, prev, () => r)).not.toBe(prev);
    }
  });
});
