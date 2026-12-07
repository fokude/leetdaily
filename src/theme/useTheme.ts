import { useCallback, useEffect, useState } from "react";
import { onStorageChange } from "../storage/storage";
import {
  Theme,
  applyTheme,
  getPreferredThemeForMode,
  getTheme,
  isDarkTheme,
  isThemeKey,
  loadSyncedTheme,
  onThemeChange,
  saveTheme,
} from "./theme";

export const useTheme = () => {
  const [theme, setThemeState] = useState<Theme>(getTheme);

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
    applyTheme(next);
    saveTheme(next);
  }, []);

  const toggleTheme = useCallback(() => {
    const next = getPreferredThemeForMode(
      isDarkTheme(theme) ? "light" : "dark",
    );
    setTheme(next);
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

  return { theme, isDark: isDarkTheme(theme), setTheme, toggleTheme };
};
