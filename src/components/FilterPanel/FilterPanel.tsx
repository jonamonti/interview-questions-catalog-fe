import useQuestions, { PAGE_SIZE } from "../../hooks/useQuestions";
import useTags from "../../hooks/useTags";
import useDifficulties from "../../hooks/useDifficulties";
import useQuestionFilters, { NO_FILTERS } from "../../hooks/useQuestionFilters";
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
  const { filters, toggleTag, toggleDifficulty, setMatch, setQuery } =
    useQuestionFilters();
  const tags = useTags();
  const difficulties = useDifficulties();
  const questions = useQuestions(filters, pageSize);
  // The overall count doesn't change with the filters. With no filters
  // selected, this is the same query as `questions`.
  const allQuestions = useQuestions(NO_FILTERS, pageSize);

  const total = allQuestions.data?.total;
  const shown = questions.data?.total;
  const resultLine =
    total === undefined || shown === undefined
      ? ""
      : shown === total
        ? `${total} questions`
        : `${shown} of ${total} questions`;

  return (
    <section className={styles.filters} aria-label="Filters">
      <SearchBox value={filters.q} onChange={setQuery} />
      <div className={styles.filtersRow}>
        <span className={styles.resultLine}>{resultLine}</span>
        <MatchToggle value={filters.match} onChange={setMatch} />
      </div>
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
                <li key={index}>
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
