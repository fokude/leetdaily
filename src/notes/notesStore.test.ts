import { beforeEach, describe, expect, test } from "vitest";
import {
  MAX_NOTE_LENGTH,
  loadNotes,
  replaceNotes,
  sanitizeNote,
  saveNote,
} from "./notesStore";

describe("notesStore", () => {
  beforeEach(() => localStorage.clear());

  test("sanitizeNote collapses whitespace and enforces max length", () => {
    expect(sanitizeNote("  use\n  monotonic   stack  ")).toBe(
      "use monotonic stack",
    );
    expect(sanitizeNote("a".repeat(200))).toHaveLength(MAX_NOTE_LENGTH);
  });

  test("saveNote creates, updates, and deletes notes", async () => {
    await saveNote("two-sum", "hash map complement lookup");
    expect(await loadNotes()).toEqual({
      "two-sum": "hash map complement lookup",
    });

    await saveNote("two-sum", "   ");
    expect(await loadNotes()).toEqual({});
  });

  test("replaceNotes sanitizes invalid slugs and empty notes", async () => {
    await replaceNotes({
      "two-sum": "hash map",
      "Bad Slug": "ignored",
      "lru-cache": "   ",
    });
    expect(await loadNotes()).toEqual({ "two-sum": "hash map" });
  });
});
