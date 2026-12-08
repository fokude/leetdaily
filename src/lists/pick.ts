import problems, { Category } from "../problems/__data__/Problems";
import { ProgressMap } from "../progress/records";
import { NEETCODE_150_ID, ProblemList } from "./builtin";
import { slugOf } from "./catalog";
import { DifficultyFilter, difficultyOf } from "./difficultyMap";

/**
 * Random slug from a list. Categories only exist for NeetCode 150.
 * When difficulty is set (not "all"), narrows the pool to that difficulty
 * (falling back to the full pool if none match).
 * When skipSolved is on, picks from unsolved problems first and falls back
 * to the full pool once every problem in it is solved.
 */
export const pickRandomSlug = (
  list: ProblemList,
  category: Category = Category.ALL,
  progress?: ProgressMap,
  skipSolved = true,
  difficulty: DifficultyFilter = "all",
): string => {
  const basePool =
    list.id === NEETCODE_150_ID && category !== Category.ALL
      ? problems[category].map((p) => slugOf(p.leetcode))
      : list.slugs;
  const byDifficulty =
    difficulty === "all"
      ? basePool
      : basePool.filter((slug) => difficultyOf(slug) === difficulty);
  const pool = byDifficulty.length > 0 ? byDifficulty : basePool;
  const candidates =
    skipSolved && progress
      ? pool.filter((slug) => !progress[slug]?.solved)
      : pool;
  const source = candidates.length > 0 ? candidates : pool;
  return source[Math.floor(Math.random() * source.length)];
};
