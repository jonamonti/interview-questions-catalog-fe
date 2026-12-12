import ReactMarkdown from "react-markdown";
import type { ComponentProps } from "react";
import styles from "./MarkdownContent.module.css";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import CodeBlock from "../CodeBlock/CodeBlock";
import ExternalLink from "../ExternalLink/ExternalLink";
import MarkdownTable from "../MarkdownTable/MarkdownTable";
import rehypeNumberTables from "./rehypeNumberTables";

type Props = {
  markdown: string;
};

const remarkPlugins = [remarkGfm];
const rehypePlugins: ComponentProps<typeof ReactMarkdown>["rehypePlugins"] = [
  rehypeHighlight,
  rehypeNumberTables,
];
const components = {
  pre: CodeBlock,
  a: ExternalLink,
  table: MarkdownTable,
};

const MarkdownContent = (props: Props) => {
  return (
    <div className={styles.markdown}>
      <ReactMarkdown
        remarkPlugins={remarkPlugins}
        rehypePlugins={rehypePlugins}
        components={components}
      >
        {props.markdown}
      </ReactMarkdown>
    </div>
  );
};

export default MarkdownContent;
