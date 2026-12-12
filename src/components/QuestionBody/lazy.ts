import { lazy } from "react";

// One function for both uses, so the browser fetches the same file: the answer
// loads it when it first needs it, and the app asks for it early, while the
// browser is idle (prefetchQuestionBody), so the first click does not wait.
export const loadQuestionBody = () => import("./QuestionBody");

export const LazyQuestionBody = lazy(loadQuestionBody);
