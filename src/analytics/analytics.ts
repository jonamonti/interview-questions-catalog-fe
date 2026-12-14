// Visit counting with Google Analytics 4, loaded through Google Tag Manager
// (INT-60). Nothing here talks to Google until the visitor has accepted (Consent
// Mode v2, "basic" implementation): before that, no Google script is loaded, no
// request is made and no cookie is set.
//
// It is off in development and in any build without VITE_GTM_ID, so local work
// and the CI build send nothing.

import {
  removeCampaignFromAddress,
  restoreCampaignInAddress,
} from "./campaign";

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

const GTM_ID = import.meta.env.VITE_GTM_ID;

export const isAnalyticsConfigured = Boolean(GTM_ID) && import.meta.env.PROD;

let isLoaded = false;
let lastLocation = "";
// Google's own script counts the page it loads on (see trackPageView), so the
// first page view after it loads is not sent a second time
let landingCountedByGoogle = false;

// How long the campaign tags stay in the address after Google's script has
// loaded: its first page view is sent a fraction of a second later
const CAMPAIGN_IN_ADDRESS_MS = 3000;

// Google's commands go in the data layer as `arguments` objects, not arrays
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const gtag = function (..._args: unknown[]) {
  window.dataLayer = window.dataLayer ?? [];
  // eslint-disable-next-line prefer-rest-params
  window.dataLayer.push(arguments);
};

// The page address as it is sent: without the query's `q`, which is what the
// visitor searched for. The topic, difficulty and match filters stay, so a
// filtered list counts as its own page view.
export const cleanLocation = (pathname: string, search: string) => {
  const params = new URLSearchParams(search);
  params.delete("q");
  const query = params.toString();
  return `${pathname}${query ? `?${query}` : ""}`;
};

// The analytics cookies are `_ga` and `_ga_<id>`. They are set for the site's
// own domain, with or without a leading dot, so every spelling is expired.
const clearAnalyticsCookies = () => {
  const host = window.location.hostname;
  const parts = host.split(".");
  const domains = new Set([host, `.${host}`]);
  if (parts.length > 2) domains.add(`.${parts.slice(-2).join(".")}`);
  for (const entry of document.cookie.split(";")) {
    const name = entry.split("=")[0].trim();
    if (name !== "_ga" && !name.startsWith("_ga_")) continue;
    for (const domain of domains) {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=${domain}`;
    }
    document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
  }
};

// The visitor accepted: say so to Google (only analytics storage, never ads),
// then load Tag Manager once.
export const grantAnalytics = () => {
  if (!isAnalyticsConfigured || !GTM_ID) return;
  if (isLoaded) {
    gtag("consent", "update", { analytics_storage: "granted" });
    return;
  }
  isLoaded = true;
  landingCountedByGoogle = true;
  window.dataLayer = window.dataLayer ?? [];
  // The default state comes before anything else, as Google asks
  gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "denied",
  });
  gtag("consent", "update", { analytics_storage: "granted" });
  window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(GTM_ID)}`;
  // The tags are in the address while Google starts the session (INT-68)
  restoreCampaignInAddress();
  script.onload = () =>
    setTimeout(removeCampaignFromAddress, CAMPAIGN_IN_ADDRESS_MS);
  script.onerror = removeCampaignFromAddress;
  document.head.appendChild(script);
};

// The visitor declined, or took the choice back: stop measuring and remove the
// cookies that were set.
export const revokeAnalytics = () => {
  if (isLoaded) {
    gtag("consent", "update", { analytics_storage: "denied" });
    lastLocation = "";
  }
  clearAnalyticsCookies();
};

// One page view per distinct address. The site is a single-page app, so this is
// called on every route change; typing in the search box changes the URL but
// not the cleaned address, so it does not count again.
//
// The page that is open when Google's script loads is counted by Google itself:
// its tag sends a page view as soon as it starts, and that one cannot be turned
// off from our side (the Tag Manager setting `send_page_view` has no effect on
// it; tried on 2026-12-14, INT-78). Sending ours as well counted every landing
// page twice, so the first call after the script loads only remembers the
// address. Google's page view reads the address as it is at that moment, which
// is why the campaign tags are put back in it for a few seconds (campaign.ts).
export const trackPageView = (pathname: string, search: string) => {
  if (!isLoaded) return;
  const location = cleanLocation(pathname, search);
  if (location === lastLocation) return;
  lastLocation = location;
  if (landingCountedByGoogle) {
    landingCountedByGoogle = false;
    return;
  }
  window.dataLayer?.push({
    event: "spa_page_view",
    page_path: pathname,
    page_location: `${window.location.origin}${location}`,
    page_title: document.title,
  });
};

// ---- Product events (INT-67) ----

export type EventName =
  | "question_open"
  | "search"
  | "filter_used"
  | "view_switch"
  | "theme_switch"
  | "load_more";

// Every parameter an event can carry. All of them are pushed on every event,
// the unused ones as `undefined`: Tag Manager's data layer remembers the last
// value of a key, so without this an old search text or question id would be
// attached to a later, unrelated event.
//
// Never call a parameter `source`, `medium`, `campaign`, `term` or `content`:
// GA4 reads those names as the visit's traffic source and overwrites where the
// session came from. That happened: sessions were credited to `previous_next`
// (2026-12-11), so the place a question was opened from is `opened_from`.
type EventParams = {
  question_id?: number;
  opened_from?: "list" | "grid" | "previous_next" | "shared_link" | "history";
  search_term?: string;
  results_count?: number;
  change?: "tag" | "difficulty" | "match" | "clear";
  tags?: string;
  difficulties?: string;
  match?: string;
  view?: "list" | "grid";
  theme?: "dark" | "light";
  loaded?: number;
};

const PARAM_KEYS: (keyof EventParams)[] = [
  "question_id",
  "opened_from",
  "search_term",
  "results_count",
  "change",
  "tags",
  "difficulties",
  "match",
  "view",
  "theme",
  "loaded",
];

// One event for everything the visitor does besides opening a page. Tag Manager
// has one trigger (`product_event`) and one GA4 event tag, which takes the name
// from `ga_event` and the parameters from the keys above. Does nothing until
// the visitor has accepted, and so never in development.
export const trackEvent = (name: EventName, params: EventParams = {}) => {
  if (!isLoaded) return;
  const payload = Object.fromEntries(
    PARAM_KEYS.map((key) => [key, params[key]]),
  );
  window.dataLayer?.push({
    event: "product_event",
    ga_event: name,
    ...payload,
  });
};

export const SEARCH_TERM_MAX_LENGTH = 60;

// What a visitor typed in the search box, made safe to send: trimmed, spaces
// collapsed, cut to 60 characters. People sometimes paste an email address or a
// number into a search box; a text that looks like either is not sent at all.
export const cleanSearchTerm = (text: string) => {
  const term = text
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, SEARCH_TERM_MAX_LENGTH);
  if (/\S+@\S+\.\S+/.test(term) || /\d[\d\s().-]{7,}\d/.test(term)) {
    return "[removed]";
  }
  return term;
};
