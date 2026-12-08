export const leetCodeGraphQlEndpoint = "https://leetcode.com/graphql/";
export const leetCodeAllProblemsEndpoint =
  "https://leetcode.com/api/problems/all/";

export const dailyChallengeGraphQlQuery = `
query questionOfToday {
  activeDailyCodingChallengeQuestion {
    date
    userStatus
    link
    question {
      acRate
      difficulty
      freqBar
      frontendQuestionId: questionFrontendId
      isFavor
      paidOnly: isPaidOnly
      status
      title
      titleSlug
      hasVideoSolution
      hasSolution
      topicTags {
        name
        id
        slug
      }
    }
  }
}
`;
