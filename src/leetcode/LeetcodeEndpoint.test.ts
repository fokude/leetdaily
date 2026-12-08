import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LeetcodeEndpoint } from "./LeetcodeEndpoint";
import {
  leetCodeGraphQlEndpoint as endpoint,
  dailyChallengeGraphQlQuery as query,
} from "./utils";

describe("LeetcodeEndpoint", () => {
  let leetcodeEndpoint: LeetcodeEndpoint;

  beforeEach(() => {
    leetcodeEndpoint = new LeetcodeEndpoint();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should make a POST request to the specified URL with the correct body and return the challenge link", async () => {
    const expectedLink =
      "https://leetcode.com/problems/range-sum-of-sorted-subarray-sums/";
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: {
          activeDailyCodingChallengeQuestion: {
            link: expectedLink,
          },
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await leetcodeEndpoint.getDailyChallenge();

    expect(fetchMock).toHaveBeenCalledWith(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query }),
    });
    expect(result).toBe(expectedLink);
  });

  it("returns an empty string when the request fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, json: async () => ({}) }),
    );

    expect(await leetcodeEndpoint.getDailyChallenge()).toBe("");
  });

  it("getSolvedSlugs returns accepted slugs and username when signed in", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        user_name: "fokude",
        stat_status_pairs: [
          { status: "ac", stat: { question__title_slug: "two-sum" } },
          { status: "notac", stat: { question__title_slug: "3sum" } },
          { status: null, stat: { question__title_slug: "lru-cache" } },
          { status: "ac", stat: { question__title_slug: "valid-anagram" } },
        ],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    expect(await leetcodeEndpoint.getSolvedSlugs()).toEqual({
      ok: true,
      signedIn: true,
      username: "fokude",
      solvedSlugs: ["two-sum", "valid-anagram"],
    });
  });

  it("getSolvedSlugs reports signedIn: false when user_name is empty", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ user_name: "", stat_status_pairs: [] }),
      }),
    );

    expect(await leetcodeEndpoint.getSolvedSlugs()).toEqual({
      ok: true,
      signedIn: false,
      solvedSlugs: [],
    });
  });
});
