import { useCallback, useEffect, useRef, useState } from "react";
import { onStorageChange } from "../storage/storage";
import {
  NotesMap,
  isNotesKey,
  loadNotes,
  replaceNotes,
  sanitizeNote,
} from "./notesStore";

export const useNotes = () => {
  const [notes, setNotes] = useState<NotesMap>({});
  const ref = useRef<NotesMap>({});

  const reload = useCallback(async () => {
    const map = await loadNotes();
    ref.current = map;
    setNotes(map);
  }, []);

  useEffect(() => {
    reload();
    return onStorageChange(isNotesKey, reload, "local");
  }, [reload]);

  const setNote = useCallback((slug: string, rawText: string) => {
    const next = { ...ref.current };
    const clean = sanitizeNote(rawText);
    if (clean) next[slug] = clean;
    else delete next[slug];
    ref.current = next;
    setNotes(next);
    return replaceNotes(next);
  }, []);

  const replaceAllNotes = useCallback((map: NotesMap) => {
    ref.current = map;
    setNotes(map);
    return replaceNotes(map);
  }, []);

  return { notes, setNote, replaceAllNotes };
};
