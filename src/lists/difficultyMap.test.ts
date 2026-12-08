import { describe, expect, test } from "vitest";
import { BUILT_IN_LISTS } from "./builtin";
import { difficultyOf } from "./difficultyMap";

describe("difficultyMap", () => {
  test("covers every problem across all built-in lists", () => {
    const missing: string[] = [];
    for (const list of BUILT_IN_LISTS) {
      for (const slug of list.slugs) {
        if (!difficultyOf(slug)) {
          missing.push(`${list.id}:${slug}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  test("returns expected difficulties for representative problems and undefined for unknown", () => {
    expect(difficultyOf("two-sum")).toBe("easy");
    expect(difficultyOf("lru-cache")).toBe("medium");
    expect(difficultyOf("trapping-rain-water")).toBe("hard");
    expect(difficultyOf("non-existent-slug")).toBeUndefined();
  });
});
