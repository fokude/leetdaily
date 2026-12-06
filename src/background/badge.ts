import { dueSlugs, today } from "../progress/records";
import { loadProgress } from "../progress/store";
import { loadSettings } from "../settings/settings";

export const badgeText = (count: number): string =>
  count === 0 ? "" : count > 99 ? "99+" : String(count);

export const updateBadge = async (): Promise<void> => {
  const settings = await loadSettings();
  if (!settings.activeRecall) {
    await chrome.action.setBadgeText({ text: "" });
    return;
  }
  const due = dueSlugs(await loadProgress(), today());
  await chrome.action.setBadgeText({ text: badgeText(due.length) });
  await chrome.action.setBadgeBackgroundColor({ color: "#2b8ce6" });
};
