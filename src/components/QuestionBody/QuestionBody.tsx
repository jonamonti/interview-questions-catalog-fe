import Lead from "../Lead/Lead";
import MarkdownContent from "../MarkdownContent/MarkdownContent";

type Props = {
  lead: string;
  body?: string | null;
};

// The text of an answer. It is the only place that needs the Markdown libraries
// (react-markdown and its parsers, and the code highlighter), which are about a
// third of the site's JavaScript, so it is loaded when an answer is first shown
// (see lazy.ts) and not with the first page.
const QuestionBody = ({ lead, body }: Props) => (
  <>
    <Lead markdown={lead} />
    {body && <MarkdownContent markdown={body} />}
  </>
);

export default QuestionBody;
