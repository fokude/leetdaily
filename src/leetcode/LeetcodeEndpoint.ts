import {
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
}

export default LeetcodeEndpoint;
