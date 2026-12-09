import { useEffect, useRef } from "react";
import { cleanSearchTerm, trackEvent } from "./analytics";

// The search box updates the address while the visitor types, so a search is
// only counted once the text has stayed the same for this long.
export const SEARCH_SETTLE_MS = 1200;
const MIN_SEARCH_LENGTH = 2;

// Sends one `search` event per search: the final text and how many questions it
// found (a count of 0 is a question worth adding). `resultsCount` is undefined
// until the answer for this very text has arrived, so a half-loaded list is
// never counted. The same text is not counted twice in a row, for example when
// a filter changes under it.
const useSearchTracking = (query: string, resultsCount: number | undefined) => {
  const lastSent = useRef("");

  useEffect(() => {
    const text = query.trim();
    if (text === "") lastSent.current = "";
    if (text.length < MIN_SEARCH_LENGTH || resultsCount === undefined) return;

    const timer = setTimeout(() => {
      if (lastSent.current === text) return;
      lastSent.current = text;
      trackEvent("search", {
        search_term: cleanSearchTerm(text),
        results_count: resultsCount,
      });
    }, SEARCH_SETTLE_MS);
    return () => clearTimeout(timer);
  }, [query, resultsCount]);
};

export default useSearchTracking;
