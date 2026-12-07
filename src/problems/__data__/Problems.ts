export interface Problem {
  leetcode: string;
}

export enum Category {
  ALL = "all",
  ARRAYS = "arrays",
  STACKS = "stacks",
  BINARY_SEARCH = "binarySearch",
  SLIDING_WINDOW = "slidingWindow",
  TREES = "trees",
  TRIES = "tries",
  BACKTRACKING = "backtracking",
  HEAP_PRIORITYQ = "heap",
  GRAPHS = "graphs",
  ONE_D_DP = "oneDDP",
  INTERVALS = "intervals",
  GREEDY = "greedy",
  ADVANCED_GRAPHS = "advancedGraphs",
  TWO_D_DP = "twoDDP",
  BIT_MANIPULATION = "bitManipulation",
  MATH_GEOMETRY = "mathGeometry",
}

export const arrayProblems: Problem[] = [
  { leetcode: "https://leetcode.com/problems/contains-duplicate/" },
  { leetcode: "https://leetcode.com/problems/valid-anagram/" },
  { leetcode: "https://leetcode.com/problems/two-sum/description/" },
  { leetcode: "https://leetcode.com/problems/group-anagrams/" },
  { leetcode: "https://leetcode.com/problems/top-k-frequent-elements/" },
  { leetcode: "https://leetcode.com/problems/encode-and-decode-strings/" },
  { leetcode: "https://leetcode.com/problems/product-of-array-except-self/" },
  { leetcode: "https://leetcode.com/problems/valid-sudoku/description/" },
  { leetcode: "https://leetcode.com/problems/longest-consecutive-sequence/" },
];
export const twoPointerProblems: Problem[] = [
  { leetcode: "https://leetcode.com/problems/valid-palindrome/description/" },
  {
    leetcode: "https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/",
  },
  { leetcode: "https://leetcode.com/problems/3sum/" },
  { leetcode: "https://leetcode.com/problems/container-with-most-water/" },
  { leetcode: "https://leetcode.com/problems/trapping-rain-water/" },
];
export const stackProblems: Problem[] = [
  { leetcode: "https://leetcode.com/problems/valid-parentheses/" },
  { leetcode: "https://leetcode.com/problems/min-stack/" },
  {
    leetcode: "https://leetcode.com/problems/evaluate-reverse-polish-notation/",
  },
  { leetcode: "https://leetcode.com/problems/generate-parentheses/" },
  { leetcode: "https://leetcode.com/problems/daily-temperatures/" },
  { leetcode: "https://leetcode.com/problems/car-fleet/" },
  { leetcode: "https://leetcode.com/problems/largest-rectangle-in-histogram/" },
];
export const binarySearchProblems: Problem[] = [
  { leetcode: "https://leetcode.com/problems/binary-search/" },
  { leetcode: "https://leetcode.com/problems/search-a-2d-matrix/" },
  { leetcode: "https://leetcode.com/problems/koko-eating-bananas/" },
  {
    leetcode:
      "https://leetcode.com/problems/find-minimum-in-rotated-sorted-array/",
  },
  {
    leetcode: "https://leetcode.com/problems/search-in-rotated-sorted-array/",
  },
  { leetcode: "https://leetcode.com/problems/time-based-key-value-store/" },
  { leetcode: "https://leetcode.com/problems/median-of-two-sorted-arrays/" },
];
export const slidingWindowProblems: Problem[] = [
  {
    leetcode: "https://leetcode.com/problems/best-time-to-buy-and-sell-stock/",
  },
  {
    leetcode:
      "https://leetcode.com/problems/longest-substring-without-repeating-characters/",
  },
  {
    leetcode:
      "https://leetcode.com/problems/longest-repeating-character-replacement/",
  },
  { leetcode: "https://leetcode.com/problems/permutation-in-string/" },
  { leetcode: "https://leetcode.com/problems/minimum-window-substring/" },
  { leetcode: "https://leetcode.com/problems/sliding-window-maximum/" },
];
export const linkedListProblems: Problem[] = [
  { leetcode: "https://leetcode.com/problems/reverse-linked-list/" },
  { leetcode: "https://leetcode.com/problems/merge-two-sorted-lists/" },
  { leetcode: "https://leetcode.com/problems/reorder-list/" },
  {
    leetcode: "https://leetcode.com/problems/remove-nth-node-from-end-of-list/",
  },
  { leetcode: "https://leetcode.com/problems/copy-list-with-random-pointer/" },
  { leetcode: "https://leetcode.com/problems/add-two-numbers/" },
  { leetcode: "https://leetcode.com/problems/linked-list-cycle/" },
  { leetcode: "https://leetcode.com/problems/find-the-duplicate-number/" },
  { leetcode: "https://leetcode.com/problems/lru-cache/" },
  { leetcode: "https://leetcode.com/problems/merge-k-sorted-lists/" },
  { leetcode: "https://leetcode.com/problems/reverse-nodes-in-k-group/" },
];
export const treeProblems: Problem[] = [
  { leetcode: "https://leetcode.com/problems/invert-binary-tree/" },
  { leetcode: "https://leetcode.com/problems/maximum-depth-of-binary-tree/" },
  { leetcode: "https://leetcode.com/problems/diameter-of-binary-tree/" },
  { leetcode: "https://leetcode.com/problems/balanced-binary-tree/" },
  { leetcode: "https://leetcode.com/problems/same-tree/" },
  { leetcode: "https://leetcode.com/problems/subtree-of-another-tree/" },
  {
    leetcode:
      "https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-search-tree/",
  },
  {
    leetcode:
      "https://leetcode.com/problems/binary-tree-level-order-traversal/",
  },
  { leetcode: "https://leetcode.com/problems/binary-tree-right-side-view/" },
  {
    leetcode: "https://leetcode.com/problems/count-good-nodes-in-binary-tree/",
  },
  { leetcode: "https://leetcode.com/problems/validate-binary-search-tree/" },
  { leetcode: "https://leetcode.com/problems/kth-smallest-element-in-a-bst/" },
  {
    leetcode:
      "https://leetcode.com/problems/construct-binary-tree-from-preorder-and-inorder-traversal/",
  },
  { leetcode: "https://leetcode.com/problems/binary-tree-maximum-path-sum/" },
  {
    leetcode:
      "https://leetcode.com/problems/serialize-and-deserialize-binary-tree/",
  },
];
export const triesProblems: Problem[] = [
  { leetcode: "https://leetcode.com/problems/implement-trie-prefix-tree/" },
  {
    leetcode:
      "https://leetcode.com/problems/design-add-and-search-words-data-structure/",
  },
  { leetcode: "https://leetcode.com/problems/word-search-ii/" },
];
export const backTrackingProblems: Problem[] = [
  { leetcode: "https://leetcode.com/problems/subsets/" },
  { leetcode: "https://leetcode.com/problems/combination-sum/" },
  { leetcode: "https://leetcode.com/problems/permutations/" },
  { leetcode: "https://leetcode.com/problems/subsets-ii/" },
  { leetcode: "https://leetcode.com/problems/combination-sum-ii/" },
  { leetcode: "https://leetcode.com/problems/word-search/" },
  { leetcode: "https://leetcode.com/problems/palindrome-partitioning/" },
  {
    leetcode:
      "https://leetcode.com/problems/letter-combinations-of-a-phone-number/",
  },
  { leetcode: "https://leetcode.com/problems/n-queens/" },
];
export const heapPriorityQueueProblems: Problem[] = [
  {
    leetcode: "https://leetcode.com/problems/kth-largest-element-in-a-stream/",
  },
  { leetcode: "https://leetcode.com/problems/last-stone-weight/" },
  { leetcode: "https://leetcode.com/problems/k-closest-points-to-origin/" },
  {
    leetcode: "https://leetcode.com/problems/kth-largest-element-in-an-array/",
  },
  { leetcode: "https://leetcode.com/problems/task-scheduler/" },
  { leetcode: "https://leetcode.com/problems/design-twitter/" },
  { leetcode: "https://leetcode.com/problems/find-median-from-data-stream/" },
];
export const graphProblems: Problem[] = [
  { leetcode: "https://leetcode.com/problems/number-of-islands/" },
  { leetcode: "https://leetcode.com/problems/max-area-of-island/" },
  { leetcode: "https://leetcode.com/problems/clone-graph/" },
  { leetcode: "https://leetcode.com/problems/walls-and-gates/" },
  { leetcode: "https://leetcode.com/problems/rotting-oranges/" },
  { leetcode: "https://leetcode.com/problems/pacific-atlantic-water-flow/" },
  { leetcode: "https://leetcode.com/problems/surrounded-regions/" },
  { leetcode: "https://leetcode.com/problems/course-schedule/" },
  { leetcode: "https://leetcode.com/problems/course-schedule-ii/" },
  { leetcode: "https://leetcode.com/problems/graph-valid-tree/" },
  {
    leetcode:
      "https://leetcode.com/problems/number-of-connected-components-in-an-undirected-graph/",
  },
  { leetcode: "https://leetcode.com/problems/redundant-connection/" },
  { leetcode: "https://leetcode.com/problems/word-ladder/" },
];
export const oneDimensionalDynamicProgrammingProblems: Problem[] = [
  { leetcode: "https://leetcode.com/problems/climbing-stairs/" },
  { leetcode: "https://leetcode.com/problems/min-cost-climbing-stairs/" },
  { leetcode: "https://leetcode.com/problems/house-robber/" },
  { leetcode: "https://leetcode.com/problems/house-robber-ii/" },
  { leetcode: "https://leetcode.com/problems/longest-palindromic-substring/" },
  { leetcode: "https://leetcode.com/problems/palindromic-substrings/" },
  { leetcode: "https://leetcode.com/problems/decode-ways/" },
  { leetcode: "https://leetcode.com/problems/coin-change/" },
  { leetcode: "https://leetcode.com/problems/maximum-product-subarray/" },
  { leetcode: "https://leetcode.com/problems/word-break/" },
  {
    leetcode: "https://leetcode.com/problems/longest-increasing-subsequence/",
  },
  { leetcode: "https://leetcode.com/problems/partition-equal-subset-sum/" },
];
export const intervalProblems: Problem[] = [
  { leetcode: "https://leetcode.com/problems/insert-interval/" },
  { leetcode: "https://leetcode.com/problems/merge-intervals/" },
  { leetcode: "https://leetcode.com/problems/non-overlapping-intervals/" },
  { leetcode: "https://leetcode.com/problems/meeting-rooms/" },
  { leetcode: "https://leetcode.com/problems/meeting-rooms-ii/" },
  {
    leetcode:
      "https://leetcode.com/problems/minimum-interval-to-include-each-query/",
  },
];
export const greedyProblems: Problem[] = [
  { leetcode: "https://leetcode.com/problems/maximum-subarray/" },
  { leetcode: "https://leetcode.com/problems/jump-game/" },
  { leetcode: "https://leetcode.com/problems/jump-game-ii/" },
  { leetcode: "https://leetcode.com/problems/gas-station/" },
  { leetcode: "https://leetcode.com/problems/hand-of-straights/" },
  {
    leetcode:
      "https://leetcode.com/problems/merge-triplets-to-form-target-triplet/",
  },
  { leetcode: "https://leetcode.com/problems/partition-labels/" },
  { leetcode: "https://leetcode.com/problems/valid-parenthesis-string/" },
];
export const advancedGraphProblems: Problem[] = [
  { leetcode: "https://leetcode.com/problems/reconstruct-itinerary/" },
  {
    leetcode: "https://leetcode.com/problems/min-cost-to-connect-all-points/",
  },
  { leetcode: "https://leetcode.com/problems/network-delay-time/" },
  { leetcode: "https://leetcode.com/problems/swim-in-rising-water/" },
  { leetcode: "https://leetcode.com/problems/alien-dictionary/" },
  {
    leetcode: "https://leetcode.com/problems/cheapest-flights-within-k-stops/",
  },
];
export const twoDimensionalDynamicProgrammingProblems: Problem[] = [
  { leetcode: "https://leetcode.com/problems/unique-paths/" },
  { leetcode: "https://leetcode.com/problems/longest-common-subsequence/" },
  {
    leetcode:
      "https://leetcode.com/problems/best-time-to-buy-and-sell-stock-with-cooldown/",
  },
  { leetcode: "https://leetcode.com/problems/coin-change-ii/" },
  { leetcode: "https://leetcode.com/problems/target-sum/" },
  { leetcode: "https://leetcode.com/problems/interleaving-string/" },
  {
    leetcode:
      "https://leetcode.com/problems/longest-increasing-path-in-a-matrix/",
  },
  { leetcode: "https://leetcode.com/problems/distinct-subsequences/" },
  { leetcode: "https://leetcode.com/problems/edit-distance/" },
  { leetcode: "https://leetcode.com/problems/burst-balloons/" },
  { leetcode: "https://leetcode.com/problems/regular-expression-matching/" },
];
export const bitManipulationProblems: Problem[] = [
  { leetcode: "https://leetcode.com/problems/single-number/" },
  { leetcode: "https://leetcode.com/problems/number-of-1-bits/" },
  { leetcode: "https://leetcode.com/problems/counting-bits/" },
  { leetcode: "https://leetcode.com/problems/reverse-bits/" },
  { leetcode: "https://leetcode.com/problems/missing-number/" },
  { leetcode: "https://leetcode.com/problems/sum-of-two-integers/" },
  { leetcode: "https://leetcode.com/problems/reverse-integer/" },
];
export const mathGeometryProblems: Problem[] = [
  { leetcode: "https://leetcode.com/problems/rotate-image/" },
  { leetcode: "https://leetcode.com/problems/spiral-matrix/" },
  { leetcode: "https://leetcode.com/problems/set-matrix-zeroes/" },
  { leetcode: "https://leetcode.com/problems/happy-number/" },
  { leetcode: "https://leetcode.com/problems/plus-one/" },
  { leetcode: "https://leetcode.com/problems/powx-n/" },
  { leetcode: "https://leetcode.com/problems/multiply-strings/" },
  { leetcode: "https://leetcode.com/problems/detect-squares/" },
];

export const problems: Record<
  Exclude<Category, Category.ALL> | "twoPointers" | "linkedList",
  Problem[]
> = {
  arrays: arrayProblems,
  twoPointers: twoPointerProblems,
  stacks: stackProblems,
  binarySearch: binarySearchProblems,
  slidingWindow: slidingWindowProblems,
  linkedList: linkedListProblems,
  trees: treeProblems,
  tries: triesProblems,
  backtracking: backTrackingProblems,
  heap: heapPriorityQueueProblems,
  graphs: graphProblems,
  oneDDP: oneDimensionalDynamicProgrammingProblems,
  intervals: intervalProblems,
  greedy: greedyProblems,
  advancedGraphs: advancedGraphProblems,
  twoDDP: twoDimensionalDynamicProgrammingProblems,
  bitManipulation: bitManipulationProblems,
  mathGeometry: mathGeometryProblems,
};

export default problems;
