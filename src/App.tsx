import { useEffect, useState } from "react";
import "./styles/App.css";
import CategorySelect from "./components/category/CategorySelect";
import Button from "./components/button/Button";
import Link from "./components/link/Link";
import ListSelect from "./components/list/ListSelect";
import { Category } from "./problems/__data__/Problems";
import StreakChip from "./components/streak/StreakChip";
import ThemeToggle from "./components/theme/ThemeToggle";
import { useStreak } from "./streak/useStreak";
import { SOURCE_CODE_URL } from "./links";
import { sendMessageToBackground } from "./chrome/chrome-utils";
import { NEETCODE_150_ID } from "./lists/builtin";
import {
  LAST_OPENED_KEY,
  ProblemLink,
  getUseNeetCode,
  problemFromSlug,
  problemName,
  problemUrl,
  rememberOpened,
  setUseNeetCode as saveUseNeetCode,
  slugOf,
} from "./lists/catalog";
import { DifficultyFilter } from "./lists/difficultyMap";
import { pickRandomSlug } from "./lists/pick";
import { useActiveList } from "./lists/useActiveList";
import { useLists } from "./lists/useLists";
import { MAX_NOTE_LENGTH } from "./notes/notesStore";
import { useNotes } from "./notes/useNotes";
import {
  Rating,
  applyRating,
  dueSlugs,
  queuedSlugs,
  today,
} from "./progress/records";
import { useProgress } from "./progress/useProgress";
import { useSettings } from "./settings/useSettings";
import { storageGet, storageRemove } from "./storage/storage";

const DIFFICULTY_OPTIONS: { value: DifficultyFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
];

function App() {
  const [category, setCategory] = useState<Category>(Category.ALL);
  const [difficulty, setDifficulty] = useState<DifficultyFilter>("all");
  const [useNeetCode, setUseNeetCode] = useState<boolean>(getUseNeetCode);

  const { progress, update } = useProgress();
  const { notes, setNote } = useNotes();
  const { settings } = useSettings();
  const { lists } = useLists();
  const streak = useStreak();
  const { active, setActiveId } = useActiveList(lists);
  const hasCategories = active.id === NEETCODE_150_ID;

  // Categories only exist for NeetCode 150, so drop any choice when leaving it.
  useEffect(() => setCategory(Category.ALL), [active.id]);
  const [lastOpened, setLastOpened] = useState<string | null>(null);
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState("");

  useEffect(() => {
    storageGet<string>([LAST_OPENED_KEY], "local").then((res) =>
      setLastOpened(res[LAST_OPENED_KEY] ?? null),
    );
  }, []);

  const queued = queuedSlugs(progress);
  const due = dueSlugs(progress, today());

  const finishRating = () => {
    storageRemove([LAST_OPENED_KEY], "local");
    setLastOpened(null);
    setNoteOpen(false);
    setNoteDraft("");
  };

  const handleRating = (rating: Rating) => {
    if (!lastOpened) return;
    update([lastOpened], (rec) =>
      applyRating(rec, rating, today(), settings.intervals),
    );
    if (settings.personalNotes && noteOpen) {
      setNote(lastOpened, noteDraft);
    }
    streak.record();
    finishRating();
  };

  const openProblem = (problem: ProblemLink) => {
    if (settings.activeRecall) {
      rememberOpened(problem.slug);
    }
    openUrl(problemUrl(problem, useNeetCode));
  };

  const handleToggle = (checked: boolean) => {
    setUseNeetCode(checked);
    saveUseNeetCode(checked);
  };

  const getDestinationUrl = (url: string): string => {
    if (!useNeetCode) return url;
    const slug = slugOf(url);
    return (slug && problemFromSlug(slug).neetcode) || url;
  };

  const openUrl = (url: string) => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const activeTab = tabs[0];
      if (activeTab && activeTab.id) {
        chrome.tabs.update(activeTab.id, { url });
      } else {
        chrome.tabs.create({ url });
      }
      // Reopening the popup is how the user rates the problem, so close it.
      window.close();
    });
  };

  const open150 = async () => {
    openProblem(
      problemFromSlug(
        pickRandomSlug(
          active,
          category,
          progress,
          settings.skipSolved,
          settings.difficultyFilter ? difficulty : "all",
        ),
      ),
    );
  };

  const openRevisit = () => {
    if (settings.activeRecall && due.length)
      openProblem(problemFromSlug(due[0]));
  };

  const openDashboard = () => {
    chrome.tabs.create({ url: chrome.runtime.getURL("dashboard.html") });
    window.close();
  };

  const openSourceCode = async () => {
    chrome.tabs.create({ url: SOURCE_CODE_URL });
  };

  const openDailyChallange = async () => {
    const response = await sendMessageToBackground<string>("getDailyChallenge");
    const finalUrl = getDestinationUrl(response);
    openUrl(finalUrl);
  };

  return (
    <>
      <div className="header">
        <button
          type="button"
          className="icon-button icon-button-left"
          data-testid="dashboard_link"
          aria-label="Open dashboard"
          onClick={openDashboard}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="3" width="7" height="7" />
            <rect x="14" y="3" width="7" height="7" />
            <rect x="14" y="14" width="7" height="7" />
            <rect x="3" y="14" width="7" height="7" />
          </svg>
        </button>
        <ThemeToggle className="icon-button icon-button-right" />
        <div className="logo-container">
          <svg
            className="logo-svg"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id="sc-planet-light" cx="32%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
                <stop offset="55%" stopColor="#ffffff" stopOpacity="0" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0.28" />
              </radialGradient>
            </defs>
            <circle
              cx="4.5"
              cy="5.5"
              r="0.75"
              fill="currentColor"
              opacity="0.55"
            />
            <circle
              cx="19.5"
              cy="18.5"
              r="0.65"
              fill="currentColor"
              opacity="0.45"
            />
            <g transform="rotate(-24 12 12)">
              <path
                d="M 1.5 12 A 10.5 3.6 0 0 1 22.5 12"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                opacity="0.45"
              />
            </g>
            <circle cx="12" cy="12" r="6.2" fill="currentColor" />
            <circle cx="12" cy="12" r="6.2" fill="url(#sc-planet-light)" />
            <circle cx="9.8" cy="9.7" r="1.8" fill="#ffffff" opacity="0.28" />
            <g transform="rotate(-24 12 12)">
              <path
                d="M 1.5 12 A 10.5 3.6 0 0 0 22.5 12"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <path
                d="M 2.5 12.2 A 9.5 3.2 0 0 0 21.5 12.2"
                stroke="#ffffff"
                strokeWidth="0.75"
                strokeLinecap="round"
                opacity="0.4"
              />
            </g>
          </svg>
        </div>
        <div className="title-container">
          <h1 data-testid={"title"} className="app-title">
            Spaced Complexity
          </h1>
          <div className="list-row">
            <ListSelect
              lists={lists}
              value={active.id}
              onChange={setActiveId}
            />
            <StreakChip days={streak.days} doneToday={streak.doneToday} />
          </div>
          <p className="description">
            Reinforce your skills with active recall.{" "}
            {hasCategories ? "Select a category to begin." : "Hit Go to begin."}
          </p>
        </div>
      </div>

      {settings.activeRecall && lastOpened && (
        <div className="modal-backdrop">
          <div
            className="card recall-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="recall_title"
            data-testid="recall_card"
          >
            <p id="recall_title" className="recall-title">
              How did <strong>{problemName(lastOpened)}</strong> go?
            </p>
            {settings.personalNotes &&
              (noteOpen ? (
                <input
                  type="text"
                  className="recall-note-input"
                  data-testid="recall_note_input"
                  maxLength={MAX_NOTE_LENGTH}
                  placeholder="1-line takeaway (e.g. monotonic stack; watch empty input)"
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                />
              ) : (
                <button
                  type="button"
                  className="recall-note-toggle"
                  data-testid="recall_note_toggle"
                  onClick={() => {
                    setNoteDraft(notes[lastOpened] ?? "");
                    setNoteOpen(true);
                  }}
                >
                  {notes[lastOpened] ? "Show saved note" : "+ Add 1-line note"}
                </button>
              ))}
            <div className="recall-actions">
              <Button
                id="nailed_button"
                onClick={() => handleRating("nailed")}
                variant="primary"
              >
                <span>Nailed it</span>
              </Button>
              <Button
                id="shaky_button"
                onClick={() => handleRating("shaky")}
                variant="secondary"
              >
                <span>Shaky</span>
              </Button>
              <Button
                id="missed_button"
                onClick={() => handleRating("missed")}
                variant="secondary"
              >
                <span>Missed</span>
              </Button>
            </div>
            <button
              type="button"
              className="recall-skip"
              data-testid="skip_button"
              onClick={finishRating}
            >
              Skip
            </button>
          </div>
        </div>
      )}

      <div className="card">
        {hasCategories && <CategorySelect onChange={setCategory} />}

        {settings.difficultyFilter && (
          <div
            className="difficulty-pills"
            role="group"
            aria-label="Difficulty filter"
            data-testid="difficulty_filter"
          >
            {DIFFICULTY_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                data-testid={`difficulty_${opt.value}`}
                aria-pressed={difficulty === opt.value}
                className={`difficulty-pill ${difficulty === opt.value ? "active" : ""}`}
                onClick={() => setDifficulty(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        <div className="toggle-group">
          <span className="toggle-label">Solve on NeetCode</span>
          <label className="switch">
            <input
              type="checkbox"
              data-testid="platform_toggle"
              checked={useNeetCode}
              onChange={(e) => handleToggle(e.target.checked)}
            />
            <span className="slider round"></span>
          </label>
        </div>

        <div className="divider"></div>

        <Button id="search_button" onClick={open150} variant="primary">
          <span>Go</span>
          <svg
            className="btn-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="5" y1="12" x2="19" y2="12" />
            <polyline points="12 5 19 12 12 19" />
          </svg>
        </Button>

        <Button
          id="revisit_queue_button"
          onClick={openRevisit}
          variant="secondary"
          disabled={!settings.activeRecall || due.length === 0}
        >
          <span>
            {!settings.activeRecall
              ? "Active recall off"
              : due.length > 0
                ? `Review due (${due.length})`
                : `Nothing due (${queued.length} queued)`}
          </span>
        </Button>

        <Button
          id="daily_button"
          onClick={openDailyChallange}
          variant="secondary"
        >
          <svg
            className="btn-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
          <span>Today's Daily Challenge</span>
        </Button>
      </div>

      <div className="footer">
        <Link onClick={openSourceCode}>
          <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
          </svg>
          <span>Source Code</span>
        </Link>
      </div>
    </>
  );
}

export default App;
