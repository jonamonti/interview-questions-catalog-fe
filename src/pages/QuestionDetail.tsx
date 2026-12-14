import { Suspense, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router";
import ApiError from "../api/api-error";
import PanelMessage from "../components/PanelMessage/PanelMessage";
import useQuestion from "../hooks/useQuestion";
import { parseQuestionId } from "../hooks/useSelectedQuestionId";
import QuestionHeader from "../components/QuestionHeader/QuestionHeader";
import { LazyQuestionBody } from "../components/QuestionBody/lazy";
import AnswerSkeleton, {
  AnswerBodySkeleton,
} from "../components/AnswerSkeleton/AnswerSkeleton";
import QuestionNav from "../components/QuestionNav/QuestionNav";
import useQuestionNeighbours from "../hooks/useQuestionNeighbours";
import usePageMeta from "../hooks/usePageMeta";
import { descriptionFrom } from "../seo/meta";
import styles from "./QuestionDetail.module.css";

// `rawId` is the id as it is in the URL, so a wrong one shows "doesn't exist".
// The page decides which question is shown, to fade between them.
type Props = { rawId: string };

const QuestionDetail = ({ rawId }: Props) => {
  const id = parseQuestionId(rawId);
  const question = useQuestion(id);
  const navigate = useNavigate();
  const { search } = useLocation();
  const { previous, next } = useQuestionNeighbours(id);
  // When a keyboard user moves to the next answer with the link at the end of
  // the current one, that link goes away and the focus falls to the top of the
  // page. Put it on the new answer's heading instead, so they keep their place.
  // Only when the focus was lost (a click or a focus elsewhere is left alone),
  // and not for the first answer on the page.
  const articleRef = useRef<HTMLElement>(null);
  const shownId = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!question.data) return;
    const previous = shownId.current;
    shownId.current = question.data.id;
    if (previous === undefined || previous === question.data.id) return;
    const active = document.activeElement;
    if (active && active !== document.body) return;
    articleRef.current?.querySelector("h2")?.focus({ preventScroll: true });
  }, [question.data]);
  const isNotFound =
    id === undefined ||
    (question.error instanceof ApiError && question.error.isNotFound);
  // Until the question is here, the home page's title stays
  usePageMeta(
    isNotFound ? "Question not found" : question.data?.title,
    question.data ? descriptionFrom(question.data.lead) : undefined,
  );

  if (isNotFound)
    return (
      <PanelMessage
        title="This question doesn't exist"
        text="It may have been removed, or the link is wrong."
        actionLabel="See all questions"
        onAction={() => navigate({ pathname: "/", search })}
      />
    );
  if (question.data)
    return (
      <article ref={articleRef} className={styles.article}>
        <QuestionHeader question={question.data} />
        {/* The title and the topics show at once; the text follows as soon as
            the Markdown part of the app has arrived (it is fetched early, while
            the browser is idle, so this is rarely visible) */}
        <Suspense fallback={<AnswerBodySkeleton />}>
          <LazyQuestionBody lead={question.data.lead} body={question.data.body}>
            {(previous || next) && (
              <QuestionNav previous={previous} next={next} />
            )}
          </LazyQuestionBody>
        </Suspense>
      </article>
    );
  if (question.isError)
    return (
      <PanelMessage
        title="This answer didn't load"
        text="The list is fine, only this answer failed. Try again, or pick another question."
        actionLabel="Try again"
        onAction={() => question.refetch()}
      />
    );

  return <AnswerSkeleton />;
};

export default QuestionDetail;
