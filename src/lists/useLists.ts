import { useCallback, useEffect, useState } from "react";
import { onStorageChange } from "../storage/storage";
import { BUILT_IN_LISTS, ProblemList } from "./builtin";
import {
  deleteCustomList,
  isListKey,
  loadCustomLists,
  replaceCustomLists,
  saveCustomList,
} from "./customStore";

export const useLists = () => {
  const [custom, setCustom] = useState<ProblemList[]>([]);

  const reload = useCallback(
    async () => setCustom(await loadCustomLists()),
    [],
  );

  useEffect(() => {
    reload();
    return onStorageChange(isListKey, reload);
  }, [reload]);

  const addList = async (name: string, slugs: string[]): Promise<string> => {
    const id = `c${Date.now().toString(36)}`;
    await saveCustomList({ id, name, slugs, builtIn: false });
    await reload();
    return id;
  };

  const updateList = async (id: string, name: string, slugs: string[]) => {
    await saveCustomList({ id, name, slugs, builtIn: false });
    await reload();
  };

  const removeList = async (id: string) => {
    await deleteCustomList(id);
    await reload();
  };

  const replaceCustom = async (lists: ProblemList[]) => {
    await replaceCustomLists(lists);
    await reload();
  };

  return {
    lists: [...BUILT_IN_LISTS, ...custom],
    custom,
    addList,
    updateList,
    removeList,
    replaceCustom,
  };
};
