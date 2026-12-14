import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// analytics.ts decides at load time whether counting is on, so each test loads
// a fresh copy with the build settings of the production site
const load = async () => {
  vi.resetModules();
  vi.stubEnv("VITE_GTM_ID", "GTM-TEST123");
  vi.stubEnv("PROD", true);
  return import("./analytics");
};

const pageViews = () =>
  (window.dataLayer ?? []).filter(
    (item) => (item as { event?: string }).event === "spa_page_view",
  ) as { page_path: string; page_location: string }[];

describe("page views", () => {
  beforeEach(() => {
    window.dataLayer = undefined;
    document.head.innerHTML = "";
  });
  afterEach(() => {
    window.dataLayer = undefined;
  });

  it("sends nothing before the visitor accepts", async () => {
    // ARRANGE
    const analytics = await load();

    // ACT
    analytics.trackPageView("/", "");

    // ASSERT
    expect(window.dataLayer).toBeUndefined();
  });

  it("leaves the landing page to Google's own page view, so it is counted once", async () => {
    // ARRANGE
    const analytics = await load();
    analytics.grantAnalytics();

    // ACT
    analytics.trackPageView("/questions/7", "");

    // ASSERT
    expect(pageViews()).toHaveLength(0);
  });

  it("sends a page view for every later address, once each", async () => {
    // ARRANGE
    const analytics = await load();
    analytics.grantAnalytics();
    analytics.trackPageView("/", "");

    // ACT
    analytics.trackPageView("/questions/7", "");
    analytics.trackPageView("/questions/7", "");
    analytics.trackPageView("/all", "?tags=sql");

    // ASSERT
    expect(pageViews().map((view) => view.page_path)).toEqual([
      "/questions/7",
      "/all",
    ]);
    expect(pageViews()[1].page_location).toBe(
      `${window.location.origin}/all?tags=sql`,
    );
  });

  it("does not count typing in the search box again, and never sends the search text", async () => {
    // ARRANGE
    const analytics = await load();
    analytics.grantAnalytics();
    analytics.trackPageView("/", "");

    // ACT
    analytics.trackPageView("/", "?q=react");
    analytics.trackPageView("/", "?q=reac");
    analytics.trackPageView("/", "?tags=sql&q=react");

    // ASSERT: only the filtered list is a new address, without `q`
    expect(pageViews().map((view) => view.page_location)).toEqual([
      `${window.location.origin}/?tags=sql`,
    ]);
  });

  it("counts the next page after a visitor declines and accepts again", async () => {
    // ARRANGE
    const analytics = await load();
    analytics.grantAnalytics();
    analytics.trackPageView("/", "");
    analytics.revokeAnalytics();

    // ACT
    analytics.grantAnalytics();
    analytics.trackPageView("/", "");

    // ASSERT: Google's script was loaded once already, so this page is sent
    expect(pageViews()).toHaveLength(1);
  });
});
