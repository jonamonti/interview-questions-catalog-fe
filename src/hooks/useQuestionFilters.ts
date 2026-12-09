import { useSearchParams } from "react-router";
import type { Difficulty, Match, QuestionFilters } from "../api/types";
import { trackEvent } from "../analytics/analytics";

const DEFAULT_MATCH = "any";
const DIFFICULTY_ORDER: Difficulty[] = ["easy", "medium", "hard"];

// The filters when nothing is selected. Same shape as `filters` below, so both
// share one query (and one cache entry).
export const NO_FILTERS: QuestionFilters = {
  tags: [],
  match: DEFAULT_MATCH,
  difficulty: [],
  q: "",
};

const parseMatch = (value: string | null): Match =>
  value === "all" || value === "any" ? value : DEFAULT_MATCH;

// Unknown levels in the URL are ignored; the result keeps easy, medium, hard order
const parseDifficulty = (value: string | null): Difficulty[] => {
  const wanted = value?.split(",") ?? [];
  return DIFFICULTY_ORDER.filter((level) => wanted.includes(level));
};

const toggleInList = (list: string[], item: string): string[] => {
  const next = list.includes(item)
    ? list.filter((el) => el !== item)
    : [...list, item];
  return next.sort();
};

type FilterState = {
  tags: string[];
  match: Match;
  difficulty: Difficulty[];
  q: string;
};

const useQuestionFilters = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const current: FilterState = {
    tags: searchParams.get("tags")?.split(",").filter(Boolean) ?? [],
    match: parseMatch(searchParams.get("match")),
    difficulty: parseDifficulty(searchParams.get("difficulty")),
    q: searchParams.get("q") ?? "",
  };

  const update = (
    changes: Partial<FilterState>,
    options?: { replace?: boolean },
  ) => {
    const next = { ...current, ...changes };
    const params = new URLSearchParams(searchParams);
    if (next.tags.length > 0) params.set("tags", next.tags.join(","));
    else params.delete("tags");
    if (next.match !== DEFAULT_MATCH) params.set("match", next.match);
    else params.delete("match");
    if (next.difficulty.length > 0)
      params.set("difficulty", next.difficulty.join(","));
    else params.delete("difficulty");
    if (next.q.trim() !== "") params.set("q", next.q);
    else params.delete("q");
    // Typing in the search box replaces the history entry, so the back button
    // does not step through every search text
    setSearchParams(params, {
      replace: options?.replace ?? next.q !== current.q,
    });
  };

  // What the filters are after a change, for the `filter_used` event: the
  // topic slugs and difficulty levels that are selected, and the match mode
  const trackFilters = (
    change: "tag" | "difficulty" | "match" | "clear",
    next: Partial<FilterState>,
  ) => {
    const after = { ...current, ...next };
    trackEvent("filter_used", {
      change,
      tags: after.tags.join(","),
      difficulties: after.difficulty.join(","),
      match: after.match,
    });
  };

  const toggleTag = (slug: string) => {
    const tags = toggleInList(current.tags, slug);
    update({ tags });
    trackFilters("tag", { tags });
  };
  const toggleDifficulty = (level: Difficulty) => {
    const difficulty = DIFFICULTY_ORDER.filter((el) =>
      el === level
        ? !current.difficulty.includes(el)
        : current.difficulty.includes(el),
    );
    update({ difficulty });
    trackFilters("difficulty", { difficulty });
  };
  const setMatch = (match: Match) => {
    update({ match });
    trackFilters("match", { match });
  };
  const setQuery = (q: string) => update({ q });
  // Always its own history entry (even when it empties the search text), so
  // the back button brings the filters back
  const clearFilters = () => {
    const cleared: FilterState = {
      tags: [],
      match: DEFAULT_MATCH,
      difficulty: [],
      q: "",
    };
    update(cleared, { replace: false });
    trackFilters("clear", cleared);
  };
  const hasActiveFilters =
    current.tags.length > 0 ||
    current.difficulty.length > 0 ||
    current.match !== DEFAULT_MATCH ||
    current.q !== "";

  return {
    filters: current,
    toggleTag,
    toggleDifficulty,
    setMatch,
    setQuery,
    clearFilters,
    hasActiveFilters,
  };
};

export default useQuestionFilters;
