import { useEffect, useMemo, useRef, useState } from "react";
import { trackEvent } from "../analytics/analytics";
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
import PrivacyLink from "../components/PrivacyLink/PrivacyLink";
import SkipLink from "../components/SkipLink/SkipLink";
import {
  columnCountFor,
  skeletonHeight,
  splitIntoColumns,
} from "../components/GridCard/grid-layout";
import usePageMeta from "../hooks/usePageMeta";
import { ALL_DESCRIPTION } from "../seo/meta";
import styles from "./AllQuestionsPage.module.css";

const AllQuestionsPage = () => {
  usePageMeta("All questions", ALL_DESCRIPTION);
  const { filters, clearFilters } = useQuestionFilters();
  const { search } = useLocation();
  const navigate = useNavigate();
  const questions = useQuestions(filters, GRID_PAGE_SIZE);

  const list = questions.data?.questions ?? [];
  const total = questions.data?.total ?? 0;

  // How many columns fit, from the width of the grid
  const gridRef = useRef<HTMLDivElement>(null);
  const [columnCount, setColumnCount] = useState(() =>
    columnCountFor(window.innerWidth - 28),
  );
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const observer = new ResizeObserver(() =>
      setColumnCount(columnCountFor(grid.clientWidth)),
    );
    observer.observe(grid);
    setColumnCount(columnCountFor(grid.clientWidth));
    return () => observer.disconnect();
  }, [questions.isPending]);

  // Tiles, then skeletons where the next ones will go: first the 6 of the
  // first load, then the ones being loaded by "Load more"
  const skeletonCount = questions.isPending
    ? 6
    : questions.isFetchingNextPage
      ? Math.min(GRID_PAGE_SIZE, total - list.length)
      : 0;
  const columns = useMemo(
    () => splitIntoColumns(list.length + skeletonCount, columnCount),
    [list.length, skeletonCount, columnCount],
  );
  const hasFilters =
    filters.tags.length > 0 ||
    filters.difficulty.length > 0 ||
    filters.q !== "";
  const isEmpty =
    questions.data !== undefined &&
    list.length === 0 &&
    !questions.isPlaceholderData;

  return (
    <main className={styles.page}>
      <SkipLink target="questions">Skip to the questions</SkipLink>
      <header className={styles.bar}>
        <h1 className={styles.title}>All questions</h1>
        <div className={styles.barRight}>
          <ThemeSwitch />
          <button
            type="button"
            className={styles.close}
            aria-label="Back to the list"
            onClick={() => {
              trackEvent("view_switch", { view: "list" });
              navigate({ pathname: "/", search }, { viewTransition: true });
            }}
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
          <div
            ref={gridRef}
            id="questions"
            tabIndex={-1}
            className={[
              styles.grid,
              questions.isPlaceholderData && styles.loading,
            ]
              .filter(Boolean)
              .join(" ")}
            aria-busy={
              questions.isPending ||
              questions.isPlaceholderData ||
              questions.isFetchingNextPage
            }
          >
            {columns.map((indexes, column) => (
              <ul key={column} className={styles.column}>
                {indexes.map((index) =>
                  index < list.length ? (
                    <li key={list[index].id}>
                      <GridCard
                        question={list[index]}
                        index={index}
                        columnCount={columnCount}
                        animate={index >= GRID_PAGE_SIZE}
                      />
                    </li>
                  ) : (
                    <li key={`skeleton-${index}`}>
                      <Skeleton
                        className={styles.tileSkeleton}
                        style={{ height: skeletonHeight(index, columnCount) }}
                      />
                    </li>
                  ),
                )}
              </ul>
            ))}
          </div>
          {questions.data && (
            <LoadMore
              loaded={list.length}
              total={total}
              pageSize={GRID_PAGE_SIZE}
              isLoading={questions.isFetchingNextPage}
              hasFailed={questions.isFetchNextPageError}
              onLoadMore={() => {
                trackEvent("load_more", { view: "grid", loaded: list.length });
                questions.fetchNextPage();
              }}
            />
          )}
        </>
      )}
      <PrivacyLink />
    </main>
  );
};

export default AllQuestionsPage;
