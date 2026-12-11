import { useEffect } from "react";
import * as Sentry from "@sentry/react";
import { isRouteErrorResponse, useNavigate, useRouteError } from "react-router";
import usePageMeta from "../../hooks/usePageMeta";
import ErrorScreen from "./ErrorScreen";

// Shown by the router when something under a route throws, or when the address
// matches no page. A missing page is not a bug, so it is not reported.
const RouteError = () => {
  const error = useRouteError();
  const navigate = useNavigate();
  const isNotFound = isRouteErrorResponse(error) && error.status === 404;
  usePageMeta(isNotFound ? "Page not found" : "Something went wrong");

  useEffect(() => {
    if (!isNotFound) Sentry.captureException(error);
  }, [error, isNotFound]);

  if (isNotFound) {
    return (
      <ErrorScreen
        title="That page doesn't exist"
        text="The address may be wrong, or the question was removed."
        actionLabel="Go to the questions"
        onAction={() => navigate("/")}
      />
    );
  }

  return (
    <ErrorScreen
      title="Something broke"
      text="Reload the page to try again."
      actionLabel="Reload"
      onAction={() => window.location.reload()}
    />
  );
};

export default RouteError;
