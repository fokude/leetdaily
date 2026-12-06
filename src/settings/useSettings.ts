import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_SETTINGS,
  Settings,
  isSettingsKey,
  loadSettings,
  sanitizeSettings,
  saveSettings,
} from "./settings";

export const useSettings = () => {
  const [settings, setSettings] = useState<Settings>(() => ({
    activeRecall: DEFAULT_SETTINGS.activeRecall,
    intervals: [...DEFAULT_SETTINGS.intervals],
  }));
  const ref = useRef<Settings>(settings);

  const reload = useCallback(async () => {
    const loaded = await loadSettings();
    ref.current = loaded;
    setSettings(loaded);
  }, []);

  useEffect(() => {
    reload();
    if (typeof chrome === "undefined" || !chrome.storage?.onChanged) return;
    const listener = (changes: Record<string, unknown>, area: string) => {
      if (area === "sync" && Object.keys(changes).some(isSettingsKey)) reload();
    };
    chrome.storage.onChanged.addListener(listener);
    return () => chrome.storage.onChanged.removeListener(listener);
  }, [reload]);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    const next = sanitizeSettings({ ...ref.current, ...patch });
    ref.current = next;
    setSettings(next);
    return saveSettings(next);
  }, []);

  const replaceSettings = useCallback((nextRaw: Settings) => {
    const next = sanitizeSettings(nextRaw);
    ref.current = next;
    setSettings(next);
    return saveSettings(next);
  }, []);

  return { settings, updateSettings, replaceSettings };
};
