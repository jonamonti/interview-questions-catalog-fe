import * as Sentry from "@sentry/react";
import { scrubBreadcrumb, scrubEvent } from "./scrub";

// Error tracking (INT-61). It does nothing unless VITE_SENTRY_DSN is set at
// build time, so development and the CI build send nothing.
//
// Only errors are collected: no tracing, no session replay, no personal data.
// The settings below turn the collection off and ./scrub.ts removes the query
// string again before sending, as a second line of defence. The release is the commit that was built, so a new error
// can be tied to the deploy that caused it.
export const initMonitoring = () => {
  const dsn = import.meta.env.VITE_SENTRY_DSN;
  if (!dsn) return;

  Sentry.init({
    dsn,
    release: __APP_RELEASE__,
    environment: import.meta.env.MODE,
    // This SDK version collects user info, cookies, headers and URL query
    // parameters unless told not to, so each one is turned off explicitly. A
    // visitor's search lives in the query string and must never leave the site.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      stackFrameVariables: false,
    },
    // Errors thrown by browser extensions are not ours
    denyUrls: [
      /^chrome-extension:\/\//i,
      /^moz-extension:\/\//i,
      /^safari-(web-)?extension:\/\//i,
    ],
    // Harmless browser notices that are not bugs
    ignoreErrors: [
      "ResizeObserver loop limit exceeded",
      "ResizeObserver loop completed with undelivered notifications.",
    ],
    beforeBreadcrumb: scrubBreadcrumb,
    beforeSend: scrubEvent,
  });
};
