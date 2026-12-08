import { describe, expect, test } from "vitest";
import { shouldPromptForSlug, slugFromPathname } from "./shouldPrompt";

describe("slugFromPathname", () => {
  test("extracts problem slug from LeetCode problem and submission URLs", () => {
    expect(slugFromPathname("/problems/two-sum/description/")).toBe("two-sum");
    expect(slugFromPathname("/problems/lru-cache/submissions/123456/")).toBe(
      "lru-cache",
    );
    expect(slugFromPathname("/problemset/")).toBe("");
  });
});

describe("shouldPromptForSlug", () => {
  const listSlugs = new Set(["two-sum", "lru-cache"]);

  test("never prompts when activeRecall is off or mode is off", () => {
    expect(
      shouldPromptForSlug({
        slug: "two-sum",
        activeRecall: false,
        mode: "all",
        lastOpened: "two-sum",
        listSlugs,
      }),
    ).toBe(false);
    expect(
      shouldPromptForSlug({
        slug: "two-sum",
        activeRecall: true,
        mode: "off",
        lastOpened: "two-sum",
        listSlugs,
      }),
    ).toBe(false);
  });

  test("opened mode only prompts for the slug opened via the extension", () => {
    expect(
      shouldPromptForSlug({
        slug: "two-sum",
        activeRecall: true,
        mode: "opened",
        lastOpened: "two-sum",
        listSlugs,
      }),
    ).toBe(true);
    expect(
      shouldPromptForSlug({
        slug: "lru-cache",
        activeRecall: true,
        mode: "opened",
        lastOpened: "two-sum",
        listSlugs,
      }),
    ).toBe(false);
  });

  test("lists mode prompts only for problems in built-in or custom lists", () => {
    expect(
      shouldPromptForSlug({
        slug: "lru-cache",
        activeRecall: true,
        mode: "lists",
        lastOpened: null,
        listSlugs,
      }),
    ).toBe(true);
    expect(
      shouldPromptForSlug({
        slug: "random-problem",
        activeRecall: true,
        mode: "lists",
        lastOpened: null,
        listSlugs,
      }),
    ).toBe(false);
  });

  test("all mode prompts for any LeetCode problem", () => {
    expect(
      shouldPromptForSlug({
        slug: "random-problem",
        activeRecall: true,
        mode: "all",
        lastOpened: null,
        listSlugs,
      }),
    ).toBe(true);
  });
});
