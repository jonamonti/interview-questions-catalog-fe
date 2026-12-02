import styles from "./EmptyCatalog.module.css";

// Shown when there are no questions at all (not when filters match nothing).
const EmptyCatalog = () => {
  return (
    <div className={styles.box}>
      <p className={styles.title}>No questions yet</p>
      <p className={styles.text}>
        The catalog is empty for now. Check back soon.
      </p>
    </div>
  );
};

export default EmptyCatalog;
