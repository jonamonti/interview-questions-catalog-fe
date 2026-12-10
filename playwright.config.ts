import { defineConfig, devices } from "@playwright/test";

// The smoke tests run against a live address, never against local code.
// SMOKE_URL picks the site (a preview deploy, or production by default).
// SMOKE_CHANNEL=chrome uses the Chrome installed on this machine, so a local
// run needs no browser download; CI downloads Playwright's own Chromium.
export default defineConfig({
  testDir: "./smoke",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  timeout: 60_000,
  expect: { timeout: 20_000 },
  use: {
    baseURL: process.env.SMOKE_URL || "https://questions-i-got-asked.dev",
    channel: process.env.SMOKE_CHANNEL || undefined,
    // The trace and the screenshot are what a failed run leaves behind
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"] } }],
});
