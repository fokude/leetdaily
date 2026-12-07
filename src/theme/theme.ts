import { storageGet, storageSet } from "../storage/storage";

export type Theme = "light" | "matcha" | "blossom" | "dark" | "mars";
export type ThemeMode = "light" | "dark";

export interface ThemeOption {
  id: Theme;
  label: string;
  mode: ThemeMode;
  bg: string;
  accent: string;
}

export const THEMES: ThemeOption[] = [
  {
    id: "light",
    label: "Orbital",
    mode: "light",
    bg: "#f6f8fb",
    accent: "#2b8ce6",
  },
  {
    id: "matcha",
    label: "Matcha",
    mode: "light",
    bg: "#f3f5f0",
    accent: "#6e8765",
  },
  {
    id: "blossom",
    label: "Blossom",
    mode: "light",
    bg: "#fdf7f9",
    accent: "#d96b94",
  },
  {
    id: "dark",
    label: "Deep Space",
    mode: "dark",
    bg: "#0c0f14",
    accent: "#60b2ff",
  },
  {
    id: "mars",
    label: "Mars",
    mode: "dark",
    bg: "#0f0c0d",
    accent: "#ef6461",
  },
];

export const THEME_KEY = "theme";
const LAST_LIGHT_KEY = "theme:light";
const LAST_DARK_KEY = "theme:dark";
const THEME_EVENT = "spaced-complexity:theme";

const THEME_IDS = new Set<string>(THEMES.map((t) => t.id));

export const isTheme = (v: unknown): v is Theme =>
  typeof v === "string" && THEME_IDS.has(v);

export const isThemeKey = (key: string): boolean => key === THEME_KEY;

export const getThemeOption = (theme: Theme): ThemeOption =>
  THEMES.find((t) => t.id === theme) ?? THEMES[0];

export const isDarkTheme = (theme: Theme): boolean =>
  getThemeOption(theme).mode === "dark";

export const getTheme = (): Theme => {
  try {
    const raw = localStorage.getItem(THEME_KEY);
    return isTheme(raw) ? raw : "light";
  } catch {
    return "light";
  }
};

export const getPreferredThemeForMode = (mode: ThemeMode): Theme => {
  try {
    const raw = localStorage.getItem(
      mode === "dark" ? LAST_DARK_KEY : LAST_LIGHT_KEY,
    );
    if (isTheme(raw) && getThemeOption(raw).mode === mode) return raw;
  } catch {
    // fall through to default
  }
  return mode === "dark" ? "dark" : "light";
};

export const applyTheme = (theme: Theme) => {
  document.documentElement.dataset.theme = theme;
};

export const saveTheme = (theme: Theme) => {
  const mode = getThemeOption(theme).mode;
  try {
    localStorage.setItem(THEME_KEY, theme);
    localStorage.setItem(
      mode === "dark" ? LAST_DARK_KEY : LAST_LIGHT_KEY,
      theme,
    );
  } catch {
    // preference just won't persist locally
  }
  void storageSet({ [THEME_KEY]: theme }).catch(() => {});
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent<Theme>(THEME_EVENT, { detail: theme }),
    );
  }
};

export const loadSyncedTheme = async (): Promise<Theme> => {
  const res = await storageGet<unknown>([THEME_KEY]);
  return isTheme(res[THEME_KEY]) ? res[THEME_KEY] : getTheme();
};

export const onThemeChange = (
  callback: (theme: Theme) => void,
): (() => void) => {
  if (typeof window === "undefined") return () => {};
  const onCustom = (e: Event) => {
    const next = (e as CustomEvent<Theme>).detail;
    if (isTheme(next)) callback(next);
  };
  const onStorage = (e: StorageEvent) => {
    if (e.key === THEME_KEY && isTheme(e.newValue)) callback(e.newValue);
  };
  window.addEventListener(THEME_EVENT, onCustom);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(THEME_EVENT, onCustom);
    window.removeEventListener("storage", onStorage);
  };
};
