import useQuestionFilters from "../../hooks/useQuestionFilters";
import useQuestions from "../../hooks/useQuestions";
import PlayScene from "../PlayScene/PlayScene";
import styles from "./QuestionPlaceholder.module.css";

const QuestionPlaceholder = () => {
  // The same query as the list, so this makes no extra request.
  const { filters } = useQuestionFilters();
  const questions = useQuestions(filters);
  const listFailed = questions.isError && !questions.data;

  return listFailed ? (
    <p className={styles.nothingLoaded}>Nothing loaded yet</p>
  ) : (
    <div className={styles.stage}>
      {/* Decoration only; nothing here is needed to use the app */}
      <PlayScene />
      <div className={styles.placeholder}>
        <span aria-hidden="true">← </span>Pick a question from the list on the
        left
      </div>
    </div>
  );
};

export default QuestionPlaceholder;
