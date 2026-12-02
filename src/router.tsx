import { createBrowserRouter } from "react-router";
import App from "./App";
import HomePage from "./pages/HomePage";
import AllQuestionsPage from "./pages/AllQuestionsPage";
import NoContent from "./components/NoContent/NoContent";

// HomePage shows the question panel itself (it fades between questions), so
// the two child routes only match the URLs `/` and `/questions/:id`.
export const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      { path: "all", element: <AllQuestionsPage /> },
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
