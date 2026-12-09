// Visit counting with Google Analytics 4, loaded through Google Tag Manager
// (INT-60). Nothing here talks to Google until the visitor has accepted (Consent
// Mode v2, "basic" implementation): before that, no Google script is loaded, no
// request is made and no cookie is set.
//
// It is off in development and in any build without VITE_GTM_ID, so local work
// and the CI build send nothing.

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

const GTM_ID = import.meta.env.VITE_GTM_ID;

export const isAnalyticsConfigured = Boolean(GTM_ID) && import.meta.env.PROD;

let isLoaded = false;
let lastLocation = "";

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
export const trackPageView = (pathname: string, search: string) => {
  if (!isLoaded) return;
  const location = cleanLocation(pathname, search);
  if (location === lastLocation) return;
  lastLocation = location;
  window.dataLayer?.push({
    event: "spa_page_view",
    page_path: pathname,
    page_location: `${window.location.origin}${location}`,
    page_title: document.title,
  });
};
