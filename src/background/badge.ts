import { dueSlugs, today } from "../progress/records";
import { loadProgress } from "../progress/store";
import { loadSettings } from "../settings/settings";
import { getThemeOption, loadSyncedTheme } from "../theme/theme";

export const badgeText = (count: number): string =>
  count === 0 ? "" : count > 99 ? "99+" : String(count);

export const updateBadge = async (): Promise<void> => {
  const settings = await loadSettings();
  if (!settings.activeRecall) {
    await chrome.action.setBadgeText({ text: "" });
    return;
  }
  const [progress, theme] = await Promise.all([
    loadProgress(),
    loadSyncedTheme(),
  ]);
  const due = dueSlugs(progress, today());
  await chrome.action.setBadgeText({ text: badgeText(due.length) });
  await chrome.action.setBadgeBackgroundColor({
    color: getThemeOption(theme).accent,
  });
};
