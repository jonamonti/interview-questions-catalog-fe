// First, before the router reads the address: takes the utm_ tags off it
import "./analytics/campaign.ts";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import * as Sentry from "@sentry/react";
import "./styles/tokens.css";
import "./styles/base.css";
import { RouterProvider } from "react-router";
import { router } from "./router.tsx";
import { QueryClientProvider } from "@tanstack/react-query";
import queryClient from "./api/query-client.ts";
import ErrorScreen from "./components/ErrorScreen/ErrorScreen.tsx";
import { initMonitoring } from "./monitoring/sentry.ts";
import { applyStoredChoice } from "./analytics/consent.ts";
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource-variable/jetbrains-mono/wght.css";

// Before anything renders, so an error during the first render is caught too
initMonitoring();
// A visitor who accepted counting on an earlier visit is counted from the start
applyStoredChoice();

createRoot(document.getElementById("root")!, {
  // React 19 reports errors through these hooks. Errors that an error boundary
  // catches are reported by the boundary itself (Sentry.ErrorBoundary below, and
  // RouteError for the routes), so onCaughtError is left out to avoid doubles.
  onUncaughtError: Sentry.reactErrorHandler(),
  onRecoverableError: Sentry.reactErrorHandler(),
}).render(
  <StrictMode>
    {/* The last net: errors outside the router, such as in a provider */}
    <Sentry.ErrorBoundary
      fallback={
        <ErrorScreen
          title="Something broke"
          text="Reload the page to try again."
          actionLabel="Reload"
          onAction={() => window.location.reload()}
        />
      }
    >
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </Sentry.ErrorBoundary>
  </StrictMode>,
);
