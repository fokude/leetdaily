import { useEffect, useState } from "react";

interface DeleteListModalProps {
  listName: string;
  uniqueCount: number;
  sharedCount: number;
  onCancel: () => void;
  onConfirm: (options: { clearQueue: boolean; clearSolved: boolean }) => void;
}

export function DeleteListModal({
  listName,
  uniqueCount,
  sharedCount,
  onCancel,
  onConfirm,
}: DeleteListModalProps) {
  const [clearQueue, setClearQueue] = useState(false);
  const [clearSolved, setClearSolved] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onCancel]);

  const summary =
    uniqueCount > 0 && sharedCount > 0
      ? `${uniqueCount} problem${uniqueCount === 1 ? "" : "s"} ${uniqueCount === 1 ? "is" : "are"} only in ${listName} (${sharedCount} shared with other lists will be kept).`
      : uniqueCount > 0
        ? `All ${uniqueCount} problem${uniqueCount === 1 ? "" : "s"} ${uniqueCount === 1 ? "is" : "are"} only in ${listName}.`
        : `All ${sharedCount} problem${sharedCount === 1 ? "" : "s"} in ${listName} are shared with other lists, so their progress will be kept.`;

  return (
    <div
      className="dash-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        className="dash-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete_modal_title"
        data-testid="delete_list_modal"
      >
        <h2 id="delete_modal_title">Delete &ldquo;{listName}&rdquo;?</h2>
        <p className="muted" data-testid="delete_modal_summary">
          {summary}
        </p>
        {uniqueCount > 0 && (
          <div className="dash-modal-options">
            <label className="dash-checkbox">
              <input
                type="checkbox"
                data-testid="delete_clear_queue"
                checked={clearQueue}
                onChange={(e) => setClearQueue(e.target.checked)}
              />
              <span>Remove from revisit queue</span>
            </label>
            <label className="dash-checkbox">
              <input
                type="checkbox"
                data-testid="delete_clear_solved"
                checked={clearSolved}
                onChange={(e) => setClearSolved(e.target.checked)}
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
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className="dash-btn dash-btn-primary"
            data-testid="delete_confirm"
            onClick={() => onConfirm({ clearQueue, clearSolved })}
          >
            Delete list
          </button>
        </div>
      </div>
    </div>
  );
}
