import type { ComponentProps } from "react";
import styles from "./PillButton.module.css";

type Props = ComponentProps<"button">;

const PillButton = ({ className, ...rest }: Props) => {
  return (
    <button
      type="button"
      {...rest}
      className={[styles.pill, className].filter(Boolean).join(" ")}
    />
  );
};

export default PillButton;
