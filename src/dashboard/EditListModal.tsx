import { useEffect, useState } from "react";
import { ProblemList } from "../lists/builtin";
import { MAX_SLUGS } from "../lists/customStore";
import { parseListInput } from "../lists/parseList";

interface EditListModalProps {
  list: ProblemList;
  suspended?: boolean;
  onCancel: () => void;
  onDelete: () => void;
  onSave: (name: string, slugs: string[]) => Promise<void>;
}

export function EditListModal({
  list,
  suspended = false,
  onCancel,
  onDelete,
  onSave,
}: EditListModalProps) {
  const [name, setName] = useState(list.name);
  const [input, setInput] = useState(list.slugs.join("\n"));

  useEffect(() => {
    if (suspended) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [suspended, onCancel]);

  const parsed = parseListInput(input);
  const original = new Set(list.slugs);
  const next = new Set(parsed.slugs);
  const added = parsed.slugs.filter((s) => !original.has(s)).length;
  const removed = list.slugs.filter((s) => !next.has(s)).length;

  const diffParts: string[] = [];
  if (added > 0) diffParts.push(`+${added} added`);
  if (removed > 0) diffParts.push(`${removed} removed`);

  const canSave =
    Boolean(name.trim()) &&
    parsed.slugs.length > 0 &&
    parsed.slugs.length <= MAX_SLUGS;

  const handleSave = async () => {
    if (!canSave) return;
    await onSave(name.trim(), parsed.slugs);
  };

  return (
    <div
      className="dash-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        className="dash-modal dash-modal-wide dash-form"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit_list_title"
        data-testid="edit_list_modal"
      >
        <div className="dash-modal-header">
          <h2 id="edit_list_title">Edit list</h2>
          <button
            type="button"
            className="dash-modal-close"
            aria-label="Close edit modal"
            data-testid="edit_list_close"
            onClick={onCancel}
          >
            ×
          </button>
        </div>

        <input
          className="dash-input"
          placeholder="List name (e.g. Amazon)"
          data-testid="edit_list_name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <textarea
          className="dash-input"
          rows={8}
          placeholder={
            "Paste LeetCode URLs or slugs, one per line (e.g. Amazon tagged):\nhttps://leetcode.com/problems/lru-cache/\nhttps://leetcode.com/problems/number-of-islands/\nrotting-oranges\nreorganize-string\n..."
          }
          data-testid="edit_list_input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <p className="muted" data-testid="edit_list_preview">
          {parsed.slugs.length} problem{parsed.slugs.length === 1 ? "" : "s"}
          {diffParts.length > 0 && ` (${diffParts.join(", ")})`}
          {parsed.skipped.length > 0 &&
            `, ${parsed.skipped.length} skipped (${parsed.skipped
              .slice(0, 3)
              .join(", ")}${parsed.skipped.length > 3 ? ", ..." : ""})`}
          . Max {MAX_SLUGS} per list.
        </p>

        <div className="dash-modal-actions dash-modal-actions-split">
          <button
            type="button"
            className="dash-link dash-link-danger"
            data-testid="edit_list_delete"
            onClick={onDelete}
          >
            Delete list
          </button>
          <div className="dash-actions">
            <button
              type="button"
              className="dash-btn"
              data-testid="edit_list_cancel"
              onClick={onCancel}
            >
              Cancel
            </button>
            <button
              type="button"
              className="dash-btn dash-btn-primary"
              data-testid="edit_list_save"
              disabled={!canSave}
              onClick={handleSave}
            >
              Save changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
