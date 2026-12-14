import { useEffect, useRef, useState } from "react";
import { trackEvent } from "../analytics/analytics";
import useIsPhone from "../hooks/useIsPhone";
import useCardPile from "../hooks/useCardPile";
import useQuestion from "../hooks/useQuestion";
import PillButton from "../components/PillButton/PillButton";
import QuestionCard from "../components/QuestionCard/QuestionCard";
import useQuestions, { PAGE_SIZE } from "../hooks/useQuestions";
import LoadMore from "../components/LoadMore/LoadMore";
import useTags from "../hooks/useTags";
import styles from "./HomePage.module.css";
import { parseQuestionId } from "../hooks/useSelectedQuestionId";
import { useLocation, useNavigate, useParams } from "react-router";
import QuestionDetail from "./QuestionDetail";
import QuestionPlaceholder from "../components/QuestionPlaceholder/QuestionPlaceholder";
import useQuestionFilters, { NO_FILTERS } from "../hooks/useQuestionFilters";
import NoMatch from "../components/NoMatch/NoMatch";
import QuestionCardSkeleton from "../components/QuestionCardSkeleton/QuestionCardSkeleton";
import InlineError from "../components/InlineError/InlineError";
import EmptyCatalog from "../components/EmptyCatalog/EmptyCatalog";
import FilterPanel from "../components/FilterPanel/FilterPanel";
import ThemeSwitch from "../components/ThemeSwitch/ThemeSwitch";
import PrivacyLink from "../components/PrivacyLink/PrivacyLink";
import SkipLink from "../components/SkipLink/SkipLink";
import ColdStartPhrases from "../components/ColdStartPhrases/ColdStartPhrases";
import { PHONE_PHRASES } from "../components/ColdStartPhrases/phrases";
import useSlowLoad from "../hooks/useSlowLoad";

// Matches the CSS transition of `.fadeable` in HomePage.module.css
const FADE_OUT_MS = 400;

const HomePage = () => {
  const { filters, clearFilters } = useQuestionFilters();
  const location = useLocation();
  const { search } = location;
  const questions = useQuestions(filters);
  // The header shows the overall count, which doesn't change with the filters.
  // With no filters selected, this is the same query as `questions`.
  const allQuestions = useQuestions(NO_FILTERS);
  const tags = useTags();
  // On a phone the cold-start phrases are typed into the header line (on wider
  // screens they are in the answer panel)
  const isSlowLoad = useSlowLoad(allQuestions.isPending);
  const { id: rawId } = useParams();
  const selectedId = parseQuestionId(rawId);
  const navigate = useNavigate();

  // What is on screen follows the URL after a fade: when the question in the
  // URL changes, the old content fades out (0.4s), then `shownRaw` catches up,
  // the content swaps, scrolls to the top and fades in (0.5s). The card
  // highlight uses the URL, so it changes at once. Clicking fast just restarts
  // the wait, so two answers are never on screen at the same time.
  const [shownRaw, setShownRaw] = useState(rawId);
  const isSwapping = shownRaw !== rawId;
  useEffect(() => {
    if (shownRaw === rawId) return;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const timer = setTimeout(
      () => setShownRaw(rawId),
      reduceMotion ? 0 : FADE_OUT_MS,
    );
    return () => clearTimeout(timer);
  }, [rawId, shownRaw]);

  // On a phone the list and the answer are two separate screens: the list, and
  // a question with its answer. On wider screens both show side by side.
  const isPhone = useIsPhone();
  const shownId = parseQuestionId(shownRaw);
  const isAnswerMode = isPhone && shownRaw !== undefined;
  const selectedQuestion = useQuestion(isAnswerMode ? shownId : undefined);

  // The panel keeps its scroll position when the content changes, so a click
  // on "Next" at the bottom of one answer would open the next one at the
  // bottom. On a phone the whole page scrolls, not the panel.
  const panelRef = useRef<HTMLElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    panelRef.current?.scrollTo({ top: 0 });
    if (isPhone) window.scrollTo({ top: 0 });
  }, [shownRaw, isPhone]);

  const handleSelect = (id: number) => {
    navigate(
      { pathname: `/questions/${id}`, search },
      { state: { source: "list" } },
    );
  };

  // `question_open`: a question was opened, and from where. The place is passed
  // along with the navigation (`state`); with none, a first load at a question
  // address is a shared link, and anything else is the back or forward button.
  const lastOpened = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (selectedId === undefined) {
      lastOpened.current = undefined;
      return;
    }
    // The address also changes while filtering or searching: count a question once
    if (lastOpened.current === selectedId) return;
    lastOpened.current = selectedId;
    const source =
      location.key === "default"
        ? "shared_link"
        : ((
            location.state as {
              source?: "list" | "grid" | "previous_next";
            } | null
          )?.source ?? "history");
    trackEvent("question_open", {
      question_id: selectedId,
      opened_from: source,
    });
  }, [selectedId, location.key, location.state]);

  const cardCount = questions.data?.questions.length ?? 0;
  const loadedCount = cardCount;
  const remaining = (questions.data?.total ?? 0) - loadedCount;
  useCardPile(
    listRef,
    sidebarRef,
    isPhone,
    cardCount,
    !isAnswerMode && !questions.isPending,
  );
  const hasFilters =
    filters.tags.length > 0 ||
    filters.difficulty.length > 0 ||
    filters.q !== "";
  const isEmpty =
    questions.data !== undefined &&
    questions.data.questions.length === 0 &&
    !questions.isPlaceholderData;

  return (
    <main className={styles.shell}>
      <SkipLink target="questions">Skip to the questions</SkipLink>
      <section
        ref={sidebarRef}
        className={styles.sidebar}
        aria-label="Questions"
      >
        <header className={styles.header}>
          <div className={styles.topRow}>
            <PillButton
              onClick={() => {
                trackEvent("view_switch", { view: "grid" });
                navigate(
                  { pathname: "/all", search },
                  { viewTransition: true },
                );
              }}
            >
              Show all questions
            </PillButton>
            <ThemeSwitch />
          </div>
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
          ) : isPhone && isSlowLoad ? (
            <p className={styles.statusLine}>
              <ColdStartPhrases phrases={PHONE_PHRASES} />
            </p>
          ) : allQuestions.isPending && allQuestions.failureCount > 0 ? (
            <p className={styles.statusLine}>
              Waking up the server, this can take a minute…
            </p>
          ) : (
            <p className={styles.statusLine}>Loading questions…</p>
          )}
        </header>
        <div
          className={styles.fadeable}
          data-swapping={isSwapping && isPhone ? "true" : undefined}
        >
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
              <FilterPanel />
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
                    id="questions"
                    tabIndex={-1}
                    ref={listRef}
                    className={[
                      styles.list,
                      questions.isPlaceholderData && styles.loading,
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    aria-busy={
                      questions.isPending || questions.isPlaceholderData
                    }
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
                    {questions.isFetchingNextPage &&
                      Array.from(
                        { length: Math.min(PAGE_SIZE, remaining) },
                        (_, index) => (
                          <li key={`more-${index}`}>
                            <QuestionCardSkeleton />
                          </li>
                        ),
                      )}
                  </ul>
                  {questions.data && (
                    <LoadMore
                      loaded={loadedCount}
                      total={questions.data.total}
                      pageSize={PAGE_SIZE}
                      isLoading={questions.isFetchingNextPage}
                      hasFailed={questions.isFetchNextPageError}
                      onLoadMore={() => {
                        trackEvent("load_more", {
                          view: "list",
                          loaded: loadedCount,
                        });
                        questions.fetchNextPage();
                      }}
                    />
                  )}
                </>
              )}
            </>
          )}
        </div>
        <PrivacyLink />
      </section>
      {(!isPhone || isAnswerMode) && (
        <section
          ref={panelRef}
          className={styles.panel}
          aria-label="Answer"
          aria-live="polite"
        >
          <div
            className={[styles.panelContent, styles.fadeable].join(" ")}
            data-swapping={isSwapping ? "true" : undefined}
          >
            {shownRaw === undefined ? (
              <QuestionPlaceholder />
            ) : (
              <QuestionDetail rawId={shownRaw} />
            )}
          </div>
        </section>
      )}
    </main>
  );
};

export default HomePage;
