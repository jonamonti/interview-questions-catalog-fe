import useQuestionFilters from "../../hooks/useQuestionFilters";
import useQuestions from "../../hooks/useQuestions";
import styles from "./QuestionPlaceholder.module.css";

const QuestionPlaceholder = () => {
  // The same query as the list, so this makes no extra request.
  const { filters } = useQuestionFilters();
  const questions = useQuestions(filters);
  const listFailed = questions.isError && !questions.data;

  return listFailed ? (
    <p className={styles.nothingLoaded}>Nothing loaded yet</p>
  ) : (
    <div className={styles.placeholder}>Pick a question</div>
  );
};

export default QuestionPlaceholder;
