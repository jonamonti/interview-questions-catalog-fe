import type { Match } from "../../api/types";
import PillButton from "../PillButton/PillButton";
import styles from "./NoMatch.module.css";

type Props = {
  match: Match;
  hasTags: boolean;
  hasDifficulty: boolean;
  query: string;
  onClear: () => void;
};

const messageFor = ({
  match,
  hasTags,
  hasDifficulty,
  query,
}: Omit<Props, "onClear">) => {
  const kinds = [hasTags, hasDifficulty, query !== ""].filter(Boolean).length;
  if (kinds > 1)
    return "No question matches all of those filters together. Change them, or clear the filters.";
  if (query)
    return `No question matches "${query.trim()}". Try other words, or clear the search.`;
  if (hasDifficulty)
    return "No question has that difficulty. Pick another level, or clear the filters.";
  return match === "all"
    ? "No question has all of those topics. Switch to Any, or clear the filters."
    : "No question has any of those topics. Clear the filters to see them all.";
};

const NoMatch = (props: Props) => {
  return (
    <div className={styles.box}>
      <p className={styles.title}>No match</p>
      <p className={styles.text}>{messageFor(props)}</p>
      <PillButton onClick={props.onClear}>
        {props.query && !props.hasTags && !props.hasDifficulty
          ? "Clear search"
          : "Clear filters"}
      </PillButton>
    </div>
  );
};

export default NoMatch;
