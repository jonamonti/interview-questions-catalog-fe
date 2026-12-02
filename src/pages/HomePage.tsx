import { useEffect, useRef } from "react";
import useIsPhone from "../hooks/useIsPhone";
import useQuestion from "../hooks/useQuestion";
import PillButton from "../components/PillButton/PillButton";
import QuestionCard from "../components/QuestionCard/QuestionCard";
import useQuestions from "../hooks/useQuestions";
import useTags from "../hooks/useTags";
import styles from "./HomePage.module.css";
import useSelectedQuestionId from "../hooks/useSelectedQuestionId";
import { Outlet, useLocation, useNavigate } from "react-router";
import useQuestionFilters, { NO_FILTERS } from "../hooks/useQuestionFilters";
import TopicChip from "../components/TopicChip/TopicChip";
import MatchToggle from "../components/MatchToggle/MatchToggle";
import NoMatch from "../components/NoMatch/NoMatch";
import Skeleton from "../components/Skeleton/Skeleton";
import QuestionCardSkeleton from "../components/QuestionCardSkeleton/QuestionCardSkeleton";
import InlineError from "../components/InlineError/InlineError";
import EmptyCatalog from "../components/EmptyCatalog/EmptyCatalog";
import SearchBox from "../components/SearchBox/SearchBox";
import DifficultyChip from "../components/DifficultyChip/DifficultyChip";
import useDifficulties from "../hooks/useDifficulties";
import ThemeSwitch from "../components/ThemeSwitch/ThemeSwitch";

const HomePage = () => {
  const {
    filters,
    toggleTag,
    toggleDifficulty,
    setMatch,
    setQuery,
    clearFilters,
  } = useQuestionFilters();
  const { search } = useLocation();
  const questions = useQuestions(filters);
  // The header shows the overall count, which doesn't change with the filters.
  // With no filters selected, this is the same query as `questions`.
  const allQuestions = useQuestions(NO_FILTERS);
  const tags = useTags();
  const difficulties = useDifficulties();
  const selectedId = useSelectedQuestionId();
  const navigate = useNavigate();

  // On a phone the list and the answer are two separate screens: the list, and
  // a question with its answer. On wider screens both show side by side.
  const isPhone = useIsPhone();
  const isAnswerMode = isPhone && selectedId !== undefined;
  const selectedQuestion = useQuestion(isAnswerMode ? selectedId : undefined);

  // The panel keeps its scroll position when the route changes, so a click on
  // "Next" at the bottom of one answer would open the next one at the bottom.
  const panelRef = useRef<HTMLElement>(null);
  useEffect(() => {
    panelRef.current?.scrollTo({ top: 0 });
    // On a phone the whole page scrolls, not the panel
    if (isPhone) window.scrollTo({ top: 0 });
  }, [selectedId, isPhone]);

  const handleSelect = (id: number) => {
    navigate({ pathname: `/questions/${id}`, search });
  };

  const total = allQuestions.data?.total;
  const shown = questions.data?.total;
  const resultLine =
    total === undefined || shown === undefined
      ? ""
      : shown === total
        ? `${total} questions`
        : `${shown} of ${total} questions`;
  const hasFilters =
    filters.tags.length > 0 ||
    filters.difficulty.length > 0 ||
    filters.q !== "";
  const isEmpty =
    questions.data !== undefined &&
    questions.data.questions.length === 0 &&
    !questions.isPlaceholderData;

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <header className={styles.header}>
          <ThemeSwitch />
          <h1 className={styles.title}>
            Questions <br /> I got asked
          </h1>
          {allQuestions.data && tags.data ? (
            <p className={styles.statusLine}>
              {allQuestions.data.total} questions · {tags.data.list.length}{" "}
              topics · from my own interviews
            </p>
          ) : allQuestions.data === undefined && allQuestions.isError ? (
            <p className={styles.statusLine}>Questions didn't load</p>
          ) : allQuestions.isPending && allQuestions.failureCount > 0 ? (
            <p className={styles.statusLine}>
              Waking up the server, this can take a minute…
            </p>
          ) : (
            <p className={styles.statusLine}>Loading questions…</p>
          )}
        </header>
        {isAnswerMode ? (
          <div className={styles.answerBar}>
            <PillButton
              className={styles.showLess}
              onClick={() => navigate({ pathname: "/", search })}
            >
              Show less
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m6 15 6-6 6 6" />
              </svg>
            </PillButton>
            {selectedQuestion.data && (
              <QuestionCard
                question={selectedQuestion.data}
                isSelected
                onSelect={() => undefined}
              />
            )}
          </div>
        ) : (
          <>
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
                  className={styles.chipList}
                  aria-label="Topics"
                  aria-busy={tags.isPending}
                >
                  {tags.isPending
                    ? [70, 56, 84, 62, 90, 52, 76, 66].map((width, index) => (
                        <li key={index}>
                          <Skeleton
                            style={{ width }}
                            className={styles.chipSkeleton}
                          />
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
            {questions.isError && !questions.data ? (
              <InlineError
                title="The questions didn't load"
                text="The API didn't answer. Check your connection, then try again."
                actionLabel="Try again"
                onAction={() => questions.refetch()}
              />
            ) : isEmpty && !hasFilters ? (
              <EmptyCatalog />
            ) : isEmpty ? (
              <NoMatch
                match={filters.match}
                hasTags={filters.tags.length > 0}
                hasDifficulty={filters.difficulty.length > 0}
                query={filters.q}
                onClear={clearFilters}
              />
            ) : (
              <ul
                className={[
                  styles.list,
                  questions.isPlaceholderData && styles.loading,
                ]
                  .filter(Boolean)
                  .join(" ")}
                aria-busy={questions.isPending || questions.isPlaceholderData}
              >
                {questions.isPending
                  ? Array.from({ length: 6 }, (_, index) => (
                      <li key={index}>
                        <QuestionCardSkeleton />
                      </li>
                    ))
                  : questions.data?.questions.map((question) => (
                      <li key={question.id}>
                        <QuestionCard
                          question={question}
                          isSelected={selectedId === question.id}
                          onSelect={handleSelect}
                        />
                      </li>
                    ))}
              </ul>
            )}
          </>
        )}
      </aside>
      {(!isPhone || isAnswerMode) && (
        <main ref={panelRef} className={styles.panel} aria-live="polite">
          <Outlet />
        </main>
      )}
    </div>
  );
};

export default HomePage;
