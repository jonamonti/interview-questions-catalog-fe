import type { ReactNode } from "react";
import Lead from "../Lead/Lead";
import MarkdownContent from "../MarkdownContent/MarkdownContent";

type Props = {
  lead: string;
  body?: string | null;
  // What comes after the text (the previous and next links). It is here and not
  // beside the text so that it shows up with the text: before, it showed under the
  // placeholder and was pushed down when the text arrived (a layout shift).
  children?: ReactNode;
};

// The text of an answer. It is the only place that needs the Markdown libraries
// (react-markdown and its parsers, and the code highlighter), which are about a
// third of the site's JavaScript, so it is loaded when an answer is first shown
// (see lazy.ts) and not with the first page.
const QuestionBody = ({ lead, body, children }: Props) => (
  <>
    <Lead markdown={lead} />
    {body && <MarkdownContent markdown={body} />}
    {children}
  </>
);

export default QuestionBody;
