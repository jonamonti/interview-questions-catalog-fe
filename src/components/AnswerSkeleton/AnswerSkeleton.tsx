import Skeleton from "../Skeleton/Skeleton";
import styles from "./AnswerSkeleton.module.css";

// Same layout as the answer (header, three lines, a code block), so nothing
// jumps when the real answer arrives.
const AnswerSkeleton = () => {
  return (
    <div className={styles.article} aria-busy="true">
      <div className={styles.header}>
        <div className={styles.titleBars}>
          <Skeleton className={styles.titleBar} style={{ width: "90%" }} />
          <Skeleton className={styles.titleBar} style={{ width: "60%" }} />
        </div>
        <div className={styles.pills}>
          <Skeleton className={styles.pill} style={{ width: 86 }} />
          <Skeleton className={styles.pill} style={{ width: 64 }} />
        </div>
      </div>
      <div className={styles.lines}>
        <Skeleton className={styles.line} style={{ width: "100%" }} />
        <Skeleton className={styles.line} style={{ width: "96%" }} />
        <Skeleton className={styles.line} style={{ width: "58%" }} />
      </div>
      <Skeleton className={styles.block} />
    </div>
  );
};

export default AnswerSkeleton;
