import { Fragment, useEffect, useState } from "react";
import {
  INTERVAL_PRESETS,
  MAX_INTERVALS,
  MAX_INTERVAL_DAYS,
  Settings,
  SubmitPromptMode,
} from "../settings/settings";
import { PALETTES } from "../theme/theme";
import { useTheme } from "../theme/useTheme";

interface SettingsCardProps {
  settings: Settings;
  onUpdate: (patch: Partial<Settings>) => void;
  onSyncLeetCode: () => Promise<string>;
  onClose: () => void;
}

const sameIntervals = (a: number[], b: number[]): boolean =>
  a.length === b.length && a.every((n, i) => n === b[i]);

export function SettingsCard({
  settings,
  onUpdate,
  onSyncLeetCode,
  onClose,
}: SettingsCardProps) {
  const { palette, mode, setPalette, setMode } = useTheme();
  const [syncing, setSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState("");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const setIntervalDay = (index: number, raw: string) => {
    const num = Number.parseInt(raw, 10);
    if (!Number.isInteger(num) || num < 1 || num > MAX_INTERVAL_DAYS) return;
    const next = [...settings.intervals];
    next[index] = num;
    onUpdate({ intervals: next });
  };

  const addIntervalStep = () => {
    if (settings.intervals.length >= MAX_INTERVALS) return;
    const last = settings.intervals[settings.intervals.length - 1] ?? 1;
    const nextDay = Math.min(MAX_INTERVAL_DAYS, last * 2);
    onUpdate({ intervals: [...settings.intervals, nextDay] });
  };

  const removeIntervalStep = (index: number) => {
    if (settings.intervals.length <= 1) return;
    onUpdate({
      intervals: settings.intervals.filter((_, i) => i !== index),
    });
  };

  const handleSync = async () => {
    setSyncing(true);
    setSyncStatus("");
    try {
      setSyncStatus(await onSyncLeetCode());
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div
      className="dash-modal-backdrop"
      data-testid="settings_backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="dash-modal dash-modal-wide dash-settings"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings_modal_title"
        data-testid="settings_card"
      >
        <div className="dash-modal-header">
          <h2 id="settings_modal_title">Settings</h2>
          <button
            type="button"
            className="dash-modal-close"
            aria-label="Close settings"
            data-testid="settings_close"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className="dash-theme-section">
          <div className="dash-setting-row">
            <div>
              <p className="dash-setting-title">Theme</p>
              <p className="muted">
                Every palette has a paired light and dark mode.
              </p>
            </div>
            <div
              className="dash-mode-toggle"
              role="group"
              aria-label="Appearance mode"
            >
              <button
                type="button"
                data-testid="mode_light"
                aria-pressed={mode === "light"}
                className={`dash-mode-btn ${mode === "light" ? "active" : ""}`}
                onClick={() => setMode("light")}
              >
                Light
              </button>
              <button
                type="button"
                data-testid="mode_dark"
                aria-pressed={mode === "dark"}
                className={`dash-mode-btn ${mode === "dark" ? "active" : ""}`}
                onClick={() => setMode("dark")}
              >
                Dark
              </button>
            </div>
          </div>
          <div className="dash-themes">
            {PALETTES.map((p) => {
              const active = palette.id === p.id;
              const variant = p[mode];
              return (
                <button
                  key={p.id}
                  type="button"
                  data-testid={`palette_${p.id}`}
                  aria-pressed={active}
                  className={`dash-theme-pill ${active ? "active" : ""}`}
                  onClick={() => setPalette(p.id)}
                >
                  <span
                    className="dash-theme-swatch"
                    style={{
                      background: `linear-gradient(135deg, ${variant.bg} 50%, ${variant.accent} 50%)`,
                    }}
                    aria-hidden="true"
                  />
                  <span>{p.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="dash-setting-row">
          <div>
            <p className="dash-setting-title">Skip solved problems</p>
            <p className="muted">
              Prefer unsolved problems when clicking Go. Falls back to all
              problems once a list is complete.
            </p>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              data-testid="skip_solved_toggle"
              checked={settings.skipSolved}
              onChange={(e) => onUpdate({ skipSolved: e.target.checked })}
            />
            <span className="slider round"></span>
          </label>
        </div>

        <div className="dash-setting-row">
          <div>
            <p className="dash-setting-title">Difficulty filter</p>
            <p className="muted">
              Show Easy / Medium / Hard filters in the popup and dashboard.
            </p>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              data-testid="difficulty_filter_toggle"
              checked={settings.difficultyFilter}
              onChange={(e) => onUpdate({ difficultyFilter: e.target.checked })}
            />
            <span className="slider round"></span>
          </label>
        </div>

        <div className="dash-setting-row">
          <div>
            <p className="dash-setting-title">Personal notes</p>
            <p className="muted">
              Jot a 1-line takeaway per problem when rating or in the dashboard
              (hidden behind a click-to-reveal hint on review).
            </p>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              data-testid="personal_notes_toggle"
              checked={settings.personalNotes}
              onChange={(e) => onUpdate({ personalNotes: e.target.checked })}
            />
            <span className="slider round"></span>
          </label>
        </div>

        <div className="dash-setting-row">
          <div>
            <p className="dash-setting-title">Active recall</p>
            <p className="muted">
              Ask for ratings in the popup and schedule missed or shaky problems
              for review. Turning this off pauses your queue without wiping it.
            </p>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              data-testid="active_recall_toggle"
              checked={settings.activeRecall}
              onChange={(e) => onUpdate({ activeRecall: e.target.checked })}
            />
            <span className="slider round"></span>
          </label>
        </div>

        <div
          className={`dash-setting-row ${settings.activeRecall ? "" : "dash-card-disabled"}`}
        >
          <div>
            <p className="dash-setting-title">Prompt after submit</p>
            <p className="muted">
              Show a rating toast on LeetCode after submitting a solution.
            </p>
          </div>
          <select
            className="dash-select"
            data-testid="submit_prompt_select"
            aria-label="Prompt after submit"
            disabled={!settings.activeRecall}
            value={settings.submitPrompt}
            onChange={(e) =>
              onUpdate({ submitPrompt: e.target.value as SubmitPromptMode })
            }
          >
            <option value="opened">Opened via extension</option>
            <option value="lists">In any of my lists</option>
            <option value="all">All LeetCode problems</option>
            <option value="off">Off</option>
          </select>
        </div>

        <div
          className={`dash-schedule ${settings.activeRecall ? "" : "dash-card-disabled"}`}
        >
          <div>
            <p className="dash-setting-title">Review schedule</p>
            <p className="muted" data-testid="schedule_summary">
              {settings.intervals.length} review stage
              {settings.intervals.length === 1 ? "" : "s"} to clear from the
              queue (days between reviews).
            </p>
          </div>
          <div className="dash-presets">
            {INTERVAL_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                data-testid={`preset_${preset.id}`}
                className={`dash-tab ${
                  sameIntervals(settings.intervals, preset.intervals)
                    ? "active"
                    : ""
                }`}
                disabled={!settings.activeRecall}
                onClick={() => onUpdate({ intervals: [...preset.intervals] })}
              >
                {preset.label} ({preset.intervals.join(", ")})
              </button>
            ))}
          </div>
          <div className="dash-intervals">
            {settings.intervals.map((days, index) => (
              <Fragment key={index}>
                {index > 0 && (
                  <span className="dash-interval-arrow" aria-hidden="true">
                    →
                  </span>
                )}
                <div className="dash-interval-chip">
                  <input
                    type="number"
                    min={1}
                    max={MAX_INTERVAL_DAYS}
                    aria-label={`Review stage ${index + 1} interval in days`}
                    data-testid={`interval_${index}`}
                    className="dash-interval-input"
                    value={days}
                    disabled={!settings.activeRecall}
                    onChange={(e) => setIntervalDay(index, e.target.value)}
                  />
                  <button
                    type="button"
                    className="dash-interval-remove"
                    aria-label={`Remove review stage ${index + 1}`}
                    data-testid={`remove_interval_${index}`}
                    disabled={
                      !settings.activeRecall || settings.intervals.length <= 1
                    }
                    onClick={() => removeIntervalStep(index)}
                  >
                    ×
                  </button>
                </div>
              </Fragment>
            ))}
            <button
              type="button"
              className="dash-btn"
              data-testid="add_interval"
              disabled={
                !settings.activeRecall ||
                settings.intervals.length >= MAX_INTERVALS
              }
              onClick={addIntervalStep}
            >
              + Add review stage
            </button>
          </div>
        </div>

        <div className="dash-setting-row">
          <div>
            <p className="dash-setting-title">Sync solved from LeetCode</p>
            <p className="muted">
              Import solved marks from your logged-in leetcode.com session
              across your lists. Your revisit schedule is kept.
            </p>
            {syncStatus && (
              <p className="muted" data-testid="sync_status">
                {syncStatus}
              </p>
            )}
          </div>
          <button
            type="button"
            className="dash-btn"
            data-testid="sync_leetcode_button"
            disabled={syncing}
            onClick={handleSync}
          >
            {syncing ? "Syncing..." : "Sync now"}
          </button>
        </div>
      </div>
    </div>
  );
}
