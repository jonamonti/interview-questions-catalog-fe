import { Link, useLocation } from "react-router";
import type { Question } from "../../api/types";
import DifficultyEmote from "../DifficultyEmote/DifficultyEmote";
import TopicIcon from "../TopicIcon/TopicIcon";
import styles from "./GridCard.module.css";

type Props = {
  question: Question;
  // Position in the grid: sets the tile colour and height, in rotation
  index: number;
};

const variants = ["ink", "acid", "card"] as const;
// A wide range of heights (and a period of 7 against the 3 colours) is what
// makes the masonry read: the columns never line up.
const heights = [130, 300, 190, 360, 150, 250, 210];

const GridCard = ({ question, index }: Props) => {
  const { search } = useLocation();
  const variant = variants[index % variants.length];
  // The label is optional; without it, the first topic names the tile
  const word = question.label ?? question.tags[0]?.name ?? "";

  return (
    <Link
      to={{ pathname: `/questions/${question.id}`, search }}
      viewTransition
      className={[styles.card, styles[variant]].join(" ")}
    >
      <span
        className={styles.tile}
        style={{ minHeight: heights[index % heights.length] }}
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
