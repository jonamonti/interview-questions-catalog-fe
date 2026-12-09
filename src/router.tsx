import { createBrowserRouter } from "react-router";
import App from "./App";
import HomePage from "./pages/HomePage";
import AllQuestionsPage from "./pages/AllQuestionsPage";
import NoContent from "./components/NoContent/NoContent";
import RouteError from "./components/ErrorScreen/RouteError";
import SentryTestPage from "./pages/SentryTestPage";
import PrivacyPage from "./pages/PrivacyPage";

// HomePage shows the question panel itself (it fades between questions), so
// the two child routes only match the URLs `/` and `/questions/:id`.
export const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    // Errors in any child route, and addresses that match nothing, end up here
    ErrorBoundary: RouteError,
    children: [
      { path: "all", element: <AllQuestionsPage /> },
      { path: "privacy", Component: PrivacyPage },
      { path: "sentry-test", Component: SentryTestPage },
      {
        element: <HomePage />,
        children: [
          { index: true, Component: NoContent },
          { path: "questions/:id", Component: NoContent },
        ],
      },
    ],
  },
]);
