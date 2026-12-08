import { beforeEach, describe, expect, test } from "vitest";
import {
  DEFAULT_SETTINGS,
  isValidIntervals,
  loadSettings,
  sanitizeSettings,
  saveSettings,
} from "./settings";

describe("settings", () => {
  beforeEach(() => localStorage.clear());

  test("loadSettings falls back to defaults when nothing is saved", async () => {
    expect(await loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  test("saveSettings and loadSettings round-trip", async () => {
    await saveSettings({
      activeRecall: false,
      skipSolved: false,
      difficultyFilter: true,
      personalNotes: true,
      submitPrompt: "lists",
      intervals: [1, 2, 4],
    });
    expect(await loadSettings()).toEqual({
      activeRecall: false,
      skipSolved: false,
      difficultyFilter: true,
      personalNotes: true,
      submitPrompt: "lists",
      intervals: [1, 2, 4],
    });
  });

  test("sanitizeSettings repairs missing or invalid fields", () => {
    expect(sanitizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeSettings({ activeRecall: false })).toEqual({
      activeRecall: false,
      skipSolved: true,
      difficultyFilter: false,
      personalNotes: false,
      submitPrompt: "opened",
      intervals: DEFAULT_SETTINGS.intervals,
    });
    expect(sanitizeSettings({ activeRecall: "yes", intervals: [] })).toEqual(
      DEFAULT_SETTINGS,
    );
  });

  test("isValidIntervals enforces positive integers within limits", () => {
    expect(isValidIntervals([1, 3, 7])).toBe(true);
    expect(isValidIntervals([])).toBe(false);
    expect(isValidIntervals([0, 3])).toBe(false);
    expect(isValidIntervals([1.5])).toBe(false);
    expect(isValidIntervals([366])).toBe(false);
    expect(isValidIntervals([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])).toBe(false);
  });
});
