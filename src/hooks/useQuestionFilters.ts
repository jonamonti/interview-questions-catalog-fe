import { useSearchParams } from "react-router";
import type { Match, QuestionFilters } from "../api/types";

const DEFAULT_MATCH = "any";

// The filters when nothing is selected. Same shape as `filters` below, so both
// share one query (and one cache entry).
export const NO_FILTERS: QuestionFilters = {
  tags: [],
  match: DEFAULT_MATCH,
  q: "",
};

const parseMatch = (value: string | null): Match =>
  value === "all" || value === "any" ? value : DEFAULT_MATCH;

const toggleInList = (list: string[], item: string): string[] => {
  const next = list.includes(item)
    ? list.filter((el) => el !== item)
    : [...list, item];
  return next.sort();
};

const useQuestionFilters = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const tags = searchParams.get("tags")?.split(",").filter(Boolean) ?? [];
  const match = parseMatch(searchParams.get("match"));
  const q = searchParams.get("q") ?? "";

  const update = (nextTags: string[], nextMatch: Match, nextQ = q) => {
    const next = new URLSearchParams(searchParams);
    if (nextQ.trim() !== "") next.set("q", nextQ);
    else next.delete("q");
    if (nextTags.length > 0) next.set("tags", nextTags.join(","));
    else next.delete("tags");
    if (nextMatch !== DEFAULT_MATCH) next.set("match", nextMatch);
    else next.delete("match");
    // Typing in the search box replaces the history entry, so the back button
    // does not step through every search text
    setSearchParams(next, { replace: nextQ !== q });
  };

  const toggleTag = (slug: string) => update(toggleInList(tags, slug), match);
  const setMatch = (nextMatch: Match) => update(tags, nextMatch);
  const setQuery = (nextQ: string) => update(tags, match, nextQ);
  const clearFilters = () => update([], DEFAULT_MATCH, "");

  return {
    filters: {
      tags,
      match,
      q,
    },
    toggleTag,
    setMatch,
    setQuery,
    clearFilters,
  };
};

export default useQuestionFilters;
