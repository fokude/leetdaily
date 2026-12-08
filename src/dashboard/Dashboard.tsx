import { ChangeEvent, useState } from "react";
import { sendMessageToBackground } from "../chrome/chrome-utils";
import ThemeToggle from "../components/theme/ThemeToggle";
import { SyncedSolvedResult } from "../leetcode/LeetcodeEndpoint";
import { SOURCE_CODE_URL } from "../links";
import { problemName } from "../lists/catalog";
import {
  Difficulty,
  DifficultyFilter,
  difficultyOf,
} from "../lists/difficultyMap";
import { useActiveList } from "../lists/useActiveList";
import { useLists } from "../lists/useLists";
import { MAX_NOTE_LENGTH } from "../notes/notesStore";
import { useNotes } from "../notes/useNotes";
import { parseBackup, serializeBackup } from "../progress/backup";
import { dueLabel, lastLabel } from "../progress/format";
import {
  dueSlugs,
  markForRevisit,
  mergeSyncedAttempt,
  queuedSlugs,
  removeFromQueue,
  setSolved,
  today,
} from "../progress/records";
import { useProgress } from "../progress/useProgress";
import { useSettings } from "../settings/useSettings";
import { useStreak } from "../streak/useStreak";
import { DeleteListModal } from "./DeleteListModal";
import { EditListModal } from "./EditListModal";
import { NewListForm } from "./NewListForm";
import { ProblemLink } from "./ProblemLink";
import { RevisitQueue } from "./RevisitQueue";
import { SettingsCard } from "./SettingsCard";
import "./dashboard.css";

type Filter = "all" | "unsolved" | "solved" | "queued";

const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
};

function Dashboard() {
  const { progress, loaded, update, replaceAll } = useProgress();
  const { notes, setNote, replaceAllNotes } = useNotes();
  const { settings, updateSettings, replaceSettings } = useSettings();
  const streak = useStreak();
  const { lists, custom, addList, updateList, removeList, replaceCustom } =
    useLists();
  const { active: list, setActiveId } = useActiveList(lists);
  const [creating, setCreating] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [difficulty, setDifficulty] = useState<DifficultyFilter>("all");
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editingNoteSlug, setEditingNoteSlug] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");

  const now = today();
  const queued = queuedSlugs(progress);
  const dueCount = dueSlugs(progress, now).length;
  const solvedInList = list.slugs.filter((s) => progress[s]?.solved).length;
  const percent = Math.round((solvedInList / list.slugs.length) * 100);

  const activeDifficulty = settings.difficultyFilter ? difficulty : "all";

  const visible = list.slugs.filter((slug) => {
    const rec = progress[slug];
    if (filter === "solved" && !rec?.solved) return false;
    if (filter === "unsolved" && rec?.solved) return false;
    if (filter === "queued" && (rec?.box ?? 0) === 0) return false;
    if (activeDifficulty !== "all" && difficultyOf(slug) !== activeDifficulty) {
      return false;
    }
    return true;
  });

  const otherSlugs = new Set(
    lists.filter((l) => l.id !== list.id).flatMap((l) => l.slugs),
  );
  const uniqueSlugs = list.slugs.filter((s) => !otherSlugs.has(s));
  const sharedCount = list.slugs.length - uniqueSlugs.length;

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
    const blob = new Blob(
      [serializeBackup(progress, custom, settings, notes)],
      {
        type: "application/json",
      },
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `spaced-complexity-backup-${now}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const createList = async (name: string, slugs: string[]) => {
    try {
      const id = await addList(name, slugs);
      setActiveId(id);
      setCreating(false);
      setMessage(`Created ${name}.`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not save list.");
    }
  };

  const saveEditedList = async (name: string, slugs: string[]) => {
    try {
      await updateList(list.id, name, slugs);
      setEditing(false);
      setMessage(`Saved ${name}.`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not save list.");
    }
  };

  const confirmDeleteList = async ({
    clearQueue,
    clearSolved,
  }: {
    clearQueue: boolean;
    clearSolved: boolean;
  }) => {
    if (uniqueSlugs.length > 0 && (clearQueue || clearSolved)) {
      await update(uniqueSlugs, (rec) => {
        if (!rec) return undefined;
        let next = rec;
        if (clearQueue) next = removeFromQueue(next);
        if (clearSolved) next = { ...next, solved: false };
        return next.solved || next.box > 0 ? next : undefined;
      });
    }
    await removeList(list.id);
    setDeleting(false);
    setEditing(false);
    setActiveId(lists[0].id);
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
      if (imported.notes) await replaceAllNotes(imported.notes);
      setMessage(
        `Imported ${Object.keys(imported.progress).length} problems and ${imported.lists.length} custom lists.`,
      );
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Import failed.");
    }
  };

  const syncLeetCodeSolved = async (): Promise<string> => {
    if (typeof chrome === "undefined" || !chrome.runtime?.sendMessage) {
      return "LeetCode sync is only available in the installed extension.";
    }
    const res =
      await sendMessageToBackground<SyncedSolvedResult>("syncLeetcodeSolved");
    if (!res?.ok) {
      return res?.error ?? "Could not reach LeetCode. Try again in a moment.";
    }
    if (!res.signedIn) {
      return "Sign in to leetcode.com in this browser first, then try again.";
    }
    const allListSlugs = new Set(lists.flatMap((l) => l.slugs));
    const solvedSet = new Set(
      res.solvedSlugs.filter((s) => allListSlugs.has(s)),
    );
    const lastAttempted = res.lastAttempted ?? {};
    const toUpdate = new Set<string>();
    let newlySolved = 0;

    for (const slug of solvedSet) {
      if (!progress[slug]?.solved) {
        newlySolved += 1;
        toUpdate.add(slug);
      }
    }
    for (const [slug, day] of Object.entries(lastAttempted)) {
      if (allListSlugs.has(slug) && day > (progress[slug]?.last ?? 0)) {
        toUpdate.add(slug);
      }
    }

    if (toUpdate.size > 0) {
      await update([...toUpdate], (rec, slug) =>
        mergeSyncedAttempt(rec, solvedSet.has(slug), lastAttempted[slug]),
      );
    }
    const who = res.username ? ` for @${res.username}` : "";
    if (newlySolved === 0 && toUpdate.size === 0) {
      return `All ${solvedSet.size} solved problems across your lists are already up to date${who}.`;
    }
    if (newlySolved === 0) {
      return `Updated last-attempt dates for ${toUpdate.size} problem${toUpdate.size === 1 ? "" : "s"}${who}.`;
    }
    return `Synced ${newlySolved} newly solved problem${newlySolved === 1 ? "" : "s"}${who} (${solvedSet.size} total across your lists).`;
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
          <button
            type="button"
            className="dash-btn dash-icon-btn"
            aria-label="Settings"
            data-testid="settings_button"
            onClick={() => setSettingsOpen(true)}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
          </button>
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

      {creating && <NewListForm onCreate={createList} />}

      <section className="dash-card">
        <div className="dash-progress-row">
          <strong data-testid="list_progress">
            {solvedInList} / {list.slugs.length} solved
          </strong>
          <div className="dash-actions">
            {!list.builtIn && (
              <button
                type="button"
                className="dash-btn"
                data-testid="edit_list_button"
                onClick={() => setEditing(true)}
              >
                Edit
              </button>
            )}
            {settings.difficultyFilter && (
              <select
                className="dash-select"
                aria-label="Filter by difficulty"
                value={difficulty}
                data-testid="difficulty_select"
                onChange={(e) =>
                  setDifficulty(e.target.value as DifficultyFilter)
                }
              >
                <option value="all">All difficulties</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            )}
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
        </div>
        <div className="dash-bar">
          <div className="dash-bar-fill" style={{ width: `${percent}%` }} />
        </div>

        {!loaded ? (
          <p className="muted">Loading...</p>
        ) : (
          <div className="dash-table-wrap">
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
                            update([slug], (r) =>
                              setSolved(r, e.target.checked),
                            )
                          }
                        />
                      </td>
                      <td>
                        <ProblemLink
                          slug={slug}
                          activeRecall={settings.activeRecall}
                        />
                        {settings.difficultyFilter &&
                          (() => {
                            const diff = difficultyOf(slug);
                            return diff ? (
                              <span
                                className={`dash-diff dash-diff-${diff}`}
                                data-testid={`diff_${slug}`}
                              >
                                {DIFFICULTY_LABEL[diff]}
                              </span>
                            ) : null;
                          })()}
                        {settings.personalNotes && (
                          <>
                            <button
                              type="button"
                              className="dash-note-trigger"
                              data-testid={`note_toggle_${slug}`}
                              onClick={() => {
                                if (editingNoteSlug === slug) {
                                  setEditingNoteSlug(null);
                                } else {
                                  setNoteDraft(notes[slug] ?? "");
                                  setEditingNoteSlug(slug);
                                }
                              }}
                            >
                              {editingNoteSlug === slug
                                ? "Close"
                                : notes[slug]
                                  ? "Note"
                                  : "+ Note"}
                            </button>
                            {editingNoteSlug === slug && (
                              <div className="dash-note-editor">
                                <input
                                  type="text"
                                  className="dash-input dash-note-input"
                                  data-testid={`note_input_${slug}`}
                                  maxLength={MAX_NOTE_LENGTH}
                                  placeholder="1-line takeaway (empty clears note)..."
                                  value={noteDraft}
                                  autoFocus
                                  onChange={(e) => setNoteDraft(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      setNote(slug, noteDraft);
                                      setEditingNoteSlug(null);
                                    } else if (e.key === "Escape") {
                                      setEditingNoteSlug(null);
                                    }
                                  }}
                                />
                                <button
                                  type="button"
                                  className="dash-btn dash-note-save"
                                  data-testid={`note_save_${slug}`}
                                  onClick={() => {
                                    setNote(slug, noteDraft);
                                    setEditingNoteSlug(null);
                                  }}
                                >
                                  Save
                                </button>
                              </div>
                            )}
                          </>
                        )}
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
          </div>
        )}
      </section>

      <RevisitQueue
        queued={queued}
        progress={progress}
        now={now}
        activeRecall={settings.activeRecall}
        totalReviews={settings.intervals.length}
        personalNotes={settings.personalNotes}
        notes={notes}
      />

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
              onClick={() => setDeleting(true)}
            >
              Delete {list.name}
            </button>
          )}
        </div>
      </section>

      {settingsOpen && (
        <SettingsCard
          settings={settings}
          onUpdate={updateSettings}
          onSyncLeetCode={syncLeetCodeSolved}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {editing && !list.builtIn && (
        <EditListModal
          list={list}
          suspended={deleting}
          onCancel={() => setEditing(false)}
          onDelete={() => setDeleting(true)}
          onSave={saveEditedList}
        />
      )}

      {deleting && (
        <DeleteListModal
          listName={list.name}
          uniqueCount={uniqueSlugs.length}
          sharedCount={sharedCount}
          onCancel={() => setDeleting(false)}
          onConfirm={confirmDeleteList}
        />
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
