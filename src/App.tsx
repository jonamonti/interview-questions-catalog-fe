import { useEffect } from "react";
import { Outlet } from "react-router";
import PageViews from "./analytics/PageViews";
import ConsentBanner from "./components/ConsentBanner/ConsentBanner";
import { loadQuestionBody } from "./components/QuestionBody/lazy";

// Fetch the part of the app that draws an answer (the Markdown libraries) when
// the visitor first shows they are using the page (they move the mouse, touch,
// use the wheel, or press a key), so the first click on a question rarely waits. A
// visitor who does nothing gets it after a pause, once the page is idle. It is
// never part of the first load, so what a page really needs on arrival is what
// Lighthouse and the bundle budget measure. Not on a connection set to save data.
const FALLBACK_DELAY_MS = 10_000;
const INTERACTIONS = [
  "pointermove",
  "pointerdown",
  "touchstart",
  "keydown",
  // Not "scroll": the list scrolls inside its own panel, and scroll events do
  // not reach the window, while the wheel event does
  "wheel",
];

const usePrefetchQuestionBody = () => {
  useEffect(() => {
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection;
    if (connection?.saveData) return;

    let idle: number | undefined;
    const stop = () => {
      clearTimeout(timer);
      if (idle !== undefined) window.cancelIdleCallback(idle);
      for (const name of INTERACTIONS)
        window.removeEventListener(name, prefetch);
    };
    const prefetch = () => {
      stop();
      void loadQuestionBody();
    };
    const timer = setTimeout(() => {
      if ("requestIdleCallback" in window)
        idle = window.requestIdleCallback(prefetch, { timeout: 4000 });
      else prefetch();
    }, FALLBACK_DELAY_MS);
    for (const name of INTERACTIONS)
      window.addEventListener(name, prefetch, { once: true, passive: true });
    return stop;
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
