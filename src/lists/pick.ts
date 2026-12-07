import problems, { Category } from "../problems/__data__/Problems";
import { ProgressMap } from "../progress/records";
import { NEETCODE_150_ID, ProblemList } from "./builtin";
import { slugOf } from "./catalog";

/**
 * Random slug from a list. Categories only exist for NeetCode 150.
 * When skipSolved is on, picks from unsolved problems first and falls back
 * to the full pool once every problem in it is solved.
 */
export const pickRandomSlug = (
  list: ProblemList,
  category: Category = Category.ALL,
  progress?: ProgressMap,
  skipSolved = true,
): string => {
  const pool =
    list.id === NEETCODE_150_ID && category !== Category.ALL
      ? problems[category].map((p) => slugOf(p.leetcode))
      : list.slugs;
  const candidates =
    skipSolved && progress
      ? pool.filter((slug) => !progress[slug]?.solved)
      : pool;
  const source = candidates.length > 0 ? candidates : pool;
  return source[Math.floor(Math.random() * source.length)];
};
