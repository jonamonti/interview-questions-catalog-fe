import PillButton from "../PillButton/PillButton";
import styles from "./InlineError.module.css";

type Props = {
  title: string;
  text: string;
  actionLabel: string;
  onAction: () => void;
};

const InlineError = (props: Props) => {
  return (
    <div role="alert" className={styles.box}>
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7.5v5.5M12 16.5v.01" />
      </svg>
      <p className={styles.title}>{props.title}</p>
      <p className={styles.text}>{props.text}</p>
      <PillButton onClick={props.onAction}>{props.actionLabel}</PillButton>
    </div>
  );
};

export default InlineError;
