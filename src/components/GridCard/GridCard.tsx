import { Link, useLocation } from "react-router";
import type { Question } from "../../api/types";
import DifficultyEmote from "../DifficultyEmote/DifficultyEmote";
import TopicIcon from "../TopicIcon/TopicIcon";
import { tileMinHeight } from "./grid-layout";
import styles from "./GridCard.module.css";

type Props = {
  question: Question;
  // Position in the grid: sets the tile colour and height, in rotation
  index: number;
  // How many columns the grid has now: with one, all tiles share one height
  columnCount: number;
  // Tiles added by "Load more" fade in; the first ones just appear
  animate?: boolean;
};

const variants = ["ink", "acid", "card"] as const;

const GridCard = ({ question, index, columnCount, animate = false }: Props) => {
  const { search } = useLocation();
  const variant = variants[index % variants.length];
  // The label is optional; without it, the first topic names the tile
  const word = question.label ?? question.tags[0]?.name ?? "";

  return (
    <Link
      to={{ pathname: `/questions/${question.id}`, search }}
      state={{ source: "grid" }}
      viewTransition
      className={[styles.card, styles[variant], animate && styles.enter]
        .filter(Boolean)
        .join(" ")}
    >
      <span
        className={styles.tile}
        style={{ minHeight: tileMinHeight(index, columnCount) }}
      >
        <span className={styles.icons}>
          <TopicIcon tags={question.tags} className={styles.topicIcon} />
          <DifficultyEmote
            difficulty={question.difficulty}
            className={styles.difficulty}
          />
        </span>
        <span className={styles.word}>{word}</span>
      </span>
      <span className={styles.title}>
        <span className={styles.titleText}>{question.title}</span>
      </span>
      <span className={styles.tags}>
        {question.tags.map((tag) => tag.name).join(" · ")}
      </span>
    </Link>
  );
};

export default GridCard;
