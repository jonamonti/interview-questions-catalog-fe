// Text for the page title and description. Plain functions with no DOM and no
// React, so the Worker (worker/index.ts) and the app use the same code: the
// title a crawler reads in the HTML is the title the tab shows afterwards.

export const SITE_NAME = "Questions I got asked";

// The home page (and any page that sets nothing of its own). index.html has the
// same two texts, and a test (meta.test.ts) checks that they match.
export const HOME_TITLE = `${SITE_NAME}: real interview questions, with answers`;
export const HOME_DESCRIPTION =
  "A list of interview questions I got asked, with answers and references. JavaScript, Node.js, SQL and more.";

export const ALL_DESCRIPTION =
  "Every interview question on one page, as a grid. Open any of them for the answer and the references.";
export const PRIVACY_DESCRIPTION =
  "What this site counts, what it does not, and how to say no. No accounts, no ads, no tracking across other sites.";

// A page title is "<page> · <site name>"
export const titleFor = (page: string) => `${page} · ${SITE_NAME}`;

const MAX_DESCRIPTION = 155;

// The Markdown in an answer's first paragraph, as plain text: no code marks,
// emphasis or link syntax, and one space between words.
export const plainText = (markdown: string) =>
  markdown
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[`*_~>#]/g, "")
    .replace(/\s+/g, " ")
    .trim();

// A meta description: the plain text of the lead, cut at a word boundary
// near 155 characters (about what a search result shows), with an ellipsis.
export const descriptionFrom = (markdown: string) => {
  const text = plainText(markdown);
  if (text.length <= MAX_DESCRIPTION) return text;
  const cut = text.slice(0, MAX_DESCRIPTION - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 80 ? cut.slice(0, lastSpace) : cut).replace(/[ ,;:.\-–]+$/, "")}…`;
};
