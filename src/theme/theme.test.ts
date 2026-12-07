import { beforeEach, describe, expect, test } from "vitest";
import {
  getPreferredThemeForMode,
  getTheme,
  isDarkTheme,
  saveTheme,
} from "./theme";

describe("theme", () => {
  beforeEach(() => localStorage.clear());

  test("defaults to light and falls back safely on unknown stored values", () => {
    expect(getTheme()).toBe("light");
    localStorage.setItem("theme", "unknown");
    expect(getTheme()).toBe("light");
  });

  test("remembers preferred light and dark themes separately", () => {
    saveTheme("matcha");
    saveTheme("mars");

    expect(getTheme()).toBe("mars");
    expect(isDarkTheme("mars")).toBe(true);
    expect(isDarkTheme("matcha")).toBe(false);
    expect(getPreferredThemeForMode("light")).toBe("matcha");
    expect(getPreferredThemeForMode("dark")).toBe("mars");
  });
});
