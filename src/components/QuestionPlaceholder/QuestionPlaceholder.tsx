import { useState } from "react";
import useQuestionFilters from "../../hooks/useQuestionFilters";
import useQuestions from "../../hooks/useQuestions";
import useSlowLoad from "../../hooks/useSlowLoad";
import ColdStartPhrases from "../ColdStartPhrases/ColdStartPhrases";
import { PANEL_PHRASES } from "../ColdStartPhrases/phrases";
import PlayScene from "../PlayScene/PlayScene";
import styles from "./QuestionPlaceholder.module.css";

const QuestionPlaceholder = () => {
  // The same query as the list, so this makes no extra request.
  const { filters } = useQuestionFilters();
  const questions = useQuestions(filters);
  const listFailed = questions.isError && !questions.data;
  const isLoading = questions.isPending && !listFailed;
  const hasQuestions = (questions.data?.questions.length ?? 0) > 0;

  // Nothing is said for the first 2 seconds, so a normal load has no flash of
  // loading text. After that, the phrases are typed until the list arrives,
  // fade out, and only then does "Pick a question" appear.
  const isSlow = useSlowLoad(isLoading);
  const [hasStartedTalking, setHasStartedTalking] = useState(false);
  const [phrasesGone, setPhrasesGone] = useState(false);
  if (isSlow && !hasStartedTalking) setHasStartedTalking(true);
  const showPhrases = hasStartedTalking && !phrasesGone;

  if (listFailed) {
    return <p className={styles.nothingLoaded}>Nothing loaded yet</p>;
  }

  return (
    <div className={styles.stage}>
      {/* Decoration only; nothing here is needed to use the app */}
      <PlayScene />
      {showPhrases ? (
        <div className={styles.placeholder}>
          <ColdStartPhrases
            phrases={PANEL_PHRASES}
            done={!isLoading}
            onGone={() => setPhrasesGone(true)}
          />
        </div>
      ) : (
        // Only when there is something to pick: never while loading or empty
        hasQuestions && (
          <div className={styles.placeholder}>
            <span aria-hidden="true">← </span>Pick a question from the list on
            the left
          </div>
        )
      )}
    </div>
  );
};

export default QuestionPlaceholder;
