import { useState } from "react";
import { MAX_SLUGS } from "../lists/customStore";
import { parseListInput } from "../lists/parseList";

interface NewListFormProps {
  onCreate: (name: string, slugs: string[]) => Promise<void>;
}

export function NewListForm({ onCreate }: NewListFormProps) {
  const [name, setName] = useState("");
  const [input, setInput] = useState("");
  const parsed = parseListInput(input);

  const handleCreate = async () => {
    await onCreate(name.trim(), parsed.slugs);
    setName("");
    setInput("");
  };

  return (
    <section className="dash-card dash-form">
      <h2>New list</h2>
      <input
        className="dash-input"
        placeholder="List name (e.g. Amazon)"
        data-testid="list_name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <textarea
        className="dash-input"
        rows={7}
        placeholder={
          "Paste LeetCode URLs or slugs, one per line (e.g. Amazon tagged):\nhttps://leetcode.com/problems/lru-cache/\nhttps://leetcode.com/problems/number-of-islands/\nrotting-oranges\nreorganize-string\n..."
        }
        data-testid="list_input"
        value={input}
        onChange={(e) => setInput(e.target.value)}
      />
      <p className="muted" data-testid="list_preview">
        {parsed.slugs.length} problems found
        {parsed.skipped.length > 0 &&
          `, ${parsed.skipped.length} skipped (${parsed.skipped
            .slice(0, 3)
            .join(", ")}${parsed.skipped.length > 3 ? ", ..." : ""})`}
        . Max {MAX_SLUGS} per list.
      </p>
      <button
        className="dash-btn"
        data-testid="create_list_button"
        disabled={
          !name.trim() ||
          parsed.slugs.length === 0 ||
          parsed.slugs.length > MAX_SLUGS
        }
        onClick={handleCreate}
      >
        Create list
      </button>
    </section>
  );
}
