import Skeleton from "../Skeleton/Skeleton";
import styles from "./QuestionCardSkeleton.module.css";

// Same shell as QuestionCard, so nothing jumps when the real cards arrive.
const QuestionCardSkeleton = () => {
  return (
    <div className={styles.card}>
      <Skeleton className={styles.tile} />
      <div className={styles.lines}>
        <Skeleton className={styles.titleBar} />
        <Skeleton className={styles.textBar} />
        <Skeleton className={styles.textBar} />
      </div>
    </div>
  );
};

export default QuestionCardSkeleton;
