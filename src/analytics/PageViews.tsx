import { useEffect } from "react";
import { useLocation } from "react-router";
import { trackPageView } from "./analytics";
import useConsent from "./useConsent";

// Counts a page view on every route change, once the visitor has accepted.
// Renders nothing.
const PageViews = () => {
  const { pathname, search } = useLocation();
  const choice = useConsent();

  useEffect(() => {
    if (choice === "granted") trackPageView(pathname, search);
  }, [pathname, search, choice]);

  return null;
};

export default PageViews;
