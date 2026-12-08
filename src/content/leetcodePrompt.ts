import { BUILT_IN_LISTS } from "../lists/builtin";
import { LAST_OPENED_KEY, problemName } from "../lists/catalog";
import { loadCustomLists } from "../lists/customStore";
import { MAX_NOTE_LENGTH, loadNotes, saveNote } from "../notes/notesStore";
import { Rating, applyRating, today } from "../progress/records";
import { loadProgress, saveProgress } from "../progress/store";
import { loadSettings } from "../settings/settings";
import { storageGet, storageRemove, storageSet } from "../storage/storage";
import { EMPTY_STREAK, Streak, recordActivity } from "../streak/streak";
import { getThemeOption, loadSyncedTheme } from "../theme/theme";
import { shouldPromptForSlug, slugFromPathname } from "./shouldPrompt";

const HOST_ID = "spaced-complexity-submit-toast";
const SUBMIT_BTN_SELECTOR = '[data-e2e-locator="console-submit-button"]';
const RESULT_SELECTOR = '[data-e2e-locator="submission-result"]';
const STREAK_KEY = "streak";

let armed = false;
let armedTimer: number | undefined;
let lastResultNode: Element | null = null;
let lastResultText = "";

const armSubmit = () => {
  armed = true;
  if (armedTimer) window.clearTimeout(armedTimer);
  // Disarm automatically after 60s if a submission never finishes.
  armedTimer = window.setTimeout(() => {
    armed = false;
  }, 60_000);
};

const removeToast = () => {
  document.getElementById(HOST_ID)?.remove();
};

const recordRating = async (
  slug: string,
  rating: Rating,
  intervals: number[],
): Promise<void> => {
  const now = today();
  const progress = await loadProgress();
  progress[slug] = applyRating(progress[slug], rating, now, intervals);
  await saveProgress(progress, [slug]);

  const streakRes = await storageGet<Streak>([STREAK_KEY]);
  const nextStreak = recordActivity(streakRes[STREAK_KEY] ?? EMPTY_STREAK, now);
  await storageSet({ [STREAK_KEY]: nextStreak });

  const openedRes = await storageGet<string>([LAST_OPENED_KEY], "local");
  if (openedRes[LAST_OPENED_KEY] === slug) {
    await storageRemove([LAST_OPENED_KEY], "local");
  }
};

const showToast = async (
  slug: string,
  intervals: number[],
  personalNotes: boolean,
) => {
  removeToast();

  const existingNote = personalNotes ? ((await loadNotes())[slug] ?? "") : "";

  const theme = getThemeOption(await loadSyncedTheme());
  const isDark = theme.mode === "dark";
  const cardBg = isDark ? "#151821" : "#ffffff";
  const textMain = isDark ? "#eef1f6" : "#1e293b";
  const textMuted = isDark ? "#94a3b8" : "#64748b";
  const border = isDark
    ? "rgba(255, 255, 255, 0.14)"
    : "rgba(15, 23, 42, 0.14)";
  const secondaryBg = isDark ? "#202634" : "#f1f5f9";
  const secondaryHover = isDark ? "#2a3244" : "#e2e8f0";
  const primaryText = isDark ? "#0c0f14" : "#ffffff";

  const host = document.createElement("div");
  host.id = HOST_ID;
  host.style.position = "fixed";
  host.style.right = "20px";
  host.style.bottom = "20px";
  host.style.zIndex = "2147483647";

  const shadow = host.attachShadow({ mode: "open" });

  const style = document.createElement("style");
  style.textContent = `
    .toast {
      width: min(310px, calc(100vw - 32px));
      background: ${cardBg};
      color: ${textMain};
      border: 1px solid ${border};
      border-radius: 12px;
      padding: 14px;
      box-shadow: 0 12px 32px rgba(0, 0, 0, ${isDark ? "0.5" : "0.14"});
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      display: flex;
      flex-direction: column;
      gap: 10px;
      animation: scSlideIn 0.16s ease-out;
    }
    @keyframes scSlideIn {
      from { opacity: 0; transform: translateY(8px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 8px;
    }
    .brand {
      font-size: 11px;
      font-weight: 600;
      color: ${theme.accent};
      letter-spacing: 0.02em;
      margin-bottom: 2px;
    }
    .title {
      font-size: 13px;
      line-height: 1.35;
      margin: 0;
    }
    .close {
      background: none;
      border: none;
      color: ${textMuted};
      font-size: 18px;
      line-height: 1;
      cursor: pointer;
      padding: 2px 4px;
      border-radius: 6px;
    }
    .close:hover {
      background: ${secondaryBg};
      color: ${textMain};
    }
    .actions {
      display: flex;
      gap: 6px;
    }
    .btn {
      flex: 1;
      font: inherit;
      font-size: 12px;
      font-weight: 600;
      padding: 8px 6px;
      border-radius: 8px;
      border: 1px solid ${border};
      background: ${secondaryBg};
      color: ${textMain};
      cursor: pointer;
      transition: background-color 0.15s ease, opacity 0.15s ease;
    }
    .btn:hover {
      background: ${secondaryHover};
    }
    .btn-primary {
      background: ${theme.accent};
      border-color: ${theme.accent};
      color: ${primaryText};
    }
    .btn-primary:hover {
      background: ${theme.accent};
      opacity: 0.9;
    }
    .saved {
      font-size: 12px;
      font-weight: 600;
      color: ${theme.accent};
      text-align: center;
      padding: 4px 0;
    }
    .note-input {
      width: 100%;
      box-sizing: border-box;
      font: inherit;
      font-size: 12px;
      padding: 7px 9px;
      border-radius: 8px;
      border: 1px solid ${border};
      background: ${secondaryBg};
      color: ${textMain};
      outline: none;
    }
    .note-input:focus {
      border-color: ${theme.accent};
    }
  `;

  const card = document.createElement("div");
  card.className = "toast";
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-label", "Rate your attempt");

  const header = document.createElement("div");
  header.className = "header";

  const titleWrap = document.createElement("div");
  const brand = document.createElement("div");
  brand.className = "brand";
  brand.textContent = "Spaced Complexity";

  const title = document.createElement("p");
  title.className = "title";
  title.textContent = "How did ";
  const strong = document.createElement("strong");
  strong.textContent = problemName(slug);
  title.appendChild(strong);
  title.appendChild(document.createTextNode(" go?"));

  titleWrap.appendChild(brand);
  titleWrap.appendChild(title);

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "close";
  closeBtn.setAttribute("aria-label", "Dismiss");
  closeBtn.textContent = "×";
  closeBtn.addEventListener("click", removeToast);

  header.appendChild(titleWrap);
  header.appendChild(closeBtn);

  let noteInput: HTMLInputElement | null = null;
  if (personalNotes) {
    noteInput = document.createElement("input");
    noteInput.type = "text";
    noteInput.className = "note-input";
    noteInput.maxLength = MAX_NOTE_LENGTH;
    noteInput.placeholder = "1-line note (optional)...";
    noteInput.value = existingNote;
    noteInput.setAttribute("aria-label", "Personal note");
  }

  const actions = document.createElement("div");
  actions.className = "actions";

  const buttons: { rating: Rating; label: string; primary?: boolean }[] = [
    { rating: "nailed", label: "Nailed it", primary: true },
    { rating: "shaky", label: "Shaky" },
    { rating: "missed", label: "Missed" },
  ];

  for (const b of buttons) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = b.primary ? "btn btn-primary" : "btn";
    btn.textContent = b.label;
    btn.addEventListener("click", async () => {
      await recordRating(slug, b.rating, intervals);
      if (noteInput && noteInput.value !== existingNote) {
        await saveNote(slug, noteInput.value);
      }
      noteInput?.remove();
      actions.replaceChildren();
      const saved = document.createElement("div");
      saved.className = "saved";
      saved.textContent = "Saved";
      actions.appendChild(saved);
      window.setTimeout(removeToast, 900);
    });
    actions.appendChild(btn);
  }

  card.appendChild(header);
  if (noteInput) card.appendChild(noteInput);
  card.appendChild(actions);
  shadow.appendChild(style);
  shadow.appendChild(card);
  document.body.appendChild(host);
};

const maybeShowPrompt = async () => {
  const slug = slugFromPathname(window.location.pathname);
  if (!slug) return;

  const settings = await loadSettings();
  if (!settings.activeRecall || settings.submitPrompt === "off") return;

  const openedRes = await storageGet<string>([LAST_OPENED_KEY], "local");
  const lastOpened = openedRes[LAST_OPENED_KEY] ?? null;

  const listSlugs = new Set<string>();
  if (settings.submitPrompt === "lists") {
    for (const l of BUILT_IN_LISTS) {
      for (const s of l.slugs) listSlugs.add(s);
    }
    for (const l of await loadCustomLists()) {
      for (const s of l.slugs) listSlugs.add(s);
    }
  }

  if (
    shouldPromptForSlug({
      slug,
      activeRecall: settings.activeRecall,
      mode: settings.submitPrompt,
      lastOpened,
      listSlugs,
    })
  ) {
    await showToast(slug, settings.intervals, settings.personalNotes);
  }
};

const checkForSubmissionResult = () => {
  const resultEl = document.querySelector(RESULT_SELECTOR);
  if (!resultEl) {
    lastResultNode = null;
    lastResultText = "";
    return;
  }
  const text = resultEl.textContent?.trim() ?? "";
  if (!text) return;

  const isNewVerdict = resultEl !== lastResultNode || text !== lastResultText;
  lastResultNode = resultEl;
  lastResultText = text;

  if (armed && isNewVerdict) {
    armed = false;
    if (armedTimer) window.clearTimeout(armedTimer);
    void maybeShowPrompt();
  }
};

document.addEventListener(
  "click",
  (e) => {
    const target = e.target as Element | null;
    if (target?.closest(SUBMIT_BTN_SELECTOR)) {
      armSubmit();
    }
  },
  true,
);

document.addEventListener(
  "keydown",
  (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      armSubmit();
    }
  },
  true,
);

const observer = new MutationObserver(() => {
  if (armed) checkForSubmissionResult();
});

observer.observe(document.documentElement, {
  childList: true,
  subtree: true,
  characterData: true,
});
