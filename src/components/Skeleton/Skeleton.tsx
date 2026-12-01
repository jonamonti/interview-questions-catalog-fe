import type { CSSProperties } from "react";
import styles from "./Skeleton.module.css";

type Props = {
  style?: CSSProperties;
  className?: string;
};

const Skeleton = (props: Props) => {
  return (
    <span
      className={[props.className, styles.skeleton].filter(Boolean).join(" ")}
      style={props.style}
      aria-hidden={true}
    />
  );
};

export default Skeleton;
