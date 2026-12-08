import { useCallback, useEffect, useRef, useState } from "react";
import { onStorageChange } from "../storage/storage";
import { ProgressMap, ProgressRecord } from "./records";
import { isProgressKey, loadProgress, saveProgress } from "./store";

export type RecordUpdater = (
  rec: ProgressRecord | undefined,
  slug: string,
) => ProgressRecord | undefined;

export const useProgress = () => {
  const [progress, setProgress] = useState<ProgressMap>({});
  const [loaded, setLoaded] = useState(false);
  const ref = useRef<ProgressMap>({});

  const reload = useCallback(async () => {
    const map = await loadProgress();
    ref.current = map;
    setProgress(map);
    setLoaded(true);
  }, []);

  useEffect(() => {
    reload();
    return onStorageChange(isProgressKey, reload);
  }, [reload]);

  /** Apply an update to some slugs, return undefined from fn to delete one. */
  const update = useCallback((slugs: string[], fn: RecordUpdater) => {
    const next = { ...ref.current };
    for (const slug of slugs) {
      const rec = fn(next[slug], slug);
      if (rec) next[slug] = rec;
      else delete next[slug];
    }
    ref.current = next;
    setProgress(next);
    return saveProgress(next, slugs);
  }, []);

  /** Replace everything, e.g. when restoring a backup. */
  const replaceAll = useCallback((map: ProgressMap) => {
    const slugs = [
      ...new Set([...Object.keys(ref.current), ...Object.keys(map)]),
    ];
    ref.current = map;
    setProgress(map);
    return saveProgress(map, slugs);
  }, []);

  return { progress, loaded, update, replaceAll };
};
