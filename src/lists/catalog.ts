import problems from "../problems/__data__/Problems";
import { storageSet } from "../storage/storage";
import { neetcodeUrlFor } from "./neetcodeMap";

export const LAST_OPENED_KEY = "lastOpened";
const USE_NEETCODE_KEY = "useNeetCode";

export interface ProblemLink {
  slug: string;
  leetcode: string;
  neetcode?: string;
}

export const slugOf = (url: string): string =>
  url.match(/\/problems\/([^/?#]+)/)?.[1] ?? "";

export const getUseNeetCode = (): boolean =>
  localStorage.getItem(USE_NEETCODE_KEY) === "true";

export const setUseNeetCode = (enabled: boolean): void =>
  localStorage.setItem(USE_NEETCODE_KEY, String(enabled));

export const rememberOpened = (slug: string): Promise<void> =>
  storageSet({ [LAST_OPENED_KEY]: slug }, "local");

export const problemUrl = (
  problem: ProblemLink,
  useNeetCode: boolean,
): string =>
  useNeetCode && problem.neetcode ? problem.neetcode : problem.leetcode;

const known = new Map<string, ProblemLink>();
for (const list of Object.values(problems)) {
  for (const p of list) {
    const slug = slugOf(p.leetcode);
    known.set(slug, {
      slug,
      leetcode: p.leetcode,
      neetcode: neetcodeUrlFor(slug),
    });
  }
}

export const problemFromSlug = (slug: string): ProblemLink =>
  known.get(slug) ?? {
    slug,
    leetcode: `https://leetcode.com/problems/${slug}/`,
    neetcode: neetcodeUrlFor(slug),
  };

export const problemName = (slug: string): string =>
  slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
