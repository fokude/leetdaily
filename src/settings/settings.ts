import { storageGet, storageSet } from "../storage/storage";

export const SETTINGS_KEY = "settings";
export const MAX_INTERVALS = 10;
export const MAX_INTERVAL_DAYS = 365;

export type SubmitPromptMode = "off" | "opened" | "lists" | "all";

export const SUBMIT_PROMPT_MODES: SubmitPromptMode[] = [
  "opened",
  "lists",
  "all",
  "off",
];

export interface Settings {
  activeRecall: boolean;
  /** Prefer unsolved problems when clicking Go; falls back to all once complete. */
  skipSolved: boolean;
  /** Opt-in Easy / Medium / Hard difficulty filter in the popup and dashboard. */
  difficultyFilter: boolean;
  /** Opt-in 1-line personal notes per problem (hidden behind a reveal toggle on review). */
  personalNotes: boolean;
  /** When to show the post-submit rating toast on LeetCode. */
  submitPrompt: SubmitPromptMode;
  /** Days until next review at each stage; length is reviews needed to clear. */
  intervals: number[];
}

export interface IntervalPreset {
  id: string;
  label: string;
  intervals: number[];
}

export const INTERVAL_PRESETS: IntervalPreset[] = [
  { id: "cram", label: "Cram", intervals: [1, 2, 4] },
  { id: "default", label: "Default", intervals: [2, 5, 14, 30] },
  { id: "thorough", label: "Thorough", intervals: [1, 3, 7, 14, 30] },
];

export const DEFAULT_SETTINGS: Settings = {
  activeRecall: true,
  skipSolved: true,
  difficultyFilter: false,
  personalNotes: false,
  submitPrompt: "opened",
  intervals: [2, 5, 14, 30],
};

export const isSubmitPromptMode = (v: unknown): v is SubmitPromptMode =>
  typeof v === "string" && SUBMIT_PROMPT_MODES.includes(v as SubmitPromptMode);

export const isValidIntervals = (v: unknown): v is number[] =>
  Array.isArray(v) &&
  v.length >= 1 &&
  v.length <= MAX_INTERVALS &&
  v.every(
    (n) =>
      typeof n === "number" &&
      Number.isInteger(n) &&
      n >= 1 &&
      n <= MAX_INTERVAL_DAYS,
  );

export const sanitizeSettings = (raw: unknown): Settings => {
  if (typeof raw !== "object" || raw === null) {
    return {
      activeRecall: DEFAULT_SETTINGS.activeRecall,
      skipSolved: DEFAULT_SETTINGS.skipSolved,
      difficultyFilter: DEFAULT_SETTINGS.difficultyFilter,
      personalNotes: DEFAULT_SETTINGS.personalNotes,
      submitPrompt: DEFAULT_SETTINGS.submitPrompt,
      intervals: [...DEFAULT_SETTINGS.intervals],
    };
  }
  const obj = raw as Record<string, unknown>;
  return {
    activeRecall:
      typeof obj.activeRecall === "boolean"
        ? obj.activeRecall
        : DEFAULT_SETTINGS.activeRecall,
    skipSolved:
      typeof obj.skipSolved === "boolean"
        ? obj.skipSolved
        : DEFAULT_SETTINGS.skipSolved,
    difficultyFilter:
      typeof obj.difficultyFilter === "boolean"
        ? obj.difficultyFilter
        : DEFAULT_SETTINGS.difficultyFilter,
    personalNotes:
      typeof obj.personalNotes === "boolean"
        ? obj.personalNotes
        : DEFAULT_SETTINGS.personalNotes,
    submitPrompt: isSubmitPromptMode(obj.submitPrompt)
      ? obj.submitPrompt
      : DEFAULT_SETTINGS.submitPrompt,
    intervals: isValidIntervals(obj.intervals)
      ? [...obj.intervals]
      : [...DEFAULT_SETTINGS.intervals],
  };
};

export const isSettingsKey = (key: string): boolean => key === SETTINGS_KEY;

export const loadSettings = async (): Promise<Settings> => {
  const res = await storageGet<unknown>([SETTINGS_KEY]);
  return sanitizeSettings(res[SETTINGS_KEY]);
};

export const saveSettings = async (settings: Settings): Promise<void> => {
  await storageSet({ [SETTINGS_KEY]: sanitizeSettings(settings) });
};
