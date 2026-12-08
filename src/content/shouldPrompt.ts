import { SubmitPromptMode } from "../settings/settings";

export const slugFromPathname = (pathname: string): string =>
  pathname.match(/^\/problems\/([^/?#]+)/)?.[1]?.toLowerCase() ?? "";

export interface PromptCheckInput {
  slug: string;
  activeRecall: boolean;
  mode: SubmitPromptMode;
  lastOpened: string | null;
  listSlugs: ReadonlySet<string>;
}

export const shouldPromptForSlug = ({
  slug,
  activeRecall,
  mode,
  lastOpened,
  listSlugs,
}: PromptCheckInput): boolean => {
  if (!slug || !activeRecall || mode === "off") return false;
  switch (mode) {
    case "opened":
      return slug === lastOpened;
    case "lists":
      return listSlugs.has(slug);
    case "all":
      return true;
  }
};
