import { useRef, useState } from "react";
import useQuestions, { PAGE_SIZE } from "../../hooks/useQuestions";
import useTags from "../../hooks/useTags";
import useDifficulties from "../../hooks/useDifficulties";
import useQuestionFilters, { NO_FILTERS } from "../../hooks/useQuestionFilters";
import useSearchTracking from "../../analytics/useSearchTracking";
import SearchBox from "../SearchBox/SearchBox";
import MatchToggle from "../MatchToggle/MatchToggle";
import TopicChip from "../TopicChip/TopicChip";
import DifficultyChip from "../DifficultyChip/DifficultyChip";
import Skeleton from "../Skeleton/Skeleton";
import styles from "./FilterPanel.module.css";

// Search, match toggle, topic chips and difficulty chips. It reads and writes
// the filters in the URL, so the list and the grid share them.
type Props = {
  // The page size of the view it sits in, so the counts come from the same
  // query as the questions shown there
  pageSize?: number;
};

const FilterPanel = ({ pageSize = PAGE_SIZE }: Props) => {
  const {
    filters,
    toggleTag,
    toggleDifficulty,
    setMatch,
    setQuery,
    clearFilters,
    hasActiveFilters,
  } = useQuestionFilters();
  const panelRef = useRef<HTMLElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  // What the screen reader says after Clear. Kept while the filters are clear
  const [clearedMessage, setClearedMessage] = useState("");
  const tags = useTags();
  const difficulties = useDifficulties();
  const questions = useQuestions(filters, pageSize);
  // The overall count doesn't change with the filters. With no filters
  // selected, this is the same query as `questions`.
  const allQuestions = useQuestions(NO_FILTERS, pageSize);

  const total = allQuestions.data?.total;
  const shown = questions.data?.total;
  // Only a result that belongs to the text now in the box counts as an answer
  const isAnswerCurrent =
    questions.isSuccess &&
    !questions.isPlaceholderData &&
    !questions.isFetching;
  useSearchTracking(filters.q, isAnswerCurrent ? shown : undefined);
  const resultLine =
    total === undefined || shown === undefined
      ? ""
      : shown === total
        ? `${total} questions`
        : `${shown} of ${total} questions`;

  const handleClear = () => {
    // Focus first: the button hides itself once the filters are clear, and
    // focus would be lost to the page. On a touch screen, focusing the search
    // field would open the keyboard, so the panel itself gets the focus.
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    (isTouch ? panelRef.current : searchRef.current)?.focus();
    clearFilters();
    setClearedMessage(
      total === undefined
        ? "Filters cleared"
        : `Filters cleared. ${total} questions`,
    );
  };

  return (
    <section
      ref={panelRef}
      tabIndex={-1}
      className={styles.filters}
      aria-label="Filters"
    >
      <SearchBox value={filters.q} onChange={setQuery} inputRef={searchRef} />
      <div className={styles.filtersRow}>
        <div className={styles.counts}>
          <span className={styles.resultLine}>{resultLine}</span>
          {/* Always in the layout, so the panel never changes size when the
              button appears; hidden from everyone while no filter is active */}
          <span
            className={styles.clearGroup}
            data-visible={hasActiveFilters ? "true" : undefined}
          >
            <span className={styles.separator} aria-hidden="true">
              ·
            </span>
            <button
              type="button"
              className={styles.clear}
              aria-label="Clear all filters"
              onClick={handleClear}
            >
              Clear
              <svg
                width="11"
                height="11"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </span>
        </div>
        <MatchToggle value={filters.match} onChange={setMatch} />
      </div>
      <p role="status" className={styles.srOnly}>
        {hasActiveFilters ? "" : clearedMessage}
      </p>
      {tags.isError && !tags.data ? (
        <p className={styles.topicsError}>Topics didn't load.</p>
      ) : (
        <ul
          className={styles.topicList}
          aria-label="Topics"
          aria-busy={tags.isPending}
        >
          {tags.isPending
            ? [70, 56, 84, 62, 90, 52, 76, 66].map((width, index) => (
                <li key={index} className={styles.skeletonItem}>
                  <Skeleton style={{ width }} className={styles.chipSkeleton} />
                </li>
              ))
            : tags.data?.list.map((tag) => (
                <li key={tag.id}>
                  <TopicChip
                    label={tag.name}
                    count={tag.questionCount}
                    isActive={filters.tags.includes(tag.slug)}
                    onToggle={() => toggleTag(tag.slug)}
                  />
                </li>
              ))}
        </ul>
      )}
      {/* The same room as the real row, so the list below does not jump down
          when the numbers arrive */}
      {difficulties.isPending && (
        <ul className={styles.chipList} aria-hidden="true">
          {[100, 122, 86].map((width) => (
            <li key={width} className={styles.skeletonItem}>
              <Skeleton style={{ width }} className={styles.chipSkeleton} />
            </li>
          ))}
        </ul>
      )}
      {difficulties.data && (
        <ul className={styles.chipList} aria-label="Difficulty">
          {difficulties.data.list.map((item) => (
            <li key={item.difficulty}>
              <DifficultyChip
                difficulty={item.difficulty}
                count={item.questionCount}
                isActive={filters.difficulty.includes(item.difficulty)}
                onToggle={() => toggleDifficulty(item.difficulty)}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default FilterPanel;
