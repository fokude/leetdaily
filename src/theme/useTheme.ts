import { useCallback, useEffect, useState } from "react";
import { onStorageChange } from "../storage/storage";
import {
  PaletteId,
  Theme,
  ThemeMode,
  applyTheme,
  getPaletteForTheme,
  getTheme,
  isDarkTheme,
  isThemeKey,
  loadSyncedTheme,
  onThemeChange,
  oppositeModeTheme,
  saveTheme,
  themeForPalette,
} from "./theme";

export const useTheme = () => {
  const [theme, setThemeState] = useState<Theme>(getTheme);

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
    applyTheme(next);
    saveTheme(next);
  }, []);

  const palette = getPaletteForTheme(theme);
  const mode: ThemeMode = isDarkTheme(theme) ? "dark" : "light";

  const setPalette = useCallback(
    (paletteId: PaletteId) => {
      setTheme(themeForPalette(paletteId, mode));
    },
    [mode, setTheme],
  );

  const setMode = useCallback(
    (nextMode: ThemeMode) => {
      setTheme(themeForPalette(palette.id, nextMode));
    },
    [palette.id, setTheme],
  );

  const toggleTheme = useCallback(() => {
    setTheme(oppositeModeTheme(theme));
  }, [theme, setTheme]);

  useEffect(() => {
    const syncFromRemote = () => {
      void loadSyncedTheme().then((synced) => {
        setThemeState(synced);
        applyTheme(synced);
      });
    };
    const offLocal = onThemeChange((next) => {
      setThemeState(next);
      applyTheme(next);
    });
    const offSync = onStorageChange(isThemeKey, syncFromRemote);
    return () => {
      offLocal();
      offSync();
    };
  }, []);

  return {
    theme,
    palette,
    mode,
    isDark: mode === "dark",
    setTheme,
    setPalette,
    setMode,
    toggleTheme,
  };
};
