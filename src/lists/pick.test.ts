import { afterEach, describe, expect, test, vi } from "vitest";
import { Category } from "../problems/__data__/Problems";
import { BUILT_IN_LISTS, ProblemList } from "./builtin";
import { pickRandomSlug } from "./pick";

const custom: ProblemList = {
  id: "c1",
  name: "Mine",
  slugs: ["a", "b", "c"],
  builtIn: false,
};

describe("pickRandomSlug", () => {
  afterEach(() => vi.restoreAllMocks());

  test("picks from the given list", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    expect(pickRandomSlug(custom)).toBe("b");
  });

  test("ignores the category for lists other than NeetCode 150", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    expect(pickRandomSlug(custom, Category.TREES)).toBe("a");
  });

  test("uses the category inside NeetCode 150", () => {
    const neetcode = BUILT_IN_LISTS[0];
    for (let i = 0; i < 20; i++) {
      const slug = pickRandomSlug(neetcode, Category.TRIES);
      expect([
        "implement-trie-prefix-tree",
        "design-add-and-search-words-data-structure",
        "word-search-ii",
      ]).toContain(slug);
    }
  });

  test("prefers unsolved problems when skipSolved is enabled and falls back once all are solved", () => {
    const solved = { solved: true, box: 0, last: 1, due: 0 };
    const partialProgress = { a: solved, b: solved };
    for (let i = 0; i < 10; i++) {
      expect(pickRandomSlug(custom, Category.ALL, partialProgress, true)).toBe(
        "c",
      );
    }

    const allSolved = { a: solved, b: solved, c: solved };
    vi.spyOn(Math, "random").mockReturnValue(0);
    expect(pickRandomSlug(custom, Category.ALL, allSolved, true)).toBe("a");
    expect(pickRandomSlug(custom, Category.ALL, partialProgress, false)).toBe(
      "a",
    );
  });

  test("narrows pool by difficulty and falls back when no problems match", () => {
    const mixed: ProblemList = {
      id: "mixed",
      name: "Mixed",
      slugs: ["two-sum", "lru-cache", "trapping-rain-water"],
      builtIn: false,
    };
    for (let i = 0; i < 10; i++) {
      expect(pickRandomSlug(mixed, Category.ALL, undefined, true, "easy")).toBe(
        "two-sum",
      );
      expect(
        pickRandomSlug(mixed, Category.ALL, undefined, true, "medium"),
      ).toBe("lru-cache");
      expect(pickRandomSlug(mixed, Category.ALL, undefined, true, "hard")).toBe(
        "trapping-rain-water",
      );
    }

    const easyOnly: ProblemList = {
      id: "easy-only",
      name: "Easy Only",
      slugs: ["two-sum"],
      builtIn: false,
    };
    expect(
      pickRandomSlug(easyOnly, Category.ALL, undefined, true, "hard"),
    ).toBe("two-sum");
  });
});
