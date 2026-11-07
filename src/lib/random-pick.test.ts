import { describe, expect, it } from "vitest";

import { pickNextSound } from "./random-pick";

describe("pickNextSound", () => {
  it("returns null when the category has no sounds", () => {
    expect(pickNextSound([], null)).toBeNull();
  });

  it("plays the only sound even if it was just played", () => {
    expect(pickNextSound(["a"], "a")).toBe("a");
  });

  it("never repeats the last sound when the category has several", () => {
    const ids = ["a", "b", "c"];
    for (const r of [0, 0.2, 0.5, 0.7, 0.9999]) {
      expect(pickNextSound(ids, "b", () => r)).not.toBe("b");
    }
  });

  it("alternates between two sounds", () => {
    let last: string | null = null;
    for (let i = 0; i < 10; i++) {
      const next = pickNextSound(["a", "b"], last, Math.random);
      expect(next).not.toBe(last);
      last = next;
    }
  });
});
