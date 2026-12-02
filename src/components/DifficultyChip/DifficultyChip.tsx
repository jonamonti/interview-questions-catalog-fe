import type { Difficulty } from "../../api/types";
import styles from "./DifficultyChip.module.css";
import easyHead from "../../assets/difficulty/difficulty-easy-head.svg";
import mediumHead from "../../assets/difficulty/difficulty-medium-head.svg";
import hardHead from "../../assets/difficulty/difficulty-hard-head.svg";

type Props = {
  difficulty: Difficulty;
  count: number;
  isActive: boolean;
  onToggle: () => void;
};

const head: Record<Difficulty, string> = {
  easy: easyHead,
  medium: mediumHead,
  hard: hardHead,
};

const name: Record<Difficulty, string> = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
};

const DifficultyChip = (props: Props) => {
  return (
    <button
      type="button"
      aria-pressed={props.isActive}
      className={[styles.chip, props.isActive && styles.active]
        .filter(Boolean)
        .join(" ")}
      onClick={props.onToggle}
    >
      <span className={styles.tile} aria-hidden="true">
        <img className={styles.img} src={head[props.difficulty]} alt="" />
      </span>
      {name[props.difficulty]}{" "}
      <span className={styles.count}>{props.count}</span>
    </button>
  );
};

export default DifficultyChip;
