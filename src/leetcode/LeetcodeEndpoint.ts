import { timestampToDay } from "../progress/records";
import {
  leetCodeAllProblemsEndpoint as allProblemsEndpoint,
  leetCodeGraphQlEndpoint as endpoint,
  dailyChallengeGraphQlQuery as query,
  recentSubmissionListQuery,
  userProgressQuestionListQuery,
} from "./utils";

interface DailyChallengeResponse {
  data?: {
    activeDailyCodingChallengeQuestion?: {
      link?: string;
    };
  };
}

interface AllProblemsResponse {
  user_name?: string;
  stat_status_pairs?: Array<{
    status?: string | null;
    stat?: {
      question__title_slug?: string;
    };
  }>;
}

interface ProgressListResponse {
  data?: {
    userProgressQuestionList?: {
      totalNum?: number;
      questions?: Array<{
        titleSlug?: string;
        lastSubmittedAt?: string | number | null;
      }>;
    };
  };
  errors?: unknown[];
}

interface RecentSubmissionsResponse {
  data?: {
    recentSubmissionList?: Array<{
      titleSlug?: string;
      timestamp?: string | number | null;
    }>;
  };
}

export interface SyncedSolvedResult {
  ok: boolean;
  signedIn: boolean;
  username?: string;
  solvedSlugs: string[];
  /** Map of problem slug -> local day number of most recent LeetCode attempt. */
  lastAttempted: Record<string, number>;
  error?: string;
}

const PROGRESS_PAGE_SIZE = 100;
const MAX_PROGRESS_PAGES = 20;

export const parseLeetCodeTimestampToDay = (
  value: string | number | null | undefined,
): number | undefined => {
  if (value === null || value === undefined || value === "") return undefined;
  let ms = Number.NaN;
  if (typeof value === "number") {
    ms = value < 1e12 ? value * 1000 : value;
  } else if (/^\d+$/.test(value.trim())) {
    const num = Number(value.trim());
    ms = num < 1e12 ? num * 1000 : num;
  } else {
    ms = Date.parse(value);
  }
  if (!Number.isFinite(ms) || ms <= 0) return undefined;
  return timestampToDay(ms);
};

export class LeetcodeEndpoint {
  async getDailyChallenge(): Promise<string> {
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      if (!res.ok) return "";
      const json = (await res.json()) as DailyChallengeResponse;
      return json.data?.activeDailyCodingChallengeQuestion?.link ?? "";
    } catch (error) {
      console.error(error);
      return "";
    }
  }

  private async fetchLastAttempted(
    username: string,
  ): Promise<Record<string, number>> {
    const out: Record<string, number> = {};
    const record = (
      slug: string | undefined,
      raw: string | number | null | undefined,
    ) => {
      const normalized = slug?.trim().toLowerCase();
      if (!normalized) return;
      const day = parseLeetCodeTimestampToDay(raw);
      if (day && day > (out[normalized] ?? 0)) {
        out[normalized] = day;
      }
    };

    try {
      let fetchedFromProgress = false;
      for (let page = 0; page < MAX_PROGRESS_PAGES; page++) {
        const res = await fetch(endpoint, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: userProgressQuestionListQuery,
            variables: {
              filters: {
                skip: page * PROGRESS_PAGE_SIZE,
                limit: PROGRESS_PAGE_SIZE,
              },
            },
          }),
        });
        if (!res.ok) break;
        const json = (await res.json()) as ProgressListResponse;
        const list = json.data?.userProgressQuestionList;
        if (!list || json.errors?.length) break;
        fetchedFromProgress = true;
        const questions = list.questions ?? [];
        for (const q of questions) {
          record(q.titleSlug, q.lastSubmittedAt);
        }
        const total = list.totalNum ?? 0;
        if (
          questions.length < PROGRESS_PAGE_SIZE ||
          (total > 0 && (page + 1) * PROGRESS_PAGE_SIZE >= total)
        ) {
          break;
        }
      }
      if (fetchedFromProgress) return out;
    } catch {
      // Fall through to recentSubmissionList fallback.
    }

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: recentSubmissionListQuery,
          variables: { username, limit: 50 },
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as RecentSubmissionsResponse;
        for (const sub of json.data?.recentSubmissionList ?? []) {
          record(sub.titleSlug, sub.timestamp);
        }
      }
    } catch {
      // Timestamps are best-effort; never fail solved sync if GraphQL is unavailable.
    }

    return out;
  }

  async getSolvedSlugs(): Promise<SyncedSolvedResult> {
    try {
      const res = await fetch(allProblemsEndpoint, {
        credentials: "include",
      });
      if (!res.ok) {
        return {
          ok: false,
          signedIn: false,
          solvedSlugs: [],
          lastAttempted: {},
          error: "Could not reach LeetCode. Try again in a moment.",
        };
      }
      const json = (await res.json()) as AllProblemsResponse;
      const username = json.user_name?.trim() ?? "";
      if (!username) {
        return {
          ok: true,
          signedIn: false,
          solvedSlugs: [],
          lastAttempted: {},
        };
      }
      const solvedSlugs = (json.stat_status_pairs ?? [])
        .filter((pair) => pair.status === "ac")
        .map((pair) => pair.stat?.question__title_slug?.toLowerCase() ?? "")
        .filter(Boolean);
      const lastAttempted = await this.fetchLastAttempted(username);
      return {
        ok: true,
        signedIn: true,
        username,
        solvedSlugs,
        lastAttempted,
      };
    } catch (error) {
      console.error(error);
      return {
        ok: false,
        signedIn: false,
        solvedSlugs: [],
        lastAttempted: {},
        error: "Could not reach LeetCode. Try again in a moment.",
      };
    }
  }
}

export default LeetcodeEndpoint;
