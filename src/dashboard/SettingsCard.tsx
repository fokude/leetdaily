import {
  INTERVAL_PRESETS,
  MAX_INTERVALS,
  MAX_INTERVAL_DAYS,
  Settings,
} from "../settings/settings";

interface SettingsCardProps {
  settings: Settings;
  onUpdate: (patch: Partial<Settings>) => void;
}

const sameIntervals = (a: number[], b: number[]): boolean =>
  a.length === b.length && a.every((n, i) => n === b[i]);

export function SettingsCard({ settings, onUpdate }: SettingsCardProps) {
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

  return (
    <section className="dash-card dash-settings" data-testid="settings_card">
      <h2>Settings</h2>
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
        className={`dash-schedule ${settings.activeRecall ? "" : "dash-card-disabled"}`}
      >
        <div>
          <p className="dash-setting-title">Review schedule</p>
          <p className="muted" data-testid="schedule_summary">
            {settings.intervals.length} review
            {settings.intervals.length === 1 ? "" : "s"} to clear from the queue
            (days between reviews).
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
            <div className="dash-interval-chip" key={index}>
              <span className="muted">#{index + 1}</span>
              <input
                type="number"
                min={1}
                max={MAX_INTERVAL_DAYS}
                aria-label={`Review ${index + 1} interval in days`}
                data-testid={`interval_${index}`}
                className="dash-interval-input"
                value={days}
                disabled={!settings.activeRecall}
                onChange={(e) => setIntervalDay(index, e.target.value)}
              />
              <span className="muted">d</span>
              <button
                type="button"
                className="dash-interval-remove"
                aria-label={`Remove review ${index + 1}`}
                data-testid={`remove_interval_${index}`}
                disabled={
                  !settings.activeRecall || settings.intervals.length <= 1
                }
                onClick={() => removeIntervalStep(index)}
              >
                ×
              </button>
            </div>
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
            + Add review
          </button>
        </div>
      </div>
    </section>
  );
}
