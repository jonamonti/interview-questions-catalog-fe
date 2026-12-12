import { useEffect } from "react";
import { Outlet } from "react-router";
import PageViews from "./analytics/PageViews";
import ConsentBanner from "./components/ConsentBanner/ConsentBanner";
import { loadQuestionBody } from "./components/QuestionBody/lazy";

// Fetch the part of the app that draws an answer (the Markdown libraries) once
// the page has finished loading and settled, so opening the first question does
// not wait for it, and so the download never competes with what the first view
// needs (fonts, the list). Not on a connection set to save data.
const PREFETCH_DELAY_MS = 2500;

const usePrefetchQuestionBody = () => {
  useEffect(() => {
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection;
    if (connection?.saveData) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    let idle: number | undefined;
    const prefetch = () => {
      void loadQuestionBody();
    };
    const schedule = () => {
      timer = setTimeout(() => {
        if ("requestIdleCallback" in window)
          idle = window.requestIdleCallback(prefetch, { timeout: 4000 });
        else prefetch();
      }, PREFETCH_DELAY_MS);
    };

    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });
    return () => {
      window.removeEventListener("load", schedule);
      clearTimeout(timer);
      if (idle !== undefined) window.cancelIdleCallback(idle);
    };
  }, []);
};

const App = () => {
  usePrefetchQuestionBody();
  return (
    <>
      <Outlet />
      <PageViews />
      <ConsentBanner />
    </>
  );
};

export default App;
