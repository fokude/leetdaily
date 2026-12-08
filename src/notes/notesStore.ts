import { storageGet, storageSet } from "../storage/storage";

export const NOTES_KEY = "notes";
export const MAX_NOTE_LENGTH = 140;

export type NotesMap = Record<string, string>;

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Collapses newlines/extra whitespace and enforces the 1-line length cap. */
export const sanitizeNote = (raw: string): string =>
  raw.replace(/\s+/g, " ").trim().slice(0, MAX_NOTE_LENGTH);

export const sanitizeNotes = (raw: unknown): NotesMap => {
  if (typeof raw !== "object" || raw === null) return {};
  const out: NotesMap = {};
  for (const [slug, val] of Object.entries(raw as Record<string, unknown>)) {
    if (!SLUG.test(slug) || typeof val !== "string") continue;
    const clean = sanitizeNote(val);
    if (clean) out[slug] = clean;
  }
  return out;
};

export const isNotesKey = (key: string): boolean => key === NOTES_KEY;

export const loadNotes = async (): Promise<NotesMap> => {
  const res = await storageGet<unknown>([NOTES_KEY], "local");
  return sanitizeNotes(res[NOTES_KEY]);
};

export const replaceNotes = async (notes: NotesMap): Promise<void> => {
  await storageSet({ [NOTES_KEY]: sanitizeNotes(notes) }, "local");
};

export const saveNote = async (
  slug: string,
  rawText: string,
): Promise<NotesMap> => {
  const current = await loadNotes();
  const clean = sanitizeNote(rawText);
  if (clean) {
    current[slug] = clean;
  } else {
    delete current[slug];
  }
  await storageSet({ [NOTES_KEY]: current }, "local");
  return current;
};
