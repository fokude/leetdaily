import { describe, expect, test } from "vitest";
import { BUILT_IN_LISTS } from "./builtin";
import { problemFromSlug } from "./catalog";

describe("problemFromSlug", () => {
  test("maps renamed NeetCode 150 slugs to their NeetCode URLs", () => {
    expect(problemFromSlug("contains-duplicate").neetcode).toBe(
      "https://neetcode.io/problems/duplicate-integer/question",
    );
  });

  test("maps extended Grind 169 / NeetCode 250 / sitemap slugs to NeetCode URLs", () => {
    expect(problemFromSlug("ransom-note")).toEqual({
      slug: "ransom-note",
      leetcode: "https://leetcode.com/problems/ransom-note/",
      neetcode: "https://neetcode.io/problems/ransom-note/question",
    });
    expect(problemFromSlug("concatenation-of-array").neetcode).toBe(
      "https://neetcode.io/problems/concatenation-of-array/question",
    );
  });

  test("leaves neetcode undefined for problems not on NeetCode so callers fall back to LeetCode", () => {
    expect(problemFromSlug("first-bad-version")).toEqual({
      slug: "first-bad-version",
      leetcode: "https://leetcode.com/problems/first-bad-version/",
      neetcode: undefined,
    });
  });

  test("maps all 250 NeetCode 250 problems to NeetCode URLs", () => {
    const nc250 = BUILT_IN_LISTS.find((l) => l.id === "neetcode250")!;
    const missing = nc250.slugs.filter((s) => !problemFromSlug(s).neetcode);
    expect(missing).toEqual([]);
  });
});
