import PillButton from "../PillButton/PillButton";
import styles from "./LoadMore.module.css";

type Props = {
  loaded: number;
  total: number;
  pageSize: number;
  isLoading: boolean;
  hasFailed: boolean;
  onLoadMore: () => void;
};

// "Load N more" with the count on the right; when everything is loaded, a
// closing line; when a page fails, an inline retry that keeps what is loaded.
const LoadMore = (props: Props) => {
  const remaining = props.total - props.loaded;
  if (props.total === 0 || (remaining <= 0 && props.total <= props.pageSize))
    return null;

  if (remaining <= 0)
    return <p className={styles.done}>That's all {props.total} questions.</p>;

  if (props.hasFailed)
    return (
      <div className={styles.row} role="alert">
        <span>Couldn't load more questions.</span>
        <PillButton onClick={props.onLoadMore}>Try again</PillButton>
      </div>
    );

  return (
    <div className={styles.row}>
      <PillButton onClick={props.onLoadMore} disabled={props.isLoading}>
        {props.isLoading
          ? "Loading…"
          : `Load ${Math.min(props.pageSize, remaining)} more`}
      </PillButton>
      <span className={styles.count}>
        {props.loaded} of {props.total}
      </span>
    </div>
  );
};

export default LoadMore;
