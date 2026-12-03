import { useLocation, useNavigate } from "react-router";
import useQuestions, { GRID_PAGE_SIZE } from "../hooks/useQuestions";
import useQuestionFilters from "../hooks/useQuestionFilters";
import FilterPanel from "../components/FilterPanel/FilterPanel";
import GridCard from "../components/GridCard/GridCard";
import LoadMore from "../components/LoadMore/LoadMore";
import NoMatch from "../components/NoMatch/NoMatch";
import EmptyCatalog from "../components/EmptyCatalog/EmptyCatalog";
import InlineError from "../components/InlineError/InlineError";
import Skeleton from "../components/Skeleton/Skeleton";
import ThemeSwitch from "../components/ThemeSwitch/ThemeSwitch";
import styles from "./AllQuestionsPage.module.css";

const AllQuestionsPage = () => {
  const { filters, clearFilters } = useQuestionFilters();
  const { search } = useLocation();
  const navigate = useNavigate();
  const questions = useQuestions(filters, GRID_PAGE_SIZE);

  const list = questions.data?.questions ?? [];
  const total = questions.data?.total ?? 0;
  const hasFilters =
    filters.tags.length > 0 ||
    filters.difficulty.length > 0 ||
    filters.q !== "";
  const isEmpty =
    questions.data !== undefined &&
    list.length === 0 &&
    !questions.isPlaceholderData;

  return (
    <div className={styles.page}>
      <header className={styles.bar}>
        <h1 className={styles.title}>All questions</h1>
        <div className={styles.barRight}>
          <ThemeSwitch />
          <button
            type="button"
            className={styles.close}
            aria-label="Back to the list"
            onClick={() =>
              navigate({ pathname: "/", search }, { viewTransition: true })
            }
          >
            <svg
              width="18"
              height="18"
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
        </div>
      </header>
      <FilterPanel pageSize={GRID_PAGE_SIZE} />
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
        <>
          <ul
            className={[
              styles.grid,
              questions.isPlaceholderData && styles.loading,
            ]
              .filter(Boolean)
              .join(" ")}
            aria-busy={questions.isPending || questions.isPlaceholderData}
          >
            {questions.isPending
              ? [130, 300, 190, 360, 150, 250].map((height, index) => (
                  <li key={index}>
                    <Skeleton
                      className={styles.tileSkeleton}
                      style={{ height }}
                    />
                  </li>
                ))
              : list.map((question, index) => (
                  <li key={question.id} className={styles.item}>
                    <GridCard question={question} index={index} />
                  </li>
                ))}
          </ul>
          {questions.data && (
            <LoadMore
              loaded={list.length}
              total={total}
              pageSize={GRID_PAGE_SIZE}
              isLoading={questions.isFetchingNextPage}
              hasFailed={questions.isFetchNextPageError}
              onLoadMore={() => questions.fetchNextPage()}
            />
          )}
        </>
      )}
    </div>
  );
};

export default AllQuestionsPage;
