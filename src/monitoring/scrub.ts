import type { Breadcrumb, ErrorEvent } from "@sentry/react";

// What a visitor searched for lives in the query string (`?q=...`), and the
// address of a page or an API call can carry it. Nothing after the path is ever
// sent to Sentry.
export const stripQuery = (url: string): string => url.replace(/[?#].*$/, "");

const URL_KEYS = ["url", "from", "to"] as const;

// Breadcrumbs are the trail of events before an error (clicks, navigations,
// fetch calls). Their addresses lose the query string.
export const scrubBreadcrumb = (breadcrumb: Breadcrumb): Breadcrumb => {
  const data = breadcrumb.data;
  if (!data) return breadcrumb;
  const cleaned = { ...data };
  for (const key of URL_KEYS) {
    if (typeof cleaned[key] === "string") {
      cleaned[key] = stripQuery(cleaned[key]);
    }
  }
  return { ...breadcrumb, data: cleaned };
};

// The event that is sent: no query string in the page address, no cookies, no
// request headers (the Referer one can carry a search) and no user (which is
// where an IP address would be).
export const scrubEvent = (event: ErrorEvent): ErrorEvent => {
  if (event.request) {
    const { url, ...rest } = event.request;
    event.request = {
      ...rest,
      ...(url ? { url: stripQuery(url) } : {}),
    };
    delete event.request.query_string;
    delete event.request.cookies;
    delete event.request.headers;
  }
  delete event.user;
  event.breadcrumbs = event.breadcrumbs?.map(scrubBreadcrumb);
  return event;
};
