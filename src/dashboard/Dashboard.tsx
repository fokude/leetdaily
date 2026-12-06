import { ChangeEvent, useState } from "react";
import { SOURCE_CODE_URL } from "../links";
import { MAX_SLUGS } from "../lists/customStore";
import { parseListInput } from "../lists/parseList";
import { useActiveList } from "../lists/useActiveList";
import { useLists } from "../lists/useLists";
import { problemFromSlug, problemName } from "../lists/catalog";
import { dueLabel, lastLabel } from "../progress/format";
import { parseBackup, serializeBackup } from "../progress/backup";
import {
  dueSlugs,
  markForRevisit,
  queuedSlugs,
  removeFromQueue,
  setSolved,
  today,
} from "../progress/records";
import { useProgress } from "../progress/useProgress";
import {
  INTERVAL_PRESETS,
  MAX_INTERVALS,
  MAX_INTERVAL_DAYS,
} from "../settings/settings";
import { useSettings } from "../settings/useSettings";
import { storageSet } from "../storage/storage";
import ThemeToggle from "../components/theme/ThemeToggle";
import { useStreak } from "../streak/useStreak";
import "./dashboard.css";

type Filter = "all" | "unsolved" | "solved" | "queued";

const LAST_OPENED_KEY = "lastOpened";

const wantsNeetCode = () => localStorage.getItem("useNeetCode") === "true";

const hrefFor = (slug: string): string => {
  const p = problemFromSlug(slug);
  return wantsNeetCode() && p.neetcode ? p.neetcode : p.leetcode;
};

// So the popup asks "how did it go?" when the user comes back to it.
const rememberOpened = (slug: string) =>
  storageSet({ [LAST_OPENED_KEY]: slug }, "local");

function ProblemLink({
  slug,
  activeRecall,
}: {
  slug: string;
  activeRecall: boolean;
}) {
  return (
    <a
      href={hrefFor(slug)}
      target="_blank"
      rel="noreferrer"
      onClick={() => {
        if (activeRecall) rememberOpened(slug);
      }}
    >
      {problemName(slug)}
    </a>
  );
}

const sameIntervals = (a: number[], b: number[]): boolean =>
  a.length === b.length && a.every((n, i) => n === b[i]);

function Dashboard() {
  const { progress, loaded, update, replaceAll } = useProgress();
  const { settings, updateSettings, replaceSettings } = useSettings();
  const streak = useStreak();
  const { lists, custom, addList, removeList, replaceCustom } = useLists();
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newInput, setNewInput] = useState("");
  const { active: list, setActiveId } = useActiveList(lists);
  const [filter, setFilter] = useState<Filter>("all");
  const [message, setMessage] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteClearQueue, setDeleteClearQueue] = useState(false);
  const [deleteClearSolved, setDeleteClearSolved] = useState(false);

  const now = today();
  const queued = queuedSlugs(progress);
  const dueCount = dueSlugs(progress, now).length;
  const solvedInList = list.slugs.filter((s) => progress[s]?.solved).length;
  const percent = Math.round((solvedInList / list.slugs.length) * 100);

  const visible = list.slugs.filter((slug) => {
    const rec = progress[slug];
    if (filter === "solved") return rec?.solved;
    if (filter === "unsolved") return !rec?.solved;
    if (filter === "queued") return (rec?.box ?? 0) > 0;
    return true;
  });

  const resetListProgress = () => {
    if (
      !window.confirm(
        `Clear solved marks for all ${list.slugs.length} problems in ${list.name}? Problems shared with other lists are cleared there too. Your revisit schedule is kept.`,
      )
    ) {
      return;
    }
    update(list.slugs, (rec) =>
      rec && rec.box > 0 ? { ...rec, solved: false } : undefined,
    );
  };

  const resetQueue = () => {
    if (!window.confirm("Empty the revisit queue? Solved marks are kept.")) {
      return;
    }
    update(queued, (rec) => (rec?.solved ? removeFromQueue(rec) : undefined));
  };

  const resetAllProgress = () => {
    if (
      !window.confirm(
        "Clear all solved marks and empty the revisit queue across every list?",
      )
    ) {
      return;
    }
    replaceAll({});
  };

  const exportBackup = () => {
    const blob = new Blob([serializeBackup(progress, custom, settings)], {
      type: "application/json",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `spaced-complexity-backup-${now}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const parsedInput = parseListInput(newInput);

  const createList = async () => {
    try {
      const id = await addList(newName.trim(), parsedInput.slugs);
      setActiveId(id);
      setCreating(false);
      setMessage(`Created ${newName.trim()}.`);
      setNewName("");
      setNewInput("");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not save list.");
    }
  };

  const otherSlugs = new Set(
    lists.filter((l) => l.id !== list.id).flatMap((l) => l.slugs),
  );
  const uniqueSlugs = list.slugs.filter((s) => !otherSlugs.has(s));
  const sharedCount = list.slugs.length - uniqueSlugs.length;

  const openDeleteModal = () => {
    setDeleteClearQueue(false);
    setDeleteClearSolved(false);
    setDeleting(true);
  };

  const confirmDeleteList = async () => {
    if (uniqueSlugs.length > 0 && (deleteClearQueue || deleteClearSolved)) {
      await update(uniqueSlugs, (rec) => {
        if (!rec) return undefined;
        let next = rec;
        if (deleteClearQueue) next = removeFromQueue(next);
        if (deleteClearSolved) next = { ...next, solved: false };
        return next.solved || next.box > 0 ? next : undefined;
      });
    }
    await removeList(list.id);
    setDeleting(false);
    setActiveId(lists[0].id);
  };

  const setIntervalDay = (index: number, raw: string) => {
    const num = Number.parseInt(raw, 10);
    if (!Number.isInteger(num) || num < 1 || num > MAX_INTERVAL_DAYS) return;
    const next = [...settings.intervals];
    next[index] = num;
    updateSettings({ intervals: next });
  };

  const addIntervalStep = () => {
    if (settings.intervals.length >= MAX_INTERVALS) return;
    const last = settings.intervals[settings.intervals.length - 1] ?? 1;
    const nextDay = Math.min(MAX_INTERVAL_DAYS, last * 2);
    updateSettings({ intervals: [...settings.intervals, nextDay] });
  };

  const removeIntervalStep = (index: number) => {
    if (settings.intervals.length <= 1) return;
    updateSettings({
      intervals: settings.intervals.filter((_, i) => i !== index),
    });
  };

  const importBackup = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const imported = parseBackup(await file.text());
      if (!window.confirm("Replace all current progress with this backup?")) {
        return;
      }
      await replaceAll(imported.progress);
      await replaceCustom(imported.lists);
      if (imported.settings) await replaceSettings(imported.settings);
      setMessage(
        `Imported ${Object.keys(imported.progress).length} problems and ${imported.lists.length} custom lists.`,
      );
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Import failed.");
    }
  };

  return (
    <div className="dash">
      <header className="dash-header">
        <div>
          <h1>Spaced Complexity</h1>
          <p className="muted">
            {streak.days > 0 &&
              `${streak.days} day streak (best ${streak.best}), `}
            {queued.length} in revisit queue, {dueCount} due today
          </p>
        </div>
        <div className="dash-actions">
          <button className="dash-btn" onClick={exportBackup}>
            Export
          </button>
          <label className="dash-btn">
            Import
            <input
              type="file"
              accept="application/json"
              hidden
              data-testid="import_input"
              onChange={importBackup}
            />
          </label>
          <ThemeToggle className="dash-btn dash-icon-btn" />
        </div>
      </header>

      {message && <p className="dash-message">{message}</p>}

      <nav className="dash-tabs">
        {lists.map((l) => (
          <button
            key={l.id}
            data-testid={`tab_${l.id}`}
            className={`dash-tab ${l.id === list.id ? "active" : ""}`}
            onClick={() => setActiveId(l.id)}
          >
            {l.name}
          </button>
        ))}
        <button
          className="dash-tab"
          data-testid="new_list_button"
          onClick={() => setCreating(!creating)}
        >
          + New list
        </button>
      </nav>

      {creating && (
        <section className="dash-card dash-form">
          <h2>New list</h2>
          <input
            className="dash-input"
            placeholder="List name"
            data-testid="list_name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <textarea
            className="dash-input"
            rows={6}
            placeholder="Paste LeetCode URLs or slugs, one per line"
            data-testid="list_input"
            value={newInput}
            onChange={(e) => setNewInput(e.target.value)}
          />
          <p className="muted" data-testid="list_preview">
            {parsedInput.slugs.length} problems found
            {parsedInput.skipped.length > 0 &&
              `, ${parsedInput.skipped.length} skipped (${parsedInput.skipped
                .slice(0, 3)
                .join(", ")}${parsedInput.skipped.length > 3 ? ", ..." : ""})`}
            . Max {MAX_SLUGS} per list.
          </p>
          <button
            className="dash-btn"
            data-testid="create_list_button"
            disabled={
              !newName.trim() ||
              parsedInput.slugs.length === 0 ||
              parsedInput.slugs.length > MAX_SLUGS
            }
            onClick={createList}
          >
            Create list
          </button>
        </section>
      )}

      <section className="dash-card">
        <div className="dash-progress-row">
          <strong data-testid="list_progress">
            {solvedInList} / {list.slugs.length} solved
          </strong>
          <select
            className="dash-select"
            value={filter}
            data-testid="filter_select"
            onChange={(e) => setFilter(e.target.value as Filter)}
          >
            <option value="all">All</option>
            <option value="unsolved">Unsolved</option>
            <option value="solved">Solved</option>
            <option value="queued">In revisit queue</option>
          </select>
        </div>
        <div className="dash-bar">
          <div className="dash-bar-fill" style={{ width: `${percent}%` }} />
        </div>

        {!loaded ? (
          <p className="muted">Loading...</p>
        ) : (
          <table className="dash-table">
            <thead>
              <tr>
                <th>Solved</th>
                <th>Problem</th>
                <th>Last attempt</th>
                <th>Revisit</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((slug) => {
                const rec = progress[slug];
                const inQueue = (rec?.box ?? 0) > 0;
                return (
                  <tr
                    key={slug}
                    data-testid={`row_${slug}`}
                    className={`${rec?.solved ? "solved" : ""} ${inQueue ? "queued" : ""}`}
                  >
                    <td>
                      <input
                        type="checkbox"
                        aria-label={`Mark ${problemName(slug)} solved`}
                        data-testid={`solved_${slug}`}
                        checked={rec?.solved ?? false}
                        onChange={(e) =>
                          update([slug], (r) => setSolved(r, e.target.checked))
                        }
                      />
                    </td>
                    <td>
                      <ProblemLink
                        slug={slug}
                        activeRecall={settings.activeRecall}
                      />
                    </td>
                    <td className="muted">{lastLabel(rec)}</td>
                    <td>
                      <button
                        className="dash-link"
                        data-testid={`queue_${slug}`}
                        disabled={!settings.activeRecall}
                        onClick={() =>
                          update([slug], (r) =>
                            inQueue && r
                              ? removeFromQueue(r)
                              : markForRevisit(r, now, settings.intervals),
                          )
                        }
                      >
                        {inQueue ? dueLabel(rec, now) + " (remove)" : "Add"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>

      <section
        className={`dash-card ${settings.activeRecall ? "" : "dash-card-disabled"}`}
        data-testid="revisit_section"
      >
        <h2>Revisit queue</h2>
        {!settings.activeRecall && (
          <p className="muted" data-testid="recall_paused_notice">
            Active recall is off. Your queue is paused and will resume when you
            turn it back on in Settings.
          </p>
        )}
        {queued.length === 0 ? (
          <p className="muted">
            Nothing queued. Mark problems as shaky or missed from the popup.
          </p>
        ) : (
          <table className="dash-table" data-testid="queue_table">
            <thead>
              <tr>
                <th>Problem</th>
                <th>Last attempt</th>
                <th>Due</th>
                <th>Progress</th>
              </tr>
            </thead>
            <tbody>
              {queued.map((slug) => (
                <tr
                  key={slug}
                  className={progress[slug].due <= now ? "queued" : ""}
                >
                  <td>
                    <ProblemLink
                      slug={slug}
                      activeRecall={settings.activeRecall}
                    />
                  </td>
                  <td className="muted">{lastLabel(progress[slug])}</td>
                  <td>{dueLabel(progress[slug], now)}</td>
                  <td className="muted">
                    {Math.min(progress[slug].box, settings.intervals.length)} /{" "}
                    {settings.intervals.length}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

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
              onChange={(e) =>
                updateSettings({ activeRecall: e.target.checked })
              }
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
                onClick={() =>
                  updateSettings({ intervals: [...preset.intervals] })
                }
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

      <section className="dash-card dash-danger">
        <h2>Reset</h2>
        <div className="dash-actions">
          <button
            className="dash-btn"
            data-testid="reset_list"
            onClick={resetListProgress}
          >
            Reset {list.name} progress
          </button>
          <button
            className="dash-btn"
            data-testid="reset_queue"
            onClick={resetQueue}
          >
            Reset revisit queue
          </button>
          <button
            className="dash-btn"
            data-testid="reset_all"
            onClick={resetAllProgress}
          >
            Reset all progress
          </button>
          {!list.builtIn && (
            <button
              className="dash-btn"
              data-testid="delete_list"
              onClick={openDeleteModal}
            >
              Delete {list.name}
            </button>
          )}
        </div>
      </section>

      {deleting && (
        <div className="dash-modal-backdrop">
          <div
            className="dash-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete_modal_title"
            data-testid="delete_list_modal"
          >
            <h2 id="delete_modal_title">Delete &ldquo;{list.name}&rdquo;?</h2>
            <p className="muted" data-testid="delete_modal_summary">
              {uniqueSlugs.length > 0 && sharedCount > 0
                ? `${uniqueSlugs.length} problem${uniqueSlugs.length === 1 ? "" : "s"} ${uniqueSlugs.length === 1 ? "is" : "are"} only in ${list.name} (${sharedCount} shared with other lists will be kept).`
                : uniqueSlugs.length > 0
                  ? `All ${uniqueSlugs.length} problem${uniqueSlugs.length === 1 ? "" : "s"} ${uniqueSlugs.length === 1 ? "is" : "are"} only in ${list.name}.`
                  : `All ${sharedCount} problem${sharedCount === 1 ? "" : "s"} in ${list.name} are shared with other lists, so their progress will be kept.`}
            </p>
            {uniqueSlugs.length > 0 && (
              <div className="dash-modal-options">
                <label className="dash-checkbox">
                  <input
                    type="checkbox"
                    data-testid="delete_clear_queue"
                    checked={deleteClearQueue}
                    onChange={(e) => setDeleteClearQueue(e.target.checked)}
                  />
                  <span>Remove from revisit queue</span>
                </label>
                <label className="dash-checkbox">
                  <input
                    type="checkbox"
                    data-testid="delete_clear_solved"
                    checked={deleteClearSolved}
                    onChange={(e) => setDeleteClearSolved(e.target.checked)}
                  />
                  <span>Clear solved marks</span>
                </label>
              </div>
            )}
            <div className="dash-modal-actions">
              <button
                type="button"
                className="dash-btn"
                data-testid="delete_cancel"
                onClick={() => setDeleting(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="dash-btn dash-btn-primary"
                data-testid="delete_confirm"
                onClick={confirmDeleteList}
              >
                Delete list
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="dash-footer">
        <a href={SOURCE_CODE_URL} target="_blank" rel="noreferrer">
          Source code
        </a>
      </footer>
    </div>
  );
}

export default Dashboard;
