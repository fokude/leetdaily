import { ProblemList } from "../lists/builtin";
import {
  Settings,
  isSubmitPromptMode,
  isValidIntervals,
  sanitizeSettings,
} from "../settings/settings";
import { ProgressMap } from "./records";

export interface Backup {
  progress: ProgressMap;
  lists: ProblemList[];
  settings?: Settings;
}

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const serializeBackup = (
  progress: ProgressMap,
  customLists: ProblemList[] = [],
  settings?: Settings,
): string =>
  JSON.stringify(
    {
      version: 1,
      progress,
      lists: customLists.map(({ id, name, slugs }) => ({ id, name, slugs })),
      ...(settings ? { settings } : {}),
    },
    null,
    2,
  );

const isRecord = (v: unknown): boolean => {
  if (typeof v !== "object" || v === null) return false;
  const r = v as Record<string, unknown>;
  return (
    typeof r.solved === "boolean" &&
    Number.isInteger(r.box) &&
    Number.isInteger(r.last) &&
    Number.isInteger(r.due)
  );
};

const isList = (v: unknown): boolean => {
  if (typeof v !== "object" || v === null) return false;
  const l = v as Record<string, unknown>;
  return (
    typeof l.id === "string" &&
    typeof l.name === "string" &&
    Array.isArray(l.slugs) &&
    l.slugs.every((s) => typeof s === "string" && SLUG.test(s))
  );
};

const isSettings = (v: unknown): boolean => {
  if (typeof v !== "object" || v === null) return false;
  const s = v as Record<string, unknown>;
  return (
    typeof s.activeRecall === "boolean" &&
    (s.skipSolved === undefined || typeof s.skipSolved === "boolean") &&
    (s.difficultyFilter === undefined ||
      typeof s.difficultyFilter === "boolean") &&
    (s.submitPrompt === undefined || isSubmitPromptMode(s.submitPrompt)) &&
    isValidIntervals(s.intervals)
  );
};

/** Throws if the text is not a valid backup. */
export const parseBackup = (text: string): Backup => {
  const data = JSON.parse(text);
  if (data?.version !== 1 || typeof data.progress !== "object") {
    throw new Error("Not a Spaced Complexity backup file");
  }
  for (const [slug, rec] of Object.entries(data.progress)) {
    if (!SLUG.test(slug) || !isRecord(rec)) {
      throw new Error(`Bad entry: ${slug}`);
    }
  }
  const lists: unknown[] = data.lists ?? [];
  if (!Array.isArray(lists) || !lists.every(isList)) {
    throw new Error("Bad custom list in backup");
  }
  if (data.settings !== undefined && !isSettings(data.settings)) {
    throw new Error("Bad settings in backup");
  }
  return {
    progress: data.progress as ProgressMap,
    lists: (lists as ProblemList[]).map(({ id, name, slugs }) => ({
      id,
      name,
      slugs,
      builtIn: false,
    })),
    ...(data.settings ? { settings: sanitizeSettings(data.settings) } : {}),
  };
};
