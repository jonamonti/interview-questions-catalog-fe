import { useEffect } from "react";
import { HOME_DESCRIPTION, HOME_TITLE, titleFor } from "../seo/meta";

const setDescription = (text: string) =>
  document
    .querySelector('meta[name="description"]')
    ?.setAttribute("content", text);

// The title of the tab (and the description) for the page on screen, so a move
// inside the app changes them like a move between two pages would. Nothing
// given means the home page's own. The Worker puts the same text in the HTML
// for crawlers (worker/index.ts); this keeps it right after the page has loaded.
const usePageMeta = (page?: string, description?: string) => {
  useEffect(() => {
    document.title = page ? titleFor(page) : HOME_TITLE;
    setDescription(description ?? HOME_DESCRIPTION);
    // The next page sets its own right after; this is for a return to the home page
    return () => {
      document.title = HOME_TITLE;
      setDescription(HOME_DESCRIPTION);
    };
  }, [page, description]);
};

export default usePageMeta;
