import { defineConfig, devices } from "@playwright/test";

// Accessibility checks (axe) on a local copy of the site: the built files served
// by the Worker (wrangler dev), with the API replaced by ci/mock-api.mjs, so the
// result depends only on the code. Build first with the mock API's address:
//   VITE_API_URL=http://127.0.0.1:8788 npm run build && npm run a11y
// (the Content Security Policy is written at build time and must name it).
// A local run can use the Chrome you have: SMOKE_CHANNEL=chrome npm run a11y
const SITE = "http://127.0.0.1:8799";
const API = "http://127.0.0.1:8788";

export default defineConfig({
  testDir: "./a11y",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: SITE,
    channel: process.env.SMOKE_CHANNEL || undefined,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "node ci/mock-api.mjs",
      url: `${API}/api/health`,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: `npx wrangler dev --port 8799 --ip 127.0.0.1 --local --var API_URL:${API} --var SITE_URL:${SITE}`,
      url: `${SITE}/robots.txt`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
