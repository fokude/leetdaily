import { beforeEach, describe, expect, test } from "vitest";
import {
  getPaletteForTheme,
  getTheme,
  isDarkTheme,
  normalizeTheme,
  oppositeModeTheme,
  saveTheme,
  themeForPalette,
} from "./theme";

describe("theme", () => {
  beforeEach(() => localStorage.clear());

  test("defaults to light, migrates legacy mars to redshift, and falls back safely", () => {
    expect(getTheme()).toBe("light");
    expect(normalizeTheme("mars")).toBe("redshift");
    localStorage.setItem("theme", "unknown");
    expect(getTheme()).toBe("light");
  });

  test("every palette pairs its own light and dark themes cleanly", () => {
    expect(oppositeModeTheme("light")).toBe("dark");
    expect(oppositeModeTheme("dark")).toBe("light");
    expect(oppositeModeTheme("matcha")).toBe("matcha-dark");
    expect(oppositeModeTheme("matcha-dark")).toBe("matcha");
    expect(oppositeModeTheme("blossom")).toBe("blossom-dark");
    expect(oppositeModeTheme("redshift-light")).toBe("redshift");
    expect(oppositeModeTheme("nebula-light")).toBe("nebula");
    expect(oppositeModeTheme("luna-light")).toBe("luna");
    expect(oppositeModeTheme("luna")).toBe("luna-light");

    saveTheme(themeForPalette("nebula", "dark"));
    expect(getTheme()).toBe("nebula");
    expect(getPaletteForTheme("nebula").id).toBe("nebula");
    expect(isDarkTheme("nebula")).toBe(true);
  });
});
