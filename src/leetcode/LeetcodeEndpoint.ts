import {
  leetCodeAllProblemsEndpoint as allProblemsEndpoint,
  leetCodeGraphQlEndpoint as endpoint,
  dailyChallengeGraphQlQuery as query,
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

export interface SyncedSolvedResult {
  ok: boolean;
  signedIn: boolean;
  username?: string;
  solvedSlugs: string[];
  error?: string;
}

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
          error: "Could not reach LeetCode. Try again in a moment.",
        };
      }
      const json = (await res.json()) as AllProblemsResponse;
      const username = json.user_name?.trim() ?? "";
      if (!username) {
        return { ok: true, signedIn: false, solvedSlugs: [] };
      }
      const solvedSlugs = (json.stat_status_pairs ?? [])
        .filter((pair) => pair.status === "ac")
        .map((pair) => pair.stat?.question__title_slug?.toLowerCase() ?? "")
        .filter(Boolean);
      return { ok: true, signedIn: true, username, solvedSlugs };
    } catch (error) {
      console.error(error);
      return {
        ok: false,
        signedIn: false,
        solvedSlugs: [],
        error: "Could not reach LeetCode. Try again in a moment.",
      };
    }
  }
}

export default LeetcodeEndpoint;
