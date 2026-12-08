import { useState } from "react";
import { NotesMap } from "../notes/notesStore";
import { dueLabel, lastLabel } from "../progress/format";
import { ProgressMap } from "../progress/records";
import { ProblemLink } from "./ProblemLink";

interface RevisitQueueProps {
  queued: string[];
  progress: ProgressMap;
  now: number;
  activeRecall: boolean;
  totalReviews: number;
  personalNotes?: boolean;
  notes?: NotesMap;
}

export function RevisitQueue({
  queued,
  progress,
  now,
  activeRecall,
  totalReviews,
  personalNotes = false,
  notes = {},
}: RevisitQueueProps) {
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  return (
    <section
      className={`dash-card ${activeRecall ? "" : "dash-card-disabled"}`}
      data-testid="revisit_section"
    >
      <h2>Revisit queue</h2>
      {!activeRecall && (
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
        <div className="dash-table-wrap">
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
              {queued.map((slug) => {
                const note = personalNotes ? notes[slug] : undefined;
                const isRevealed = Boolean(revealed[slug]);
                return (
                  <tr
                    key={slug}
                    className={progress[slug].due <= now ? "queued" : ""}
                  >
                    <td>
                      <ProblemLink slug={slug} activeRecall={activeRecall} />
                      {note && (
                        <button
                          type="button"
                          className="dash-note-trigger"
                          data-testid={`queue_hint_${slug}`}
                          onClick={() =>
                            setRevealed((prev) => ({
                              ...prev,
                              [slug]: !prev[slug],
                            }))
                          }
                        >
                          {isRevealed ? "Hide hint" : "Show hint"}
                        </button>
                      )}
                      {note && isRevealed && (
                        <p
                          className="dash-note-preview"
                          data-testid={`queue_note_${slug}`}
                        >
                          {note}
                        </p>
                      )}
                    </td>
                    <td className="muted">{lastLabel(progress[slug])}</td>
                    <td>{dueLabel(progress[slug], now)}</td>
                    <td className="muted">
                      {Math.min(progress[slug].box, totalReviews)} /{" "}
                      {totalReviews}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
