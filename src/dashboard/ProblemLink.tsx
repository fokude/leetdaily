import {
  getUseNeetCode,
  problemFromSlug,
  problemName,
  problemUrl,
  rememberOpened,
} from "../lists/catalog";

interface ProblemLinkProps {
  slug: string;
  activeRecall: boolean;
}

export function ProblemLink({ slug, activeRecall }: ProblemLinkProps) {
  const href = problemUrl(problemFromSlug(slug), getUseNeetCode());
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      onClick={() => {
        if (activeRecall) rememberOpened(slug);
      }}
    >
      {problemName(slug)}
    </a>
  );
}
