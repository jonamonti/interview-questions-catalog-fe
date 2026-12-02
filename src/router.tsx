import { createBrowserRouter } from "react-router";
import App from "./App";
import HomePage from "./pages/HomePage";
import AllQuestionsPage from "./pages/AllQuestionsPage";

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
        children: [{ index: true }, { path: "questions/:id" }],
      },
    ],
  },
]);
