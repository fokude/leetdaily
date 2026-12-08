import { storageGet, storageSet } from "../storage/storage";

export type ThemeMode = "light" | "dark";
export type PaletteId =
  | "orbital"
  | "matcha"
  | "blossom"
  | "redshift"
  | "nebula"
  | "luna";

export type Theme =
  | "light"
  | "dark"
  | "matcha"
  | "matcha-dark"
  | "blossom"
  | "blossom-dark"
  | "redshift-light"
  | "redshift"
  | "nebula-light"
  | "nebula"
  | "luna-light"
  | "luna";

export interface ThemeVariant {
  id: Theme;
  mode: ThemeMode;
  bg: string;
  accent: string;
}

export interface PaletteOption {
  id: PaletteId;
  label: string;
  light: ThemeVariant;
  dark: ThemeVariant;
}

export const PALETTES: PaletteOption[] = [
  {
    id: "orbital",
    label: "Orbital",
    light: { id: "light", mode: "light", bg: "#f6f8fb", accent: "#2b8ce6" },
    dark: { id: "dark", mode: "dark", bg: "#0c0f14", accent: "#60b2ff" },
  },
  {
    id: "matcha",
    label: "Matcha",
    light: { id: "matcha", mode: "light", bg: "#f3f5f0", accent: "#6e8765" },
    dark: {
      id: "matcha-dark",
      mode: "dark",
      bg: "#131712",
      accent: "#8fae84",
    },
  },
  {
    id: "blossom",
    label: "Blossom",
    light: { id: "blossom", mode: "light", bg: "#fdf7f9", accent: "#d96b94" },
    dark: {
      id: "blossom-dark",
      mode: "dark",
      bg: "#141013",
      accent: "#ee8eb2",
    },
  },
  {
    id: "redshift",
    label: "Red Shift",
    light: {
      id: "redshift-light",
      mode: "light",
      bg: "#fbf6f5",
      accent: "#d9534f",
    },
    dark: { id: "redshift", mode: "dark", bg: "#0f0c0d", accent: "#ef6461" },
  },
  {
    id: "nebula",
    label: "Nebula",
    light: {
      id: "nebula-light",
      mode: "light",
      bg: "#f7f6fc",
      accent: "#7c68ee",
    },
    dark: { id: "nebula", mode: "dark", bg: "#0e0d15", accent: "#a494ff" },
  },
  {
    id: "luna",
    label: "Luna",
    light: {
      id: "luna-light",
      mode: "light",
      bg: "#f7f7f8",
      accent: "#3f3f46",
    },
    dark: { id: "luna", mode: "dark", bg: "#0a0a0b", accent: "#d4d4d8" },
  },
];

export const THEME_KEY = "theme";
const THEME_EVENT = "spaced-complexity:theme";

const LEGACY_MAP: Record<string, Theme> = {
  mars: "redshift",
};

const ALL_VARIANTS = new Map<
  Theme,
  { palette: PaletteOption; variant: ThemeVariant }
>();
for (const palette of PALETTES) {
  ALL_VARIANTS.set(palette.light.id, { palette, variant: palette.light });
  ALL_VARIANTS.set(palette.dark.id, { palette, variant: palette.dark });
}

export const normalizeTheme = (v: unknown): Theme => {
  if (typeof v !== "string") return "light";
  const mapped = LEGACY_MAP[v] ?? v;
  return ALL_VARIANTS.has(mapped as Theme) ? (mapped as Theme) : "light";
};

export const isTheme = (v: unknown): v is Theme =>
  typeof v === "string" && ALL_VARIANTS.has(v as Theme);

export const isThemeKey = (key: string): boolean => key === THEME_KEY;

export const getPaletteForTheme = (theme: Theme): PaletteOption =>
  ALL_VARIANTS.get(theme)?.palette ?? PALETTES[0];

export const getThemeOption = (theme: Theme): ThemeVariant =>
  ALL_VARIANTS.get(theme)?.variant ?? PALETTES[0].light;

export const isDarkTheme = (theme: Theme): boolean =>
  getThemeOption(theme).mode === "dark";

export const themeForPalette = (
  paletteId: PaletteId,
  mode: ThemeMode,
): Theme => {
  const palette = PALETTES.find((p) => p.id === paletteId) ?? PALETTES[0];
  return palette[mode].id;
};

export const oppositeModeTheme = (theme: Theme): Theme => {
  const palette = getPaletteForTheme(theme);
  return isDarkTheme(theme) ? palette.light.id : palette.dark.id;
};

export const getTheme = (): Theme => {
  try {
    return normalizeTheme(localStorage.getItem(THEME_KEY));
  } catch {
    return "light";
  }
};

export const applyTheme = (theme: Theme) => {
  document.documentElement.dataset.theme = theme;
};

export const saveTheme = (theme: Theme) => {
  const clean = normalizeTheme(theme);
  try {
    localStorage.setItem(THEME_KEY, clean);
  } catch {
    // preference just won't persist locally
  }
  void storageSet({ [THEME_KEY]: clean }).catch(() => {});
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent<Theme>(THEME_EVENT, { detail: clean }),
    );
  }
};

export const loadSyncedTheme = async (): Promise<Theme> => {
  const res = await storageGet<unknown>([THEME_KEY]);
  return res[THEME_KEY] !== undefined
    ? normalizeTheme(res[THEME_KEY])
    : getTheme();
};

export const onThemeChange = (
  callback: (theme: Theme) => void,
): (() => void) => {
  if (typeof window === "undefined") return () => {};
  const onCustom = (e: Event) => {
    callback(normalizeTheme((e as CustomEvent<Theme>).detail));
  };
  const onStorage = (e: StorageEvent) => {
    if (e.key === THEME_KEY && e.newValue) callback(normalizeTheme(e.newValue));
  };
  window.addEventListener(THEME_EVENT, onCustom);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(THEME_EVENT, onCustom);
    window.removeEventListener("storage", onStorage);
  };
};
