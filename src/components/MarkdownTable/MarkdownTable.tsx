import type { ComponentProps } from "react";
import styles from "./MarkdownTable.module.css";

// react-markdown also passes the syntax-tree `node`, which must not reach the DOM
type Props = ComponentProps<"table"> & { node?: unknown };

// A table in an answer. On a narrow screen it keeps its natural column widths
// and the wrapper scrolls sideways, instead of squeezing the columns until
// words break in the middle. The wrapper can take focus, so the keyboard can
// scroll it too.
const MarkdownTable = (props: Props) => {
  const rest: Omit<Props, "node"> = { ...props };
  delete (rest as Props).node;
  return (
    <div
      className={styles.scroll}
      role="region"
      aria-label="Table, scrolls sideways"
      tabIndex={0}
    >
      <table {...rest} />
    </div>
  );
};

export default MarkdownTable;
