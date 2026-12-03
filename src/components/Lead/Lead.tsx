import { Fragment } from "react";
import ReactMarkdown from "react-markdown";
import ExternalLink from "../ExternalLink/ExternalLink";
import styles from "./Lead.module.css";

type Props = {
  markdown: string;
};

// Only inline Markdown is shown in the lead (bold, italic, code, links); the
// paragraph wrapper is dropped because the lead renders inside its own <p>.
const allowedElements = ["p", "strong", "em", "code", "a"];
const components = { p: Fragment, a: ExternalLink };

const Lead = (props: Props) => (
  <p className={styles.lead}>
    <ReactMarkdown
      allowedElements={allowedElements}
      unwrapDisallowed
      components={components}
    >
      {props.markdown}
    </ReactMarkdown>
  </p>
);

export default Lead;
